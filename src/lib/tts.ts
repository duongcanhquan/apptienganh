/**
 * Sample audio: R2 MP3 first, Web Speech TTS fallback.
 * Critical: call audio.play() inside the user-gesture chain — never await
 * network/unlock before the first play() or Chrome may mute/block output.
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
    el.style.cssText =
      "position:fixed;width:0;height:0;opacity:0;pointer-events:none;left:0;top:0";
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
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }
  setTtsSpeaking(false);
}

function voiceRank(voice: SpeechSynthesisVoice): number {
  const name = voice.name || "";
  const lang = voice.lang || "";
  let score = 0;
  if (/en[-_]US/i.test(lang)) score += 8;
  else if (/^en/i.test(lang)) score += 3;
  if (/google/i.test(name) && /en[-_]US/i.test(lang)) score += 6;
  if (/samantha|aaron|ava|allison|nicky|alex/i.test(name)) score += 4;
  if (/compact|novelty|whisper|espeak|android/i.test(name)) score -= 6;
  return score;
}

function pickEnUsVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang || ""));
  if (!voices.length) return null;
  return [...voices].sort((a, b) => voiceRank(b) - voiceRank(a))[0] ?? null;
}

/**
 * Browser speech engines warp one long utterance (pitch drifts, speeds up).
 * Speak short phrases instead, and drop quote marks the voice stumbles on.
 */
export function speechChunks(text: string): string[] {
  const clean = text
    .replace(/[“”"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return [];
  const parts = clean.split(/(?<=[,;:])\s+|(?<=[.!?])\s+/);
  const chunks: string[] = [];
  for (const part of parts) {
    const words = part.split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    if (words.length <= 8) {
      chunks.push(words.join(" "));
      continue;
    }
    for (let i = 0; i < words.length; i += 8) {
      chunks.push(words.slice(i, i + 8).join(" "));
    }
  }
  return chunks;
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
  const chunks = speechChunks(text);
  if (!chunks.length) return;

  const wordCount = chunks.reduce((n, chunk) => n + chunk.split(/\s+/).length, 0);
  // A long line at rate < 1 is what makes the sentence sound warped.
  // Keep a natural rate and, when the learner asked to go slower, pause between phrases.
  const speakRate = wordCount >= 6 ? 1 : Math.min(1.1, Math.max(0.85, rate));
  const gapMs = wordCount >= 6 && rate < 0.9 ? 280 : 90;

  unlockMediaSync();
  void unlockAllMediaPlayback().catch(() => undefined);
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

  await new Promise((r) => window.setTimeout(r, isLikelyIOS() || isTouchMobile() ? 40 : 20));

  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    let settled = false;
    let index = 0;
    let gapTimer = 0;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      if (gapTimer) window.clearTimeout(gapTimer);
      fn();
    };

    const onAbort = () => {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
      setTtsSpeaking(false);
      finish(() => reject(new DOMException("Aborted", "AbortError")));
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    const voice = pickEnUsVoice();

    const speakNext = () => {
      if (settled) return;
      if (index >= chunks.length) {
        signal?.removeEventListener("abort", onAbort);
        setTtsSpeaking(false);
        finish(() => resolve());
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[index] ?? "");
      utterance.lang = "en-US";
      utterance.volume = 1;
      utterance.rate = speakRate;
      utterance.pitch = 1;
      if (voice) utterance.voice = voice;
      index += 1;

      let moved = false;
      const advance = () => {
        if (moved || settled) return;
        moved = true;
        if (index >= chunks.length) {
          signal?.removeEventListener("abort", onAbort);
          setTtsSpeaking(false);
          finish(() => resolve());
          return;
        }
        gapTimer = window.setTimeout(speakNext, gapMs);
      };
      utterance.onend = advance;
      utterance.onerror = advance;

      setTtsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    };

    speakNext();

    const guardMs = Math.min(28_000, Math.max(2500, wordCount * 520 + chunks.length * gapMs));
    window.setTimeout(() => {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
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
  // Sync unlock only — do NOT await before play()
  unlockMediaSync();
  void unlockAllMediaPlayback().catch(() => undefined);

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
      done(() => resolve());
    };
    audio.onerror = () => fail(new Error("Audio element failed"));

    let gotPlaying = false;
    audio.onplaying = () => {
      gotPlaying = true;
    };

    audio.muted = false;
    audio.defaultMuted = false;
    audio.volume = 1;
    audio.playbackRate = Math.min(1.35, Math.max(0.75, rate));
    // Direct CDN URL — keeps play() inside the gesture turn
    audio.src = url;
    setTtsSpeaking(true);

    const p = audio.play();
    if (p && typeof p.then === "function") {
      p.catch((err: unknown) => fail(err));
    }

    window.setTimeout(() => {
      if (!settled && (!gotPlaying || audio.paused)) {
        fail(new Error("MP3 did not start"));
      }
    }, 2000);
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
      console.warn("[tts] MP3 → TTS", err);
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
