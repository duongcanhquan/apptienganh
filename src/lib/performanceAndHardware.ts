/**
 * Speak Quest V4 — zero-lag performance & cross-device hardware helpers.
 */

import { mimeBase, pickSupportedAudioMime } from "@/lib/mediaHardware";
import {
  getPracticeLocaleConfig,
  type PracticeLocaleId,
} from "@/lib/practiceLocale";

/** Target bitrate for Gemini uploads (~20KB for 5s mono). */
export const GEMINI_AUDIO_BITRATE = 32_000;

const PRELOAD_CACHE = new Map<string, HTMLAudioElement>();
let sharedAudioContext: AudioContext | null = null;
let performanceModeCache: boolean | null = null;

export function r2AudioUrl(
  questionId: string,
  locale?: PracticeLocaleId,
): string | null {
  const base = process.env.NEXT_PUBLIC_R2_BASE_URL?.replace(/\/$/, "");
  if (!base) return null;
  const prefix = getPracticeLocaleConfig(locale).audioPrefix;
  const folder = prefix ? `audio/${prefix}` : "audio";
  return `${base}/${folder}/${questionId}.mp3`;
}

function preloadCacheKey(
  questionId: string,
  locale?: PracticeLocaleId,
): string {
  const prefix = getPracticeLocaleConfig(locale).audioPrefix || "en";
  return `${prefix}:${questionId}`;
}

/** Prefetch next question MP3 into browser cache (0ms start when playing). */
export function preloadQuestionAudio(
  questionId: string | null | undefined,
  locale?: PracticeLocaleId,
): void {
  if (typeof window === "undefined" || !questionId) return;
  const url = r2AudioUrl(questionId, locale);
  if (!url) return;
  const key = preloadCacheKey(questionId, locale);
  if (PRELOAD_CACHE.has(key)) return;
  try {
    const audio = new Audio();
    audio.preload = "auto";
    // Match playMp3: omit crossOrigin so playback works even if CORS
    // origins lag behind custom production domains.
    audio.src = url;
    PRELOAD_CACHE.set(key, audio);
    // Kick network fetch without playing
    void audio.load();
  } catch {
    /* ignore */
  }
}

export function preloadNextInQueue(
  questions: Array<{ id: string }>,
  index: number,
  locale?: PracticeLocaleId,
): void {
  const next = questions[index + 1];
  if (next) preloadQuestionAudio(next.id, locale);
}

/** Single shared AudioContext for the whole app (mic level, SFX analysis, etc.). */
export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!sharedAudioContext || sharedAudioContext.state === "closed") {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      sharedAudioContext = new Ctor();
    }
    if (typeof window !== "undefined") {
      (window as unknown as { __sqAudioCtx?: AudioContext }).__sqAudioCtx =
        sharedAudioContext;
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

export async function resumeSharedAudioContext(): Promise<AudioContext | null> {
  const ctx = getSharedAudioContext();
  if (!ctx) return null;
  try {
    if (typeof window !== "undefined") {
      (window as unknown as { __sqAudioCtx?: AudioContext }).__sqAudioCtx = ctx;
    }
    if (ctx.state === "suspended") await ctx.resume();
  } catch {
    /* ignore */
  }
  return ctx;
}

/** Stop every track on a MediaStream (mic/camera) and clear references. */
export function stopMediaStream(stream: MediaStream | null | undefined): void {
  if (!stream) return;
  try {
    stream.getTracks().forEach((t) => {
      try {
        t.stop();
      } catch {
        /* ignore */
      }
    });
  } catch {
    /* ignore */
  }
}

export type LightweightRecorderOptions = {
  /** Default 32000 for Gemini-friendly ~20KB/5s clips */
  audioBitsPerSecond?: number;
  timesliceMs?: number;
};

/** Create a low-bitrate MediaRecorder for Gemini multimodal uploads. */
export function createLightweightRecorder(
  stream: MediaStream,
  options: LightweightRecorderOptions = {},
): MediaRecorder {
  const mime = pickSupportedAudioMime();
  const bits = options.audioBitsPerSecond ?? GEMINI_AUDIO_BITRATE;
  const init: MediaRecorderOptions = {
    audioBitsPerSecond: bits,
  };
  if (mime) init.mimeType = mime;
  try {
    return new MediaRecorder(stream, init);
  } catch {
    try {
      return mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
    } catch {
      return new MediaRecorder(stream);
    }
  }
}

export function recorderMime(recorder: MediaRecorder, fallback = "audio/webm"): string {
  return mimeBase(recorder.mimeType || fallback);
}

/** Auto Performance Mode: low cores or reduced-motion → lighter visuals. */
export function detectPerformanceMode(): boolean {
  if (typeof window === "undefined") return false;
  if (performanceModeCache != null) return performanceModeCache;
  let low = false;
  try {
    const cores = navigator.hardwareConcurrency ?? 8;
    if (cores <= 4) low = true;
  } catch {
    /* ignore */
  }
  try {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      low = true;
    }
  } catch {
    /* ignore */
  }
  performanceModeCache = low;
  return low;
}

export function applyPerformanceModeToDocument(enabled?: boolean): boolean {
  if (typeof document === "undefined") return false;
  const on = enabled ?? detectPerformanceMode();
  document.documentElement.classList.toggle("sq-perf-low", on);
  document.documentElement.dataset.sqPerf = on ? "low" : "high";
  return on;
}

export function particleBudget(base: number): number {
  return detectPerformanceMode() ? Math.max(1, Math.round(base * 0.35)) : base;
}

export function shouldUseHeavyBlur(): boolean {
  return !detectPerformanceMode();
}
