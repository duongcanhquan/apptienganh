/**
 * Thought-group chunking — split long sentences into breath groups.
 */

const CONJ_SPLIT =
  /\s+(?=(?:and|but|or|so|because|when|while|after|before|if|although|though|which|that|who)\b)/i;

/** Split by commas / conjunctions into short breath groups. */
export function chunkThoughtGroups(sentence: string): string[] {
  const raw = sentence.trim();
  if (!raw) return [];

  const byComma = raw
    .split(/,/)
    .map((s) => s.trim())
    .filter(Boolean);

  const groups: string[] = [];
  for (const part of byComma) {
    const words = part.split(/\s+/).filter(Boolean);
    if (words.length <= 8) {
      groups.push(part);
      continue;
    }
    const sub = part
      .split(CONJ_SPLIT)
      .map((s) => s.trim())
      .filter(Boolean);
    if (sub.length > 1) {
      groups.push(...sub);
    } else {
      // Hard wrap ~6–8 words
      for (let i = 0; i < words.length; i += 7) {
        groups.push(words.slice(i, i + 7).join(" "));
      }
    }
  }

  return groups.length > 0 ? groups : [raw];
}

/** Display string with `|` separators. */
export function formatThoughtGroups(sentence: string): string {
  return chunkThoughtGroups(sentence).join(" | ");
}

export function shouldOfferChunkPractice(
  sentence: string | null | undefined,
  longMode: boolean,
): boolean {
  if (!longMode || !sentence) return false;
  const n = sentence.trim().split(/\s+/).filter(Boolean).length;
  return n >= 10 || /[,;]/.test(sentence);
}
