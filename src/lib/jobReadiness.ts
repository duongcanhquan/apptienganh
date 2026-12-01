import type { SkillScores } from "@/types/game";

export type CefrBand = "A1" | "A2" | "B1" | "B2" | "B2+";

export type JobAxes = {
  intelligibility: number;
  prosody: number;
  context: number;
  professionalTone: number;
};

export type JobReadinessProfile = {
  axes: JobAxes;
  cefr: CefrBand;
  jobReadyLabel: string;
  verificationId: string;
};

function clamp100(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function generateVerificationId(seed?: string): string {
  const raw =
    seed ||
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const hash = Array.from(raw).reduce(
    (acc, ch) => ((acc << 5) - acc + ch.charCodeAt(0)) | 0,
    0,
  );
  const code = Math.abs(hash).toString(36).toUpperCase().padStart(4, "X").slice(0, 4);
  return `SQ-VMH-${code}`;
}

export function cefrFromAverage(avg: number): CefrBand {
  if (avg >= 88) return "B2+";
  if (avg >= 75) return "B2";
  if (avg >= 60) return "B1";
  if (avg >= 40) return "A2";
  return "A1";
}

export function jobReadyLabel(cefr: CefrBand): string {
  switch (cefr) {
    case "B2+":
      return "Sẵn sàng giao tiếp chuyên nghiệp (Job-ready+)";
    case "B2":
      return "Đạt ngưỡng làm việc cơ bản với khách/đối tác";
    case "B1":
      return "Giao tiếp được tình huống quen thuộc — cần luyện phản xạ";
    case "A2":
      return "Nền tảng ổn — ưu tiên phát âm & câu hoàn chỉnh";
    default:
      return "Mới khởi động — tập trung IPA & từ vựng lõi";
  }
}

/** Map act skill scores → job axes (0–100). */
export function buildJobReadiness(
  skills: SkillScores,
  extras?: {
    avgIntonation?: number;
    verificationId?: string;
  },
): JobReadinessProfile {
  const intelligibility = clamp100((skills.ipa / 40) * 100);
  const prosody = clamp100(
    extras?.avgIntonation != null
      ? extras.avgIntonation * 0.55 + (skills.stress / 80) * 45
      : (skills.stress / 80) * 100,
  );
  const context = clamp100((skills.context / 120) * 100);
  const professionalTone = clamp100((skills.communication / 160) * 100);

  const axes: JobAxes = {
    intelligibility,
    prosody,
    context,
    professionalTone,
  };
  const avg =
    (intelligibility + prosody + context + professionalTone) / 4;
  const cefr = cefrFromAverage(avg);

  return {
    axes,
    cefr,
    jobReadyLabel: jobReadyLabel(cefr),
    verificationId: extras?.verificationId || generateVerificationId(),
  };
}
