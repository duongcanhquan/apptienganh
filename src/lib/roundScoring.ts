import type { Question } from "@/types/game";
import {
  fillBlankSentence,
  includesWord,
  sentenceMatchRatio,
} from "@/lib/pronunciation";
import {
  isShortSpeechTarget,
  matchesTargetWord,
  sentenceMatchScore,
  speechTokens,
  stringSimilarity,
} from "@/lib/speechMatcher";
import { starsFromRatio } from "@/lib/scoring";

/** Ngưỡng để qua câu. Dưới mức này được nói lại. */
export const AUTO_PASS_PERCENT = 60;
/** Tổng số lần được nói một câu, kể cả lần đầu. */
export const MAX_SPEAK_ATTEMPTS = 3;

export const ROUND1_CONFIDENCE = 0.6;
export const ROUND2_CONFIDENCE = 0.7;
export const ROUND3_SENTENCE_RATIO = 0.7;
/** Long-sentence shadowing uses the same overlap bar as a full sentence. */
export const SHADOW_SENTENCE_RATIO = 0.7;

/**
 * Browsers often report confidence 0 when they have no score at all.
 * A missing score must not fail a correct transcript, and must not be
 * treated as a measured pass either — the transcript check still applies.
 */
export function confidenceAllows(confidence: number, threshold: number): boolean {
  if (!(confidence > 0)) return true;
  return confidence >= threshold;
}

export type AttemptNumber = 1 | 2 | 3;

export type ScoreOutcome = {
  passed: boolean;
  rawScore: number;
  maxScore: number;
  /** After attempt multiplier (100% / 50%) — Round 4 uses raw total */
  score: number;
  stars: 0 | 1 | 2 | 3;
  heardText: string;
  feedback: string;
  detail?: string;
  step1Score?: number;
  step3Score?: number;
  weakWords?: string[];
  correctedSentence?: string;
  userTranscript?: string;
  videoUrl?: string | null;
  answerDurationMs?: number;
  audioEnriching?: boolean;
  pronunciationErrors?: string[];
  intonationScore?: number;
  fluencyWpm?: number;
  /** 0–100, độ khớp lời nói với câu mẫu. */
  matchPercent?: number;
  expressionLadder?: {
    userSaid: string;
    grammarFixed: string;
    nativeProVersion: string;
    nativeWhy?: string;
  };
};

/** 0–100. Từ ngắn lấy độ giống tốt nhất; câu dài lấy độ khớp cả câu. */
export function spokenMatchPercent(expected: string, transcript: string): number {
  const want = expected.trim();
  const heard = transcript.trim();
  if (!want || !heard) return 0;
  // CJK has no spaces — use character tokens, not English word split.
  if (isShortSpeechTarget(want)) {
    if (matchesTargetWord(heard, want)) return 100;
    let best = stringSimilarity(heard, want);
    for (const token of speechTokens(heard)) {
      best = Math.max(best, stringSimilarity(token, want));
    }
    return Math.round(Math.max(0, Math.min(1, best)) * 100);
  }
  return Math.round(
    Math.max(0, Math.min(1, sentenceMatchScore(want, heard))) * 100,
  );
}

export function lyonScoreLine(
  percent: number,
  attempt: AttemptNumber,
  passed: boolean,
): string {
  if (percent >= 90) {
    return `Đúng ${percent}%! Lyon muốn nhảy tưng tưng đến rụng bờm.`;
  }
  if (passed) {
    return `Lyon chấm ${percent}% — ngon lành, qua câu tiếp thôi!`;
  }
  if (attempt < MAX_SPEAK_ATTEMPTS) {
    const left = MAX_SPEAK_ATTEMPTS - attempt;
    return left === 1
      ? `Mới ${percent}% thôi. Còn một lượt cuối, nghe Lyon rồi nói lại nhé!`
      : `Mới ${percent}% thôi. Còn ${left} lượt, nghe Lyon rồi nói lại nhé!`;
  }
  return `${percent}% — Lyon ghi sổ câu này, mình sang câu khác.`;
}

function pointsFromPercent(
  maxScore: number,
  percent: number,
  attempt: AttemptNumber,
) {
  const rawScore = Math.round((maxScore * percent) / 100);
  const passed = percent >= AUTO_PASS_PERCENT;
  const { score, stars } = applyAttemptMultiplier(rawScore, maxScore, attempt);
  return { rawScore, score, stars, passed };
}

/** Chấm ngay theo % khớp. Đủ ngưỡng thì qua; chưa đủ thì làm lại. */
export function scoreSpokenAttempt(params: {
  question: Question;
  expected: string;
  transcript: string;
  attempt: AttemptNumber;
}): ScoreOutcome {
  const percent = spokenMatchPercent(params.expected, params.transcript);
  return scoreFromPercent({
    question: params.question,
    percent,
    transcript: params.transcript,
    attempt: params.attempt,
  });
}

/** Ghi điểm khi % đã tính sẵn (ví dụ trung bình từ + câu). */
export function scoreFromPercent(params: {
  question: Question;
  percent: number;
  transcript: string;
  attempt: AttemptNumber;
}): ScoreOutcome {
  const percent = Math.max(0, Math.min(100, Math.round(params.percent)));
  const maxScore = params.question.points;
  const { rawScore, score, stars, passed } = pointsFromPercent(
    maxScore,
    percent,
    params.attempt,
  );
  return {
    passed,
    rawScore,
    maxScore,
    score,
    stars,
    matchPercent: percent,
    heardText: params.transcript || "—",
    feedback: lyonScoreLine(percent, params.attempt, passed),
    detail: `Khớp ${percent}%`,
  };
}

function applyAttemptMultiplier(
  rawScore: number,
  maxScore: number,
  attempt: AttemptNumber,
): { score: number; stars: 0 | 1 | 2 | 3 } {
  if (rawScore <= 0) {
    return { score: 0, stars: 0 };
  }
  const score =
    attempt === 1 ? rawScore : Math.round(rawScore * 0.5);
  return { score, stars: starsFromRatio(score / maxScore) };
}

export function scoreRound1or2(params: {
  question: Question;
  transcript: string;
  confidence: number;
  attempt: AttemptNumber;
}): ScoreOutcome {
  const { question, transcript, confidence, attempt } = params;
  const expected = question.word ?? "";
  void confidence;
  return scoreSpokenAttempt({ question, expected, transcript, attempt });
}

export function scoreShadowing(params: {
  question: Question;
  expected: string;
  transcript: string;
  confidence: number;
  attempt: AttemptNumber;
}): ScoreOutcome {
  void params.confidence;
  return scoreSpokenAttempt({
    question: params.question,
    expected: params.expected,
    transcript: params.transcript,
    attempt: params.attempt,
  });
}

export function scoreRound3Word(params: {
  question: Question;
  transcript: string;
}): { passed: boolean; heardText: string } {
  const answer = params.question.answer ?? "";
  return {
    passed: includesWord(params.transcript, answer),
    heardText: params.transcript || "—",
  };
}

export function scoreRound3Sentence(params: {
  question: Question;
  transcript: string;
}): { passed: boolean; ratio: number; expected: string; heardText: string } {
  const answer = params.question.answer ?? "";
  const blank = params.question.blankSentence ?? "";
  const expected = fillBlankSentence(blank, answer);
  const ratio = sentenceMatchRatio(expected, params.transcript);
  return {
    passed: ratio >= ROUND3_SENTENCE_RATIO,
    ratio,
    expected,
    heardText: params.transcript || "—",
  };
}

export function finalizeRound3(params: {
  question: Question;
  attempt: AttemptNumber;
  wordPassed: boolean;
  sentencePassed: boolean;
  heardText: string;
}): ScoreOutcome {
  const maxScore = params.question.points; // 30
  const wordPts = params.wordPassed ? 15 : 0;
  const sentencePts = params.sentencePassed ? 15 : 0;
  const rawScore = wordPts + sentencePts;
  const passed = rawScore > 0;
  const { score, stars } = applyAttemptMultiplier(
    rawScore,
    maxScore,
    params.attempt,
  );

  let feedback: string;
  if (rawScore === maxScore) {
    feedback = `Yes! The word is ${params.question.answer}.`;
  } else if (rawScore > 0) {
    feedback = "Good try — partial credit.";
  } else if (params.attempt === 1) {
    feedback = "Not quite. Think about the clue.";
  } else {
    feedback = `The word is ${params.question.answer}.`;
  }

  return {
    passed,
    rawScore,
    maxScore,
    score,
    stars,
    heardText: params.heardText,
    feedback,
    detail: `Từ: ${wordPts}/15 · Câu: ${sentencePts}/15`,
  };
}

export function manualPass(params: {
  question: Question;
  attempt: AttemptNumber;
  heardText?: string;
}): ScoreOutcome {
  const maxScore = params.question.points;
  const { score, stars } = applyAttemptMultiplier(
    maxScore,
    maxScore,
    params.attempt,
  );
  return {
    passed: true,
    rawScore: maxScore,
    maxScore,
    score,
    stars,
    heardText: params.heardText ?? "(tự chấm: Đạt)",
    feedback:
      params.question.round === 2
        ? "Roar-some pronunciation!"
        : "Great job!",
  };
}

export function manualFail(params: {
  question: Question;
  attempt: AttemptNumber;
  heardText?: string;
}): ScoreOutcome {
  return {
    passed: false,
    rawScore: 0,
    maxScore: params.question.points,
    score: 0,
    stars: 0,
    heardText: params.heardText ?? "(tự chấm: Chưa đạt)",
    feedback:
      params.attempt === 1
        ? "Almost! Listen again."
        : "Not quite. Here’s the model again.",
  };
}

/** Round 4 step 3: match corrected sentence. Always ≥ 5 for trying. */
export function scoreRound4Step3(ratio: number): number {
  if (ratio >= 0.8) return 15;
  if (ratio >= 0.6) return 10;
  return 5;
}

export function finalizeRound4(params: {
  step1Score: number;
  step3Score: number;
  heardText: string;
  feedback: string;
  weakWords?: string[];
  correctedSentence?: string;
  userTranscript?: string;
  videoUrl?: string | null;
  expressionLadder?: ScoreOutcome["expressionLadder"];
  answerDurationMs?: number;
}): ScoreOutcome {
  const maxScore = 40;
  const step1 = Math.max(0, Math.min(25, Math.round(params.step1Score)));
  const step3 = Math.max(0, Math.min(15, Math.round(params.step3Score)));
  const score = step1 + step3;
  return {
    passed: score > 0,
    rawScore: score,
    maxScore,
    score,
    stars: starsFromRatio(score / maxScore),
    heardText: params.heardText,
    feedback: params.feedback,
    detail: `Trả lời: ${step1}/25 · Phát âm lại: ${step3}/15`,
    step1Score: step1,
    step3Score: step3,
    weakWords: params.weakWords,
    correctedSentence: params.correctedSentence,
    userTranscript: params.userTranscript,
    videoUrl: params.videoUrl ?? null,
    expressionLadder: params.expressionLadder,
    answerDurationMs: params.answerDurationMs,
  };
}
