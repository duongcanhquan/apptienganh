export type BoonId =
  | "stress-lens"
  | "steel-shield"
  | "ambition-x2"
  | "keyword-hint";

export type BoonDef = {
  id: BoonId;
  title: string;
  blurb: string;
  icon: string;
  accent: string;
};

export const BOON_CATALOG: Record<BoonId, BoonDef> = {
  "stress-lens": {
    id: "stress-lens",
    title: "Kính Lúp Trọng Âm",
    blurb:
      "Tự động phóng to & tô vàng âm tiết nhấn trọng âm ở chương kế tiếp.",
    icon: "🔎",
    accent: "from-amber-300 to-orange-500",
  },
  "steel-shield": {
    id: "steel-shield",
    title: "Lá Chắn Thép",
    blurb: "Hồi +1 Khiên Tự Tin (tối đa 3) và miễn nhiễm 1 lần trừ điểm.",
    icon: "🛡️",
    accent: "from-slate-300 to-sky-500",
  },
  "ambition-x2": {
    id: "ambition-x2",
    title: "Nhân Đôi Tham Vọng",
    blurb: "Câu hỏi kế tiếp nếu đạt ngay lượt 1 → điểm ×2.",
    icon: "⚡",
    accent: "from-rose-400 to-fuchsia-600",
  },
  "keyword-hint": {
    id: "keyword-hint",
    title: "Gợi Ý Từ Khóa",
    blurb: "Tự mở sẵn 1 từ khóa gợi ý miễn phí mỗi câu Chương 3 & 4.",
    icon: "💡",
    accent: "from-emerald-300 to-teal-600",
  },
};

export type ActiveBoons = {
  stressLens: boolean;
  steelImmunity: number;
  ambitionArmed: boolean;
  keywordHint: boolean;
  history: BoonId[];
};

export function emptyBoons(): ActiveBoons {
  return {
    stressLens: false,
    steelImmunity: 0,
    ambitionArmed: false,
    keywordHint: false,
    history: [],
  };
}

/** Draw 3 unique random boons for the post-chapter offer. */
export function drawBoonOffer(seed = Date.now()): BoonId[] {
  const all = Object.keys(BOON_CATALOG) as BoonId[];
  const copy = [...all];
  let s = seed % 2147483647;
  const rand = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 3);
}

export function applyBoon(
  current: ActiveBoons,
  id: BoonId,
  shields: number,
): { boons: ActiveBoons; shields: number } {
  const boons: ActiveBoons = {
    ...current,
    history: [...current.history, id],
  };
  let nextShields = shields;

  switch (id) {
    case "stress-lens":
      boons.stressLens = true;
      break;
    case "steel-shield":
      nextShields = Math.min(3, shields + 1);
      boons.steelImmunity = Math.max(1, current.steelImmunity + 1);
      break;
    case "ambition-x2":
      boons.ambitionArmed = true;
      break;
    case "keyword-hint":
      boons.keywordHint = true;
      break;
  }

  return { boons, shields: nextShields };
}
