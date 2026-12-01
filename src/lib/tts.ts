/**
 * Sample audio playback: prefer R2 MP3, fall back to Web Speech Synthesis (en-US).
 */

import { fetchWithTimeout } from "@/lib/mediaHardware";
import {
  isLikelyIOS,
  isTouchMobile,
  unlockAllMediaPlayback,
  unlockMediaSync,
} from "@/lib/mobileMedia";
import { r2AudioUrl } from "@/lib/performanceAndHardware";
import { setTtsSpeaking } from "@/lib/ttsSpeaking";

export type TtsRate = number;

export type PlaySampleOptions = {
  rate?: TtsRate;
  signal?: AbortSignal;
};

let activeAudio: HTMLAudioElement | null = null;

export function stopSpeaking(): void {
  if (activeAudio) {
    try {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.removeAttribute("src");
      activeAudio.load();
    } catch {
      /* ignore */
    }
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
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
    window.setTimeout(done, 500);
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

  unlockMediaSync();
  if (isTouchMobile() || isLikelyIOS()) {
    await unlockAllMediaPlayback().catch(() => undefined);
  }
  await ensureVoicesLoaded();

  // Chrome: NEVER pause() before speak — leaves engine stuck silent.
  // Only cancel if nothing important is mid-flight from us.
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    /* ignore */
  }

  if (isLikelyIOS()) {
    await new Promise((r) => window.setTimeout(r, 40));
  }

  try {
    window.speechSynthesis.cancel();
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
      finish(() => resolve());
    };

    setTtsSpeaking(true);
    window.speechSynthesis.speak(utterance);

    window.setTimeout(() => {
      try {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      } catch {
        /* ignore */
      }
    }, 30);

    const guardMs = Math.min(
      20_000,
      Math.max(2500, clean.split(/\s+/).length * 450),
    );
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
  unlockMediaSync();
  // iOS/Android: warm HTMLAudio inside the same gesture chain
  if (isTouchMobile() || isLikelyIOS()) {
    await unlockAllMediaPlayback().catch(() => undefined);
  }

  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const audio = new Audio();
    audio.setAttribute("playsinline", "true");
    audio.setAttribute("webkit-playsinline", "true");
    (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    audio.preload = "auto";
    audio.volume = 1;
    audio.playbackRate = Math.min(2, Math.max(0.5, rate));
    // No crossOrigin — element playback works without CORS credentials mode
    audio.src = url;
    activeAudio = audio;

    let settled = false;
    const done = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };

    const onAbort = () => {
      try {
        audio.pause();
      } catch {
        /* ignore */
      }
      setTtsSpeaking(false);
      done(() => reject(new DOMException("Aborted", "AbortError")));
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    const fail = (err: unknown) => {
      signal?.removeEventListener("abort", onAbort);
      activeAudio = null;
      setTtsSpeaking(false);
      done(() =>
        reject(err instanceof Error ? err : new Error("Audio play failed")),
      );
    };

    audio.onended = () => {
      signal?.removeEventListener("abort", onAbort);
      activeAudio = null;
      setTtsSpeaking(false);
      done(() => resolve());
    };
    audio.onerror = () => fail(new Error("Audio element failed to play"));

    setTtsSpeaking(true);

    const attempt = () => {
      void audio.play().catch((err: unknown) => {
        // Not loaded yet — retry once data arrives
        if (audio.readyState < 2) {
          const retry = () => {
            audio.removeEventListener("canplay", retry);
            void audio.play().catch((e) => fail(e));
          };
          audio.addEventListener("canplay", retry, { once: true });
          return;
        }
        fail(err);
      });
    };
    attempt();

    window.setTimeout(() => {
      if (!settled && audio.paused) {
        fail(new Error("MP3 play timeout"));
      }
    }, 5000);
  });
}

export async function playSample(
  questionId: string,
  text: string,
  options: PlaySampleOptions = {},
): Promise<"mp3" | "tts"> {
  const rate = options.rate ?? 1;
  const { signal } = options;

  stopSpeaking();
  unlockMediaSync();

  const url = r2AudioUrl(questionId);
  if (url) {
    try {
      await playMp3(url, rate, signal);
      return "mp3";
    } catch (err) {
      if (signal?.aborted) throw err;
      console.warn("[tts] MP3 failed, falling back to speechSynthesis", err);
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
  unlockMediaSync();
  await speakWithSynthesis(text, options.rate ?? 1, options.signal);
}

export async function probeSampleExists(questionId: string): Promise<boolean> {
  const url = r2AudioUrl(questionId);
  if (!url) return false;
  try {
    const res = await fetchWithTimeout(url, 1500, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
}
