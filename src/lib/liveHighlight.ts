import {
  isCjkText,
  normalizeSpeechText,
  speechTokens,
  stringSimilarity,
} from "@/lib/speechMatcher";

/** Which reference tokens are already matched by the live/interim transcript. */
export function matchedTokenMask(
  reference: string,
  hypothesis: string,
): boolean[] {
  const ref = speechTokens(reference);
  const hyp = speechTokens(hypothesis);
  const used = new Set<number>();
  return ref.map((tok) => {
    for (let i = 0; i < hyp.length; i += 1) {
      if (used.has(i)) continue;
      const h = hyp[i];
      if (h === tok || stringSimilarity(h, tok) >= 0.85) {
        used.add(i);
        return true;
      }
    }
    return false;
  });
}

/**
 * Display tokens aligned with speechTokens / matchedTokenMask.
 * EN keeps original casing by space; CJK uses character units.
 */
export function displayWords(text: string): string[] {
  if (isCjkText(text)) {
    return speechTokens(text);
  }
  return text.trim().split(/\s+/).filter(Boolean);
}

export function liveMatchRatio(reference: string, hypothesis: string): number {
  const mask = matchedTokenMask(reference, hypothesis);
  if (mask.length === 0) return 0;
  return mask.filter(Boolean).length / mask.length;
}

export function normalizeForCompare(s: string): string {
  return normalizeSpeechText(s);
}
