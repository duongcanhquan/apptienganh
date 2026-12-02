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

/** Ngưỡng qua câu — đủ chắc để confetti / celebrate. */
export const AUTO_PASS_PERCENT = 78;
/** Gần đúng: động viên, không tung hoa. */
export const NEAR_MISS_PERCENT = 55;
/** Tổng số lần được nói một câu, kể cả lần đầu. */
export const MAX_SPEAK_ATTEMPTS = 3;

export const ROUND1_CONFIDENCE = 0.55;
export const ROUND2_CONFIDENCE = 0.6;
export const ROUND3_SENTENCE_RATIO = 0.75;
/** Long-sentence shadowing uses the same overlap bar as a full sentence. */
export const SHADOW_SENTENCE_RATIO = 0.75;

export type MatchQuality = "correct" | "near_miss" | "uncertain" | "wrong";

/**
 * Browsers often report confidence 0 when they have no score at all.
 * Missing score must not fail a strong transcript, but low measured
 * confidence should block borderline passes.
 */
export function confidenceAllows(
  confidence: number,
  threshold: number,
): boolean {
  if (!(confidence > 0)) return true;
  return confidence >= threshold;
}

export function matchQuality(
  matchPercent: number,
  confidence = 0,
): MatchQuality {
  if (matchPercent >= AUTO_PASS_PERCENT) {
    if (confidence > 0 && confidence < 0.35 && matchPercent < 90) {
      return "uncertain";
    }
    return "correct";
  }
  if (matchPercent >= NEAR_MISS_PERCENT) return "near_miss";
  if (confidence > 0 && confidence < 0.4) return "uncertain";
  return "wrong";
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
  asrConfidence?: number;
  matchQuality?: MatchQuality;
  /** Override context attempt (Round 4 manages its own tries). */
  attemptUsed?: AttemptNumber;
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
  quality: MatchQuality = passed ? "correct" : "wrong",
): string {
  if (quality === "correct" && percent >= 92) {
    return `Xuất sắc ${percent}%! Lyon muốn nhảy tưng tưng đến rụng bờm.`;
  }
  if (quality === "correct") {
    return `Lyon chấm ${percent}% — chuẩn rồi, qua câu tiếp thôi!`;
  }
  if (quality === "near_miss") {
    return attempt < MAX_SPEAK_ATTEMPTS
      ? `Suýt rồi — ${percent}%. Nghe Lyon rồi nói rõ hơn một nhịp nhé!`
      : `${percent}% — gần lắm rồi, Lyon ghi sổ và mình sang câu khác.`;
  }
  if (quality === "uncertain") {
    return attempt < MAX_SPEAK_ATTEMPTS
      ? `Lyon chưa nghe rõ (${percent}%). Nói gần mic, chậm và rõ hơn nhé!`
      : `Lyon chưa chắc bạn nói gì. Mình sang câu khác, lần sau nói rõ hơn nhé.`;
  }
  if (attempt < MAX_SPEAK_ATTEMPTS) {
    const left = MAX_SPEAK_ATTEMPTS - attempt;
    return left === 1
      ? `Mới ${percent}% thôi. Còn một lượt cuối — nghe Lyon rồi nói lại!`
      : `Mới ${percent}% thôi. Còn ${left} lượt, nghe Lyon rồi nói lại nhé!`;
  }
  return `${percent}% — chưa khớp. Lyon ghi sổ câu này, mình sang câu khác.`;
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

/** Apply ASR confidence: low confidence softens borderline passes. */
export function applyConfidenceGate(
  percent: number,
  confidence: number,
): number {
  if (!(confidence > 0)) return percent;
  if (confidence >= 0.55) return percent;
  if (confidence < 0.35) {
    // Very unsure ASR — pull score down unless already near-perfect
    if (percent >= 95) return percent;
    return Math.round(percent * (0.55 + confidence * 0.6));
  }
  // 0.35–0.55: mild penalty under 90%
  if (percent >= 90) return percent;
  return Math.round(percent * (0.75 + confidence * 0.35));
}

/** Chấm ngay theo % khớp. Đủ ngưỡng thì qua; chưa đủ thì làm lại. */
export function scoreSpokenAttempt(params: {
  question: Question;
  expected: string;
  transcript: string;
  attempt: AttemptNumber;
  confidence?: number;
}): ScoreOutcome {
  const rawPercent = spokenMatchPercent(params.expected, params.transcript);
  const percent = applyConfidenceGate(rawPercent, params.confidence ?? 0);
  return scoreFromPercent({
    question: params.question,
    percent,
    transcript: params.transcript,
    attempt: params.attempt,
    confidence: params.confidence,
  });
}

/** Ghi điểm khi % đã tính sẵn (ví dụ trung bình từ + câu). */
export function scoreFromPercent(params: {
  question: Question;
  percent: number;
  transcript: string;
  attempt: AttemptNumber;
  confidence?: number;
}): ScoreOutcome {
  const percent = Math.max(0, Math.min(100, Math.round(params.percent)));
  const maxScore = params.question.points;
  const { rawScore, score, stars, passed } = pointsFromPercent(
    maxScore,
    percent,
    params.attempt,
  );
  const quality = matchQuality(percent, params.confidence ?? 0);
  const reallyPassed = passed && quality === "correct";
  return {
    passed: reallyPassed,
    rawScore: reallyPassed ? rawScore : Math.min(rawScore, Math.round(maxScore * 0.45)),
    maxScore,
    score: reallyPassed
      ? score
      : quality === "near_miss"
        ? Math.round(score * 0.35)
        : 0,
    stars: reallyPassed ? stars : quality === "near_miss" ? 1 : 0,
    matchPercent: percent,
    asrConfidence: params.confidence,
    matchQuality: quality,
    heardText: params.transcript || "—",
    feedback: lyonScoreLine(percent, params.attempt, reallyPassed, quality),
    detail: `Khớp ${percent}% · ${qualityLabelVi(quality)}`,
  };
}

export function qualityLabelVi(quality: MatchQuality): string {
  switch (quality) {
    case "correct":
      return "Chuẩn";
    case "near_miss":
      return "Gần đúng";
    case "uncertain":
      return "Chưa rõ";
    default:
      return "Chưa khớp";
  }
}

function applyAttemptMultiplier(
  rawScore: number,
  maxScore: number,
  attempt: AttemptNumber,
): { score: number; stars: 0 | 1 | 2 | 3 } {
  if (rawScore <= 0) {
    return { score: 0, stars: 0 };
  }
  const score = attempt === 1 ? rawScore : Math.round(rawScore * 0.5);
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
  return scoreSpokenAttempt({
    question,
    expected,
    transcript,
    attempt,
    confidence,
  });
}

export function scoreShadowing(params: {
  question: Question;
  expected: string;
  transcript: string;
  confidence: number;
  attempt: AttemptNumber;
}): ScoreOutcome {
  return scoreSpokenAttempt({
    question: params.question,
    expected: params.expected,
    transcript: params.transcript,
    attempt: params.attempt,
    confidence: params.confidence,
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
  wordPercent?: number;
  sentencePercent?: number;
}): ScoreOutcome {
  const maxScore = params.question.points; // 30
  const wordPts = params.wordPassed ? 15 : 0;
  const sentencePts = params.sentencePassed ? 15 : 0;
  const rawScore = wordPts + sentencePts;
  const passed = wordPts > 0 && sentencePts > 0;
  const { score, stars } = applyAttemptMultiplier(
    rawScore,
    maxScore,
    params.attempt,
  );
  const matchPercent = Math.round(
    (((params.wordPercent ?? (params.wordPassed ? 100 : 0)) +
      (params.sentencePercent ?? (params.sentencePassed ? 100 : 0))) /
      2),
  );
  const quality = matchQuality(matchPercent);

  let feedback: string;
  if (passed) {
    feedback = `Đúng rồi! Từ khóa là “${params.question.answer}”.`;
  } else if (rawScore > 0) {
    feedback = "Gần rồi — Lyon ghi điểm một phần. Lần sau đọc đủ từ và câu nhé.";
  } else if (params.attempt === 1) {
    feedback = "Chưa khớp. Đọc gợi ý chậm rồi thử lại.";
  } else {
    feedback = `Đáp án là “${params.question.answer}”. Mình sang câu khác.`;
  }

  return {
    passed,
    rawScore,
    maxScore,
    score: passed ? score : rawScore > 0 ? Math.round(score * 0.4) : 0,
    stars: passed ? stars : rawScore > 0 ? 1 : 0,
    matchPercent,
    matchQuality: passed ? "correct" : rawScore > 0 ? "near_miss" : quality,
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
    matchPercent: 100,
    matchQuality: "correct",
    heardText: params.heardText ?? "(tự chấm: Đạt)",
    feedback:
      params.question.round === 2
        ? "Phát âm ổn! Lyon tự hào lắm."
        : "Giỏi lắm — Lyon ghi Đạt!",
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
    matchPercent: 0,
    matchQuality: "wrong",
    heardText: params.heardText ?? "(tự chấm: Chưa đạt)",
    feedback:
      params.attempt === 1
        ? "Chưa đạt — nghe Lyon rồi thử lại nhé!"
        : "Chưa khớp. Lyon đọc mẫu một lần nữa.",
  };
}

/** Round 4 step 3: match corrected sentence. Low ratio = 0 (no pity points). */
export function scoreRound4Step3(ratio: number): number {
  if (ratio >= 0.85) return 15;
  if (ratio >= 0.7) return 10;
  if (ratio >= 0.55) return 5;
  return 0;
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
  const matchPercent = Math.round((score / maxScore) * 100);
  const passed = step1 >= 12 && step3 >= 5;
  const quality = matchQuality(matchPercent);
  return {
    passed,
    rawScore: score,
    maxScore,
    score,
    stars: starsFromRatio(score / maxScore),
    matchPercent,
    matchQuality: passed
      ? "correct"
      : score > 0
        ? "near_miss"
        : quality === "near_miss"
          ? "near_miss"
          : "wrong",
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
