import { starsFromRatio } from "@/lib/scoring";

export type BoostInput = {
  baseScore: number;
  maxScore: number;
  attempt: 1 | 2 | 3;
  /** Consecutive correct count AFTER this answer (0 if failed). */
  comboStreak: number;
  wasInReview: boolean;
};

export type BoostResult = {
  score: number;
  baseScore: number;
  comboBonus: number;
  redemptionBonus: number;
  redeemed: boolean;
  stars: 0 | 1 | 2 | 3;
  comboCount: number;
};

/**
 * Combo: streak >= 3 → +5 each correct answer.
 * Redemption: first-try pass on a review item → ×1.5 base (extra 50%).
 */
export function applyScoreBoosts(input: BoostInput): BoostResult {
  const passed = input.baseScore > 0;
  if (!passed) {
    return {
      score: 0,
      baseScore: 0,
      comboBonus: 0,
      redemptionBonus: 0,
      redeemed: false,
      stars: 0,
      comboCount: 0,
    };
  }

  const redeemed = input.wasInReview && input.attempt === 1;
  const requestedRedemption = redeemed ? Math.round(input.baseScore * 0.5) : 0;
  const requestedCombo = input.comboStreak >= 3 ? 5 : 0;
  const room = Math.max(0, input.maxScore - input.baseScore);
  const redemptionBonus = Math.min(requestedRedemption, room);
  const comboBonus = Math.min(requestedCombo, room - redemptionBonus);
  const score = input.baseScore + redemptionBonus + comboBonus;

  return {
    score,
    baseScore: input.baseScore,
    comboBonus,
    redemptionBonus,
    redeemed,
    stars: starsFromRatio(score / Math.max(input.maxScore, 1)),
    comboCount: input.comboStreak,
  };
}
