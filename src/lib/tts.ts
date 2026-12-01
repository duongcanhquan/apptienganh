/**
 * Sample audio: R2 MP3 first, Web Speech TTS fallback.
 * DOM-attached <audio> + blob fetch for reliable desktop/phone speakers.
 */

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
let objectUrl: string | null = null;

function revokeObjectUrl(): void {
  if (!objectUrl) return;
  try {
    URL.revokeObjectURL(objectUrl);
  } catch {
    /* ignore */
  }
  objectUrl = null;
}

function getDomAudio(): HTMLAudioElement {
  if (typeof document === "undefined") return new Audio();
  let el = document.getElementById("sq-sample-audio") as HTMLAudioElement | null;
  if (!el) {
    el = document.createElement("audio");
    el.id = "sq-sample-audio";
    el.setAttribute("playsinline", "true");
    el.setAttribute("webkit-playsinline", "true");
    el.preload = "auto";
    el.controls = false;
    el.style.cssText = "position:fixed;width:0;height:0;opacity:0;pointer-events:none";
    document.body.appendChild(el);
  }
  return el;
}

export function stopSpeaking(): void {
  if (activeAudio) {
    try {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.onplaying = null;
      activeAudio.pause();
      activeAudio.removeAttribute("src");
      activeAudio.load();
    } catch {
      /* ignore */
    }
    activeAudio = null;
  }
  revokeObjectUrl();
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
    voices.find((v) => /google/i.test(v.name) && /en(-|_)US/i.test(v.lang)) ??
    voices.find((v) => v.lang === "en-US") ??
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
    window.setTimeout(done, 400);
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
  await unlockAllMediaPlayback().catch(() => undefined);
  await ensureVoicesLoaded();

  try {
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
  } catch {
    /* ignore */
  }
  try {
    window.speechSynthesis.cancel();
  } catch {
    /* ignore */
  }

  if (isLikelyIOS() || isTouchMobile()) {
    await new Promise((r) => window.setTimeout(r, 40));
  }

  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = "en-US";
    utterance.volume = 1;
    utterance.rate = Math.min(1.25, Math.max(0.7, rate));
    utterance.pitch = 1;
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
    }, 20);

    const guardMs = Math.min(
      18_000,
      Math.max(2200, clean.split(/\s+/).length * 420),
    );
    window.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      setTtsSpeaking(false);
      finish(() => resolve());
    }, guardMs);
  });
}

async function resolvePlayableUrl(url: string): Promise<string> {
  try {
    const res = await fetch(url, { mode: "cors", cache: "force-cache" });
    if (!res.ok) {
      const err = new Error(`MP3 fetch ${res.status}`) as Error & {
        status?: number;
      };
      err.status = res.status;
      throw err;
    }
    const blob = await res.blob();
    if (blob.size < 200) throw new Error("MP3 too small");
    revokeObjectUrl();
    objectUrl = URL.createObjectURL(blob);
    return objectUrl;
  } catch {
    return url;
  }
}

async function playMp3(
  url: string,
  rate: number,
  signal?: AbortSignal,
): Promise<void> {
  unlockMediaSync();
  await unlockAllMediaPlayback().catch(() => undefined);

  const playUrl = await resolvePlayableUrl(url);
  const audio = getDomAudio();
  activeAudio = audio;

  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    let settled = false;
    const done = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };

    const cleanup = () => {
      signal?.removeEventListener("abort", onAbort);
      audio.onended = null;
      audio.onerror = null;
      audio.onplaying = null;
    };

    const onAbort = () => {
      try {
        audio.pause();
      } catch {
        /* ignore */
      }
      setTtsSpeaking(false);
      cleanup();
      done(() => reject(new DOMException("Aborted", "AbortError")));
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    const fail = (err: unknown) => {
      cleanup();
      activeAudio = null;
      setTtsSpeaking(false);
      done(() =>
        reject(err instanceof Error ? err : new Error("Audio play failed")),
      );
    };

    audio.onended = () => {
      cleanup();
      activeAudio = null;
      setTtsSpeaking(false);
      revokeObjectUrl();
      done(() => resolve());
    };
    audio.onerror = () => fail(new Error("Audio element failed"));

    let gotPlaying = false;
    audio.onplaying = () => {
      gotPlaying = true;
    };

    audio.muted = false;
    audio.volume = 1;
    audio.defaultMuted = false;
    audio.playbackRate = Math.min(1.4, Math.max(0.75, rate));
    audio.src = playUrl;
    setTtsSpeaking(true);

    const start = () => {
      const p = audio.play();
      if (p && typeof p.then === "function") {
        p.catch((err: unknown) => fail(err));
      }
    };

    if (audio.readyState >= 2) start();
    else {
      audio.addEventListener("canplay", start, { once: true });
      try {
        audio.load();
      } catch {
        start();
      }
    }

    window.setTimeout(() => {
      if (!settled && (!gotPlaying || audio.paused || audio.muted)) {
        fail(new Error("MP3 did not become audible"));
      }
    }, 1500);
  });
}

/**
 * Play sample for question id.
 * 1) R2 MP3  2) speechSynthesis fallback
 */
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
      console.warn("[tts] MP3 failed → TTS", err);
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
