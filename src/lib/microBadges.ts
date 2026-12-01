export type MicroBadgeId = "lightning" | "comeback" | "unbeaten";

export type MicroBadge = {
  id: MicroBadgeId;
  titleVi: string;
  detailVi: string;
  emoji: string;
};

export const MICRO_BADGE_META: Record<MicroBadgeId, Omit<MicroBadge, "id">> = {
  lightning: {
    titleVi: "Phản xạ Tia chớp",
    detailVi: "Hoàn thành câu trong dưới 3 giây",
    emoji: "⚡",
  },
  comeback: {
    titleVi: "Lội ngược dòng",
    detailVi: "Sai lần 1 nhưng đúng lần 2 ≥ 90%",
    emoji: "🌊",
  },
  unbeaten: {
    titleVi: "Chuỗi Bất Bại",
    detailVi: "Combo ×5 liên tiếp",
    emoji: "👑",
  },
};

export function buildMicroBadge(id: MicroBadgeId): MicroBadge {
  return { id, ...MICRO_BADGE_META[id] };
}

export function detectMicroBadges(params: {
  answerDurationMs?: number | null;
  attempt: 1 | 2;
  score: number;
  maxScore: number;
  comboAfter: number;
  prevAttemptFailed?: boolean;
}): MicroBadgeId[] {
  const out: MicroBadgeId[] = [];
  if (
    params.answerDurationMs != null &&
    params.answerDurationMs > 0 &&
    params.answerDurationMs < 3000 &&
    params.score > 0
  ) {
    out.push("lightning");
  }
  if (
    params.attempt === 2 &&
    params.prevAttemptFailed &&
    params.maxScore > 0 &&
    params.score / params.maxScore >= 0.9
  ) {
    out.push("comeback");
  }
  if (params.comboAfter >= 5) {
    out.push("unbeaten");
  }
  return out;
}
