import type { Question } from "@/types/game";
import {
  fillBlankSentence,
  includesWord,
  sentenceMatchRatio,
} from "@/lib/pronunciation";
import { starsFromRatio } from "@/lib/scoring";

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

export type AttemptNumber = 1 | 2;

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
  expressionLadder?: {
    userSaid: string;
    grammarFixed: string;
    nativeProVersion: string;
    nativeWhy?: string;
  };
};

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
  const maxScore = question.points;
  const threshold =
    question.round === 2 ? ROUND2_CONFIDENCE : ROUND1_CONFIDENCE;
  const wordOk = includesWord(transcript, expected);
  const confOk = confidenceAllows(confidence, threshold);
  const passed = wordOk && confOk;

  if (passed) {
    const { score, stars } = applyAttemptMultiplier(maxScore, maxScore, attempt);
    return {
      passed: true,
      rawScore: maxScore,
      maxScore,
      score,
      stars,
      heardText: transcript,
      feedback:
        question.round === 2
          ? "Roar-some pronunciation!"
          : "Great job!",
    };
  }

  const reason = !wordOk
    ? `Chưa khớp từ “${expected}”.`
    : `Độ tin cậy ${(confidence * 100).toFixed(0)}% < ${(threshold * 100).toFixed(0)}%.`;

  return {
    passed: false,
    rawScore: 0,
    maxScore,
    score: 0,
    stars: 0,
    heardText: transcript || "—",
    feedback:
      attempt === 1
        ? "Almost! Listen again."
        : "Not quite. Here’s the model again.",
    detail: reason,
  };
}

export function scoreShadowing(params: {
  question: Question;
  expected: string;
  transcript: string;
  confidence: number;
  attempt: AttemptNumber;
}): ScoreOutcome {
  const ratio = sentenceMatchRatio(params.expected, params.transcript);
  const passed =
    ratio >= SHADOW_SENTENCE_RATIO &&
    confidenceAllows(params.confidence, ROUND1_CONFIDENCE);
  const maxScore = params.question.points;
  const rawScore = passed ? maxScore : 0;
  const { score, stars } = applyAttemptMultiplier(
    rawScore,
    maxScore,
    params.attempt,
  );
  return {
    passed,
    rawScore,
    maxScore,
    score,
    stars,
    heardText: params.transcript || "—",
    feedback: passed
      ? "Shadowing tốt! Nối âm khá mượt."
      : params.attempt === 1
        ? "Thử lại — đọc chậm theo nhịp câu dài."
        : "Gần rồi — nghe mẫu và luyện thêm nhé.",
    detail: `Khớp câu ${Math.round(ratio * 100)}%`,
  };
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
