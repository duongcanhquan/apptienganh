/**
 * Fair speech matching: EN contractions + WER; CJK keeps script and
 * compares character tokens. Prefer recall on short targets, precision
 * on long ones (no “said 2 chars → pass whole sentence”).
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

/** Common ASR / spelling variants → canonical token. */
const EN_VARIANTS: Record<string, string> = {
  ok: "okay",
  gonna: "going to",
  wanna: "want to",
  gotta: "got to",
  kinda: "kind of",
  sorta: "sort of",
  lemme: "let me",
  gimme: "give me",
  dunno: "do not know",
  yeah: "yes",
  yep: "yes",
  nope: "no",
  colour: "color",
  favour: "favor",
  favourite: "favorite",
  centre: "center",
  theatre: "theater",
  travelling: "traveling",
  practise: "practice",
};

const EN_FILLERS = new Set([
  "um",
  "uh",
  "erm",
  "ah",
  "hmm",
  "huh",
  "like",
]);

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

  s = s
    .split(" ")
    .map((tok) => CONTRACTIONS[tok] ?? tok)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  s = s
    .split(" ")
    .flatMap((tok) => {
      const mapped = EN_VARIANTS[tok];
      if (!mapped) return [tok];
      return mapped.split(" ");
    })
    .filter((tok) => tok && !EN_FILLERS.has(tok))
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

/** Short target? CJK uses character count; EN uses space words. */
export function isShortSpeechTarget(expected: string): boolean {
  if (isCjkText(expected)) {
    return speechTokens(expected).length <= 4;
  }
  return expected.trim().split(/\s+/).filter(Boolean).length <= 2;
}

/**
 * Whole-word / fuzzy match for short targets (R1–R2 words).
 * Long CJK sentences must NOT pass when the learner only said a fragment.
 */
export function matchesTargetWord(
  transcript: string,
  expected: string,
): boolean {
  const want = normalizeSpeechText(expected);
  if (!want) return false;

  if (isCjkText(expected) || isCjkText(transcript)) {
    const heard = normalizeSpeechText(transcript);
    if (!heard) return false;
    if (heard === want) return true;

    const short = isShortSpeechTarget(expected);
    if (short) {
      if (heard === want) return true;
      // Only accept substring if coverage is high (avoids 1-char false pass).
      if (heard.includes(want) && want.length / heard.length >= 0.7) return true;
      if (want.includes(heard) && heard.length / want.length >= 0.85) return true;
      return stringSimilarity(heard, want) >= 0.84;
    }

    // Long target: require substantial coverage, not a tiny substring.
    if (heard.includes(want)) return true;
    if (want.includes(heard) && heard.length / want.length >= 0.85) {
      return true;
    }
    return stringSimilarity(heard, want) >= 0.88;
  }

  const parts = speechTokens(transcript);
  if (parts.includes(want)) return true;
  if (parts.join("") === want.replace(/\s+/g, "")) return true;
  // Prefer the closest single token — don't pass on a weak cousin word.
  let bestTok = 0;
  for (const p of parts) {
    bestTok = Math.max(bestTok, stringSimilarity(p, want));
  }
  if (bestTok >= 0.9) return true;
  return stringSimilarity(transcript, expected) >= 0.86;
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
    // soft match near tokens (stricter — avoid false credit)
    for (const h of b) {
      if (stringSimilarity(t, h) >= 0.9) {
        hit += 0.8;
        break;
      }
    }
  }
  const overlap = hit / a.length;
  const werScore = wordSimilarity(expected, transcript);
  // Weight WER more so missing half the sentence cannot pass easily.
  return overlap * 0.45 + werScore * 0.55;
}

/**
 * Pick the ASR alternative that best matches the expected prompt.
 * Falls back to the first non-empty candidate.
 */
export function pickBestTranscript(
  candidates: Array<{ transcript: string; confidence?: number }>,
  expected?: string,
): { transcript: string; confidence: number } {
  const cleaned = candidates
    .map((c) => ({
      transcript: (c.transcript || "").trim(),
      confidence: c.confidence && c.confidence > 0 ? c.confidence : 0,
    }))
    .filter((c) => c.transcript);

  if (cleaned.length === 0) {
    return { transcript: "", confidence: 0 };
  }
  if (!expected?.trim() || cleaned.length === 1) {
    return cleaned[0];
  }

  let best = cleaned[0];
  let bestScore = -1;
  for (const c of cleaned) {
    const percent = isShortSpeechTarget(expected)
      ? matchesTargetWord(c.transcript, expected)
        ? 1
        : stringSimilarity(c.transcript, expected)
      : sentenceMatchScore(expected, c.transcript);
    // Missing confidence contributes 0 — never invent a phantom bonus.
    const score = percent * 0.9 + (c.confidence > 0 ? c.confidence : 0) * 0.1;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}
