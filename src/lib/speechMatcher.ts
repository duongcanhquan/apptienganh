/**
 * Fair speech matching: EN contractions + WER; CJK keeps script and
 * compares character tokens.
 */

const CJK_CHAR =
  /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uac00-\ud7af]/;

export function isCjkText(input: string): boolean {
  const compact = input.replace(/\s+/g, "");
  if (!compact) return false;
  const hits = compact.match(new RegExp(CJK_CHAR.source, "g")) ?? [];
  return hits.length / compact.length >= 0.25;
}

const CONTRACTIONS: Record<string, string> = {
  "i'm": "i am",
  "you're": "you are",
  "we're": "we are",
  "they're": "they are",
  "he's": "he is",
  "she's": "she is",
  "it's": "it is",
  "that's": "that is",
  "what's": "what is",
  "who's": "who is",
  "there's": "there is",
  "here's": "here is",
  "isn't": "is not",
  "aren't": "are not",
  "wasn't": "was not",
  "weren't": "were not",
  "don't": "do not",
  "doesn't": "does not",
  "didn't": "did not",
  "can't": "cannot",
  "cannot": "cannot",
  "couldn't": "could not",
  "shouldn't": "should not",
  "wouldn't": "would not",
  "won't": "will not",
  "haven't": "have not",
  "hasn't": "has not",
  "hadn't": "had not",
  "let's": "let us",
  "i've": "i have",
  "you've": "you have",
  "we've": "we have",
  "they've": "they have",
  "i'll": "i will",
  "you'll": "you will",
  "we'll": "we will",
  "they'll": "they will",
  "i'd": "i would",
  "you'd": "you would",
  "we'd": "we would",
  "they'd": "they would",
};

/** Lowercase, strip punctuation; CJK keeps letters, EN expands contractions. */
export function normalizeSpeechText(input: string): string {
  if (isCjkText(input)) {
    return input
      .normalize("NFKC")
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .replace(/\s+/g, "")
      .toLowerCase()
      .trim();
  }

  let s = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Expand contractions token-wise
  s = s
    .split(" ")
    .map((tok) => CONTRACTIONS[tok] ?? tok)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  return s;
}

export function speechTokens(input: string): string[] {
  if (isCjkText(input)) {
    const compact = normalizeSpeechText(input);
    return compact ? [...compact] : [];
  }
  return normalizeSpeechText(input).split(" ").filter(Boolean);
}

/** Levenshtein distance between two strings. */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = i - 1;
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cur = row[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + cost);
      prev = cur;
    }
  }
  return row[b.length];
}

/** Similarity 0–1 from Levenshtein on normalized full strings. */
export function stringSimilarity(a: string, b: string): number {
  const na = normalizeSpeechText(a);
  const nb = normalizeSpeechText(b);
  if (!na && !nb) return 1;
  if (!na || !nb) return 0;
  const dist = levenshtein(na, nb);
  return 1 - dist / Math.max(na.length, nb.length);
}

/**
 * Word Error Rate against reference tokens.
 * substitutions + deletions + insertions / refLength
 */
export function wordErrorRate(reference: string, hypothesis: string): number {
  const ref = speechTokens(reference);
  const hyp = speechTokens(hypothesis);
  if (ref.length === 0) return hyp.length === 0 ? 0 : 1;

  const m = ref.length;
  const n = hyp.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array.from({ length: n + 1 }, () => 0),
  );
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = ref[i - 1] === hyp[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
    }
  }
  return dp[m][n] / m;
}

/** 1 - WER, clamped 0–1. */
export function wordSimilarity(reference: string, hypothesis: string): number {
  return Math.max(0, Math.min(1, 1 - wordErrorRate(reference, hypothesis)));
}

/** Whole-word / fuzzy match for short targets (R1–R2 words). */
export function matchesTargetWord(
  transcript: string,
  expected: string,
): boolean {
  const want = normalizeSpeechText(expected);
  if (!want) return false;
  if (isCjkText(expected) || isCjkText(transcript)) {
    const heard = normalizeSpeechText(transcript);
    if (!heard) return false;
    if (heard.includes(want) || want.includes(heard)) return true;
    return stringSimilarity(heard, want) >= 0.72;
  }
  const parts = speechTokens(transcript);
  if (parts.includes(want)) return true;
  if (parts.join("") === want.replace(/\s+/g, "")) return true;
  // Fuzzy: any token close enough (typos / near-homophones length-tolerant)
  for (const p of parts) {
    if (stringSimilarity(p, want) >= 0.82) return true;
  }
  return stringSimilarity(transcript, expected) >= 0.78;
}

/** Sentence overlap using token hits + WER blend. */
export function sentenceMatchScore(
  expected: string,
  transcript: string,
): number {
  const a = speechTokens(expected);
  const b = new Set(speechTokens(transcript));
  if (a.length === 0) return 0;
  let hit = 0;
  for (const t of a) {
    if (b.has(t)) {
      hit += 1;
      continue;
    }
    // soft match near tokens
    for (const h of b) {
      if (stringSimilarity(t, h) >= 0.85) {
        hit += 0.85;
        break;
      }
    }
  }
  const overlap = hit / a.length;
  const werScore = wordSimilarity(expected, transcript);
  return overlap * 0.55 + werScore * 0.45;
}
