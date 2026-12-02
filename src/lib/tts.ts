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
import {
  getPracticeLocale,
  getPracticeLocaleConfig,
  isCjkLocale,
  type PracticeLocaleId,
} from "@/lib/practiceLocale";
import { r2AudioUrl } from "@/lib/performanceAndHardware";
import { setTtsSpeaking } from "@/lib/ttsSpeaking";

export type TtsRate = number;

export type PlaySampleOptions = {
  rate?: TtsRate;
  signal?: AbortSignal;
  locale?: PracticeLocaleId;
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
    const synth = window.speechSynthesis;
    // cancel() on an idle engine makes the next speak() silent on iPhone.
    if (synth.speaking || synth.pending || synth.paused) {
      try {
        synth.cancel();
      } catch {
        /* ignore */
      }
    }
  }
  setTtsSpeaking(false);
}

function voiceRank(voice: SpeechSynthesisVoice, locale: PracticeLocaleId): number {
  const cfg = getPracticeLocaleConfig(locale);
  const name = voice.name || "";
  const lang = voice.lang || "";
  let score = 0;
  if (cfg.voiceLangPrefix.test(lang)) score += 6;
  if (locale === "en") {
    if (/en[-_]US/i.test(lang)) score += 8;
    else if (/en[-_]GB/i.test(lang)) score += 4;
    if (/google/i.test(name) && /en[-_]US/i.test(lang)) score += 8;
    if (/aria|jenny|guy|sara|sonia|libby/i.test(name)) score += 6;
    if (/samantha|aaron|ava|allison|nicky|alex|karen|daniel/i.test(name)) score += 5;
  } else {
    if (lang.toLowerCase() === cfg.ttsLang.toLowerCase()) score += 8;
    if (/google/i.test(name)) score += 4;
  }
  if (/compact|novelty|whisper|espeak|zarvox|bad news|bells/i.test(name)) score -= 8;
  if (voice.localService === false && /google/i.test(name)) score += 1;
  return score;
}

function pickVoice(locale: PracticeLocaleId = getPracticeLocale()): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const cfg = getPracticeLocaleConfig(locale);
  const voices = window.speechSynthesis
    .getVoices()
    .filter((v) => cfg.voiceLangPrefix.test(v.lang || ""));
  if (!voices.length) return null;
  return [...voices].sort((a, b) => voiceRank(b, locale) - voiceRank(a, locale))[0] ?? null;
}

/**
 * Make a line safe for every speech engine.
 * Quotes, blanks, and "p.m." are read aloud as junk on some phones.
 */
export function prepareSpoken(text: string): string {
  return text
    .replace(/\ba\.m\./gi, "AM")
    .replace(/\bp\.m\./gi, "PM")
    .replace(/(\d{1,2}):00\b/g, "$1")
    .replace(/(\d{1,2}):(\d{2})/g, "$1 $2")
    .replace(/[“”«»"]/g, "")
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, ", ")
    .replace(/…/g, ", ")
    .replace(/[_*#|[\]【】]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Browser speech engines warp one long utterance (pitch drifts, speeds up).
 * Speak short phrases instead. No lookbehind: older Safari throws and then
 * the whole sentence stays silent.
 */
export function speechChunks(text: string): string[] {
  const clean = prepareSpoken(text);
  if (!clean) return [];

  // CJK: split on native punctuation (no lookbehind — older Safari).
  if (isCjkLocale() || /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(clean)) {
    const parts: string[] = [];
    let buf = "";
    for (let i = 0; i < clean.length; i += 1) {
      const ch = clean[i] ?? "";
      buf += ch;
      if (/[。！？!?、，,；;]/.test(ch)) {
        const phrase = buf.trim();
        if (phrase) parts.push(phrase);
        buf = "";
        while (/\s/.test(clean[i + 1] ?? "")) i += 1;
      }
    }
    if (buf.trim()) parts.push(buf.trim());
    return parts.length ? parts : [clean];
  }

  const parts: string[] = [];
  let buf = "";
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i] ?? "";
    buf += ch;
    const endPunct = ch === "." || ch === "!" || ch === "?";
    const pause = ch === "," || ch === ";";
    const boundary =
      pause || (endPunct && (i === clean.length - 1 || /\s/.test(clean[i + 1] ?? "")));
    if (!boundary) continue;
    const phrase = buf.trim();
    if (phrase) parts.push(phrase);
    buf = "";
    while (/\s/.test(clean[i + 1] ?? "")) i += 1;
  }
  if (buf.trim()) parts.push(buf.trim());

  const chunks: string[] = [];
  for (const part of parts) {
    const words = part.split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    if (words.length <= 12) {
      chunks.push(words.join(" "));
      continue;
    }
    let i = 0;
    while (i < words.length) {
      let end = Math.min(words.length, i + 12);
      const atTime =
        end < words.length &&
        /^\d+$/.test(words[end - 1] ?? "") &&
        /^\d+$/.test(words[end] ?? "");
      if (atTime) end += 1;
      chunks.push(words.slice(i, end).join(" "));
      i = end;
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
  locale: PracticeLocaleId = getPracticeLocale(),
): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    throw new Error("speechSynthesis is not available");
  }
  const cfg = getPracticeLocaleConfig(locale);
  const chunks = speechChunks(text);
  if (!chunks.length) return;

  const wordCount = chunks.reduce((n, chunk) => {
    if (isCjkLocale(locale)) return n + chunk.replace(/\s+/g, "").length;
    return n + chunk.split(/\s+/).length;
  }, 0);
  // A long line at rate < 1 is what makes the sentence sound warped.
  // Keep a natural rate and, when the learner asked to go slower, pause between phrases.
  const speakRate = wordCount >= 6 ? 1 : Math.min(1.1, Math.max(0.85, rate));
  const gapMs = wordCount >= 6 && rate < 0.9 ? 280 : 90;

  unlockMediaSync();
  void unlockAllMediaPlayback().catch(() => undefined);
  const hasLocaleVoice = () =>
    window.speechSynthesis
      .getVoices()
      .some((v) => cfg.voiceLangPrefix.test(v.lang || ""));
  window.speechSynthesis.getVoices();
  // Desktop may still be loading voices. Wait briefly for the practice locale.
  // Phones must speak inside the tap, so they start immediately.
  if (!hasLocaleVoice() && !(isLikelyIOS() || isTouchMobile())) {
    await ensureVoicesLoaded();
  }

  try {
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
  } catch {
    /* ignore */
  }

  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    let settled = false;
    let index = 0;
    let gapTimer = 0;
    let keepAlive = 0;
    let guardTimer = 0;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      if (gapTimer) window.clearTimeout(gapTimer);
      if (keepAlive) window.clearInterval(keepAlive);
      if (guardTimer) window.clearTimeout(guardTimer);
      fn();
    };
    // Chrome pauses the queue after about 15s and never fires onend.
    keepAlive = window.setInterval(() => {
      if (settled) return;
      try {
        if (window.speechSynthesis.speaking) window.speechSynthesis.resume();
      } catch {
        /* ignore */
      }
    }, 4000);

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

    const voice = pickVoice(locale);

    const speakNext = () => {
      if (settled) return;
      if (index >= chunks.length) {
        signal?.removeEventListener("abort", onAbort);
        setTtsSpeaking(false);
        finish(() => resolve());
        return;
      }
      const chunk = chunks[index] ?? "";
      index += 1;
      const words = isCjkLocale(locale)
        ? chunk.replace(/\s+/g, "").length
        : chunk.split(/\s+/).filter(Boolean).length;

      const queue = (isRetry: boolean) => {
        if (settled) return;
        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = cfg.ttsLang;
        utterance.volume = 1;
        utterance.rate = speakRate;
        utterance.pitch = 1;
        const chosen = pickVoice(locale) ?? voice;
        if (chosen) utterance.voice = chosen;

        let moved = false;
        let started = false;
        let retryTimer = 0;
        let watchdog = 0;
        const advance = () => {
          if (moved || settled) return;
          moved = true;
          if (retryTimer) window.clearTimeout(retryTimer);
          if (watchdog) window.clearTimeout(watchdog);
          if (index >= chunks.length) {
            signal?.removeEventListener("abort", onAbort);
            setTtsSpeaking(false);
            finish(() => resolve());
            return;
          }
          gapTimer = window.setTimeout(speakNext, gapMs);
        };
        utterance.onstart = () => {
          started = true;
          // A missed onend used to drop the rest of the sentence.
          watchdog = window.setTimeout(advance, 900 + words * 420);
        };
        utterance.onend = advance;
        utterance.onerror = () => {
          if (!started && !isRetry) return;
          advance();
        };

        setTtsSpeaking(true);
        try {
          if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        } catch {
          /* ignore */
        }
        window.speechSynthesis.speak(utterance);

        if (!isRetry) {
          retryTimer = window.setTimeout(() => {
            if (started || settled || moved) return;
            try {
              window.speechSynthesis.cancel();
            } catch {
              /* ignore */
            }
            queue(true);
          }, 280);
        } else {
          retryTimer = window.setTimeout(() => {
            if (!started && !moved) advance();
          }, 700);
        }
      };

      queue(false);
    };

    speakNext();

    const guardMs = Math.min(28_000, Math.max(2500, wordCount * 520 + chunks.length * gapMs));
    guardTimer = window.setTimeout(() => {
      if (settled) return;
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
    // iPhone/Android time-stretch the MP3 and the word sounds warped.
    // Those devices play the recorded voice at its natural speed.
    const naturalRate = isLikelyIOS() || isTouchMobile();
    try {
      audio.playbackRate = naturalRate ? 1 : Math.min(1.35, Math.max(0.75, rate));
    } catch {
      /* ignore */
    }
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
  const locale = options.locale ?? getPracticeLocale();

  stopSpeaking();
  unlockMediaSync();

  // Prefer R2 MP3 (audio/ for EN, audio/{ja|zh|ko}/ for CJK), then TTS.
  const url = r2AudioUrl(questionId, locale);
  if (url) {
    try {
      await playMp3(url, rate, signal);
      return "mp3";
    } catch (err) {
      if (signal?.aborted) throw err;
      console.warn("[tts] MP3 → TTS", err);
    }
  }

  await speakWithSynthesis(text, rate, signal, locale);
  return "tts";
}

export async function playText(
  text: string,
  options: PlaySampleOptions = {},
): Promise<void> {
  stopSpeaking();
  unlockMediaSync();
  await speakWithSynthesis(
    text,
    options.rate ?? 1,
    options.signal,
    options.locale ?? getPracticeLocale(),
  );
}
