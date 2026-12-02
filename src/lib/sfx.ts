/**
 * Short, cheerful SFX synthesized with Web Audio API (no external MP3).
 * - ting  → correct answer
 * - boop  → try again
 * - fanfare → round / summary victory
 */

import { unlockAllMediaPlayback } from "@/lib/mobileMedia";
import { resumeSharedAudioContext } from "@/lib/performanceAndHardware";

let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) sharedCtx = new Ctx();
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

function tone(
  ctx: AudioContext,
  {
    frequency,
    start,
    duration,
    type = "sine",
    gain = 0.12,
    slideTo,
  }: {
    frequency: number;
    start: number;
    duration: number;
    type?: OscillatorType;
    gain?: number;
    slideTo?: number;
  },
) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (slideTo !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, slideTo),
      start + duration,
    );
  }
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** Bright “ting” when the player answers correctly. */
export function playCorrect(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(ctx, { frequency: 880, start: t, duration: 0.12, type: "triangle", gain: 0.14 });
  tone(ctx, {
    frequency: 1320,
    start: t + 0.05,
    duration: 0.18,
    type: "sine",
    gain: 0.1,
  });
  tone(ctx, {
    frequency: 1760,
    start: t + 0.1,
    duration: 0.22,
    type: "sine",
    gain: 0.06,
  });
}

/** Soft “bụp” when the player needs another try. */
export function playRetry(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(ctx, {
    frequency: 220,
    start: t,
    duration: 0.16,
    type: "sine",
    gain: 0.14,
    slideTo: 140,
  });
  tone(ctx, {
    frequency: 160,
    start: t + 0.04,
    duration: 0.14,
    type: "triangle",
    gain: 0.08,
    slideTo: 100,
  });
}

/** Warm “almost” chime — close but no celebration. */
export function playNearMiss(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(ctx, {
    frequency: 523.25,
    start: t,
    duration: 0.14,
    type: "triangle",
    gain: 0.11,
  });
  tone(ctx, {
    frequency: 659.25,
    start: t + 0.1,
    duration: 0.16,
    type: "sine",
    gain: 0.09,
    slideTo: 580,
  });
}

/** Soft encourage blip when Lyon coaches a miss. */
export function playEncourage(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(ctx, {
    frequency: 392,
    start: t,
    duration: 0.12,
    type: "sine",
    gain: 0.1,
  });
  tone(ctx, {
    frequency: 494,
    start: t + 0.11,
    duration: 0.18,
    type: "triangle",
    gain: 0.08,
  });
}

/** Bigger sparkle for a clean pass (used with confetti). */
export function playCelebrate(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  playCorrect();
  tone(ctx, {
    frequency: 1046.5,
    start: t + 0.18,
    duration: 0.2,
    type: "sine",
    gain: 0.07,
  });
  tone(ctx, {
    frequency: 1318.5,
    start: t + 0.28,
    duration: 0.24,
    type: "triangle",
    gain: 0.05,
  });
}

/** Short victory jingle for M6 (round complete) and M7 (summary). */
export function playVictory(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((freq, i) => {
    tone(ctx, {
      frequency: freq,
      start: t + i * 0.12,
      duration: 0.22,
      type: i === notes.length - 1 ? "triangle" : "sine",
      gain: 0.11 - i * 0.01,
    });
  });
  // Soft sparkle on top of the last note
  tone(ctx, {
    frequency: 1568,
    start: t + 0.42,
    duration: 0.28,
    type: "sine",
    gain: 0.05,
  });
}

export function unlockAudio(): void {
  const ctx = getCtx();
  if (ctx && ctx.state === "suspended") {
    void ctx.resume();
  }
  void resumeSharedAudioContext();
  // Critical for iPhone/Android: unlock speechSynthesis + HTMLAudio in this gesture
  void unlockAllMediaPlayback();
}

/** Cinematic whoosh for act transition banners. */
export function playWhoosh(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const bufferSize = 2 * ctx.sampleRate;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(400, t);
  filter.frequency.exponentialRampToValueAtTime(2400, t + 0.35);
  filter.Q.value = 0.7;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.22, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  noise.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  noise.start(t);
  noise.stop(t + 0.45);

  tone(ctx, {
    frequency: 180,
    start: t,
    duration: 0.28,
    type: "sawtooth",
    gain: 0.05,
    slideTo: 80,
  });
}
