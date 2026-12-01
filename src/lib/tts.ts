/**
 * Sample audio playback: prefer R2 MP3, fall back to Web Speech Synthesis (en-US).
 */

import { fetchWithTimeout } from "@/lib/mediaHardware";
import { setTtsSpeaking } from "@/lib/ttsSpeaking";

export type TtsRate = number;

const MP3_FETCH_TIMEOUT_MS = 2000;

export type PlaySampleOptions = {
  /** Playback rate / speech rate. Round 2 slow pass uses 0.7; normal is 1.0 */
  rate?: TtsRate;
  signal?: AbortSignal;
};

let activeAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;

function r2AudioUrl(questionId: string): string | null {
  const base = process.env.NEXT_PUBLIC_R2_BASE_URL?.replace(/\/$/, "");
  if (!base) return null;
  return `${base}/audio/${questionId}.mp3`;
}

export function stopSpeaking(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = "";
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  activeUtterance = null;
  setTtsSpeaking(false);
}

function pickEnUsVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === "en-US") ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en-us")) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en")) ??
    null
  );
}

async function speakWithSynthesis(
  text: string,
  rate: number,
  signal?: AbortSignal,
): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    throw new Error("speechSynthesis is not available");
  }

  // Chrome often loads voices asynchronously.
  if (window.speechSynthesis.getVoices().length === 0) {
    await new Promise<void>((resolve) => {
      const done = () => {
        window.speechSynthesis.removeEventListener("voiceschanged", done);
        resolve();
      };
      window.speechSynthesis.addEventListener("voiceschanged", done);
      window.setTimeout(done, 500);
    });
  }

  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = Math.min(2, Math.max(0.5, rate));
    const voice = pickEnUsVoice();
    if (voice) utterance.voice = voice;

    const onAbort = () => {
      window.speechSynthesis.cancel();
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    utterance.onend = () => {
      signal?.removeEventListener("abort", onAbort);
      activeUtterance = null;
      setTtsSpeaking(false);
      resolve();
    };
    utterance.onerror = () => {
      signal?.removeEventListener("abort", onAbort);
      activeUtterance = null;
      setTtsSpeaking(false);
      reject(new Error("speechSynthesis failed"));
    };

    activeUtterance = utterance;
    window.speechSynthesis.cancel();
    setTtsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  });
}

async function playMp3(
  url: string,
  rate: number,
  signal?: AbortSignal,
): Promise<void> {
  // Probe with hard 2s timeout — slow CDN → fall back to speechSynthesis
  let res: Response;
  try {
    res = await fetchWithTimeout(url, MP3_FETCH_TIMEOUT_MS, {
      method: "GET",
      signal,
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    const e = new Error("MP3 fetch timeout") as Error & { status?: number };
    e.status = 408;
    throw e;
  }
  if (!res.ok) {
    const err = new Error(`MP3 fetch failed: ${res.status}`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }

  // Prefer streaming via Audio element for playback-rate support.
  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const audio = new Audio(url);
    audio.crossOrigin = "anonymous";
    audio.playbackRate = Math.min(2, Math.max(0.5, rate));
    activeAudio = audio;

    const onAbort = () => {
      audio.pause();
      setTtsSpeaking(false);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    audio.onended = () => {
      signal?.removeEventListener("abort", onAbort);
      activeAudio = null;
      setTtsSpeaking(false);
      resolve();
    };
    audio.onerror = () => {
      signal?.removeEventListener("abort", onAbort);
      activeAudio = null;
      setTtsSpeaking(false);
      reject(new Error("Audio element failed to play"));
    };

    setTtsSpeaking(true);
    void audio.play().catch((err) => {
      setTtsSpeaking(false);
      reject(err);
    });
  });
}

/**
 * Play the sample for a question id.
 * 1) Try `${NEXT_PUBLIC_R2_BASE_URL}/audio/{questionId}.mp3`
 * 2) On 404 / missing base URL / play error → speechSynthesis (en-US)
 */
export async function playSample(
  questionId: string,
  text: string,
  options: PlaySampleOptions = {},
): Promise<"mp3" | "tts"> {
  const rate = options.rate ?? 1;
  const { signal } = options;

  stopSpeaking();

  const url = r2AudioUrl(questionId);
  if (url) {
    try {
      await playMp3(url, rate, signal);
      return "mp3";
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (signal?.aborted) throw err;
      // Fall through on 404 or any play/network failure.
      if (status && status !== 404) {
        console.warn("[tts] MP3 failed, falling back to speechSynthesis", err);
      }
    }
  }

  await speakWithSynthesis(text, rate, signal);
  return "tts";
}

export async function playText(
  text: string,
  options: PlaySampleOptions = {},
): Promise<void> {
  stopSpeaking();
  await speakWithSynthesis(text, options.rate ?? 1, options.signal);
}
