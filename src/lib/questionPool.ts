/** Legacy pool helpers — V3.1 uses sessionEngine + full bank JSON. */
import { allBankQuestions, pickQuestions } from "@/lib/sessionEngine";
import type { BankQuestion, RoundNumber } from "@/types/game";

export function getAllQuestions(): BankQuestion[] {
  return allBankQuestions();
}

export function getQuestionsForRound(round: RoundNumber): BankQuestion[] {
  return allBankQuestions().filter((q) => q.round === round);
}

export function drawQuestions(
  round: RoundNumber,
  count = 4,
  excludeIds: string[] = [],
): BankQuestion[] {
  return pickQuestions({
    act: round,
    topic: "all",
    level: "adaptive",
    mode: "standard",
    usedIds: excludeIds,
    adaptiveLevel: "medium",
    count,
  }).questions;
}
