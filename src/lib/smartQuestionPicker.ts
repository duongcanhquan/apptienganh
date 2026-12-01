/**
 * Legacy picker — V3.1 uses `sessionEngine.pickQuestions` instead.
 * Kept so old imports compile.
 */
import {
  pickQuestions,
  type PersistedSession,
} from "@/lib/sessionEngine";
import type {
  BankQuestion,
  DifficultyFilter,
  RoundNumber,
  TopicFilter,
} from "@/types/game";

export const DRAW_COUNT = 4;

export function fisherYatesShuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export type PickRequest = {
  round: RoundNumber;
  topic: TopicFilter;
  difficulty: DifficultyFilter;
  masteredIds: string[];
  reviewIds: string[];
  count?: number;
};

export type PickResult = {
  questions: BankQuestion[];
  usedReviewId: string | null;
  generatedCount: number;
};

export async function pickSmartQuestions(
  req: PickRequest,
): Promise<PickResult> {
  const level =
    req.difficulty === "all" ? "adaptive" : req.difficulty;
  const result = pickQuestions({
    act: req.round,
    topic: req.topic,
    level,
    mode: "standard",
    usedIds: req.masteredIds,
    adaptiveLevel: "medium",
    count: req.count ?? DRAW_COUNT,
  });
  return {
    questions: result.questions,
    usedReviewId: null,
    generatedCount: 0,
  };
}

export function pickLocalQuestions(req: PickRequest) {
  return {
    selected: [] as BankQuestion[],
    usedReviewId: null as string | null,
    missing: req.count ?? DRAW_COUNT,
  };
}

export type { PersistedSession };
