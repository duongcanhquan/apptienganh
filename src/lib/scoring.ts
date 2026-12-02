import type { Grade, RoundNumber, RoundResult } from "@/types/game";
import { ACT_META } from "@/types/game";

export const ROUND_MAX: Record<RoundNumber, number> = {
  1: ACT_META[1].max,
  2: ACT_META[2].max,
  3: ACT_META[3].max,
  4: ACT_META[4].max,
};

export const ROUND_LEVEL: Record<RoundNumber, string> = {
  1: ACT_META[1].name,
  2: ACT_META[2].name,
  3: ACT_META[3].name,
  4: ACT_META[4].name,
};

export const ROUND_INTRO: Record<RoundNumber, string> = {
  1: "Chương 1 — Cổng Khởi Động: nghe IPA và đọc lại từ / câu dài!",
  2: "Chương 2 — Tháp Nhịp Điệu: nhấn đúng trọng âm các âm tiết!",
  3: "Chương 3 — Phòng Giải Mã: điền từ ngữ cảnh rồi đọc cả câu!",
  4: "Chương 4 — Đấu Trường Studio: nhập vai và giao tiếp tự nhiên!",
};

export function calcGrade(score: number, maxScore: number): Grade {
  if (maxScore <= 0) return "C";
  const pct = (score / maxScore) * 100;
  if (pct >= 95) return "S";
  if (pct >= 85) return "A+";
  if (pct >= 70) return "A";
  if (pct >= 50) return "B";
  return "C";
}

export function starsFromRatio(ratio: number): 0 | 1 | 2 | 3 {
  if (ratio >= 0.85) return 3;
  if (ratio >= 0.5) return 2;
  if (ratio > 0) return 1;
  return 0;
}

export function totalFromRounds(rounds: RoundResult[]): {
  score: number;
  maxScore: number;
  grade: Grade;
} {
  const score = rounds.reduce((sum, r) => sum + r.score, 0);
  const playedMax = rounds.reduce((sum, r) => sum + r.maxScore, 0);
  const fullTest = (Object.values(ROUND_MAX) as number[]).reduce((a, b) => a + b, 0);
  // Stopping after chapter 1 must not print 40/40 and hạng S.
  // The slip is always out of the full test, unless a boon raised the ceiling.
  const maxScore = Math.max(fullTest, playedMax);
  return { score, maxScore, grade: calcGrade(score, maxScore) };
}
