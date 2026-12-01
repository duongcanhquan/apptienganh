/**
 * Sample audio playback: prefer R2 MP3, fall back to Web Speech Synthesis (en-US).
 * Mobile/iOS: must be unlocked via unlockAllMediaPlayback() inside a user gesture.
 */

import { fetchWithTimeout } from "@/lib/mediaHardware";
import {
  isLikelyIOS,
  isTouchMobile,
  unlockAllMediaPlayback,
} from "@/lib/mobileMedia";
import { r2AudioUrl } from "@/lib/performanceAndHardware";
import { setTtsSpeaking } from "@/lib/ttsSpeaking";

export type TtsRate = number;

const MP3_FETCH_TIMEOUT_MS = 2000;

export type PlaySampleOptions = {
  /** Playback rate / speech rate. Round 2 slow pass uses 0.7; normal is 1.0 */
  rate?: TtsRate;
  signal?: AbortSignal;
};

let activeAudio: HTMLAudioElement | null = null;

export function stopSpeaking(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = "";
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
      // iOS quirk: resume after cancel so next speak works
      if (isLikelyIOS()) {
        try {
          window.speechSynthesis.resume();
        } catch {
          /* ignore */
        }
      }
    } catch {
      /* ignore */
    }
  }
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

async function ensureVoicesLoaded(): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  if (window.speechSynthesis.getVoices().length > 0) return;
  await new Promise<void>((resolve) => {
    const done = () => {
      window.speechSynthesis.removeEventListener("voiceschanged", done);
      resolve();
    };
    window.speechSynthesis.addEventListener("voiceschanged", done);
    window.setTimeout(done, 700);
  });
}

async function speakWithSynthesis(
  text: string,
  rate: number,
  signal?: AbortSignal,
): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    throw new Error("speechSynthesis is not available");
  }

  const clean = String(text || "").trim();
  if (!clean) return;

  await unlockAllMediaPlayback().catch(() => undefined);
  await ensureVoicesLoaded();

  // iOS: cancel then wait before speak — immediate cancel+speak often silent
  try {
    window.speechSynthesis.cancel();
    if (isLikelyIOS() || isTouchMobile()) {
      await new Promise((r) => window.setTimeout(r, 60));
      try {
        window.speechSynthesis.resume();
      } catch {
        /* ignore */
      }
    }
  } catch {
    /* ignore */
  }

  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = "en-US";
    utterance.volume = 1;
    utterance.rate = Math.min(1.4, Math.max(0.55, rate));
    const voice = pickEnUsVoice();
    if (voice) utterance.voice = voice;

    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };

    const onAbort = () => {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
      finish(() => reject(new DOMException("Aborted", "AbortError")));
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    utterance.onend = () => {
      signal?.removeEventListener("abort", onAbort);
      setTtsSpeaking(false);
      finish(() => resolve());
    };
    utterance.onerror = () => {
      signal?.removeEventListener("abort", onAbort);
      setTtsSpeaking(false);
      // On mobile, treat interrupt as soft success to avoid blocking UX
      finish(() => resolve());
    };

    setTtsSpeaking(true);
    try {
      // Chrome bug workaround: pause/resume keeps engine alive
      window.speechSynthesis.pause();
      window.speechSynthesis.resume();
    } catch {
      /* ignore */
    }
    window.speechSynthesis.speak(utterance);

    // Safety: some mobile browsers never fire onend
    const guardMs = Math.min(20_000, Math.max(2500, clean.split(/\s+/).length * 450));
    window.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      setTtsSpeaking(false);
      finish(() => resolve());
    }, guardMs);
  });
}

async function playMp3(
  url: string,
  rate: number,
  signal?: AbortSignal,
): Promise<void> {
  await unlockAllMediaPlayback().catch(() => undefined);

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

  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const audio = new Audio(url);
    audio.crossOrigin = "anonymous";
    audio.setAttribute("playsinline", "true");
    audio.setAttribute("webkit-playsinline", "true");
    (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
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
