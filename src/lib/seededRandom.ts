/**
 * Classroom seed — Mulberry32 PRNG for identical question draws across devices.
 */

/** Hash a string (e.g. "4821") into a 32-bit seed. */
export function hashSeedString(input: string): number {
  let h = 1779033703 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    h = Math.imul(h ^ input.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h >>> 0) || 1;
}

/** Normalize classroom code to 4 digits (pads / strips non-digits). */
export function normalizeClassroomSeed(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length === 0) return "";
  return digits.padStart(4, "0");
}

export function randomClassroomSeed(): string {
  const n = Math.floor(Math.random() * 10000);
  return String(n).padStart(4, "0");
}

/** Mulberry32 — returns [0, 1) floats. */
export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: T[], seed: number): T[] {
  const copy = [...items];
  const rand = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Composite seed for act + filters so every PC draws the same 4×4 deck. */
export function classroomActSeed(
  classroomSeed: string,
  act: number,
  topic: string,
  level: string,
  mode: string,
): number {
  const code = normalizeClassroomSeed(classroomSeed);
  return hashSeedString(`${code}|a${act}|${topic}|${level}|${mode}`);
}
