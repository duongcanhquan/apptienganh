"use client";

import { motion } from "framer-motion";
import type { TopicFilter } from "@/types/game";

export type PartnerKind = "hr" | "vip" | "pm" | "lecturer";

const PARTNERS: Record<
  PartnerKind,
  { title: string; emoji: string; moodHappy: string; moodMad: string }
> = {
  hr: {
    title: "Nhà tuyển dụng HR",
    emoji: "👔",
    moodHappy: "Ấn tượng với cách bạn nói!",
    moodMad: "Cần lịch sự và rõ ràng hơn…",
  },
  vip: {
    title: "Khách VIP Khách sạn",
    emoji: "🏨",
    moodHappy: "Dịch vụ đáng tin cậy!",
    moodMad: "Tôi đang mất kiên nhẫn…",
  },
  pm: {
    title: "Quản lý dự án IT",
    emoji: "💻",
    moodHappy: "Communication rõ — ship được!",
    moodMad: "Thiếu từ khóa kỹ thuật / deadline…",
  },
  lecturer: {
    title: "Giảng viên",
    emoji: "📚",
    moodHappy: "Lập luận mạch lạc!",
    moodMad: "Hãy dùng từ học thuật hơn.",
  },
};

export function partnerForTopic(topic: TopicFilter): PartnerKind {
  if (
    topic === "interview" ||
    topic === "office" ||
    topic === "business" ||
    topic === "logistics"
  ) {
    return "hr";
  }
  if (topic === "hospitality" || topic === "tourism") return "vip";
  if (topic === "tech" || topic === "engineering") return "pm";
  return "lecturer";
}

/** Politeness + upgrade vocab boost detection */
export function trustDeltaFromTranscript(
  transcript: string,
  upgradeVocab: string[] | null | undefined,
  keywords: string[] | null | undefined,
): number {
  const t = transcript.toLowerCase();
  let delta = 0;
  const polite = ["please", "would", "appreciate", "sincerely", "kindly", "thank"];
  for (const p of polite) {
    if (t.includes(p)) delta += 8;
  }
  for (const u of upgradeVocab ?? []) {
    const token = u.split("(")[0]?.trim().toLowerCase() ?? "";
    if (token && t.includes(token)) delta += 12;
  }
  for (const k of keywords ?? []) {
    if (k && t.includes(k.toLowerCase())) delta += 4;
  }
  if (t.split(/\s+/).filter(Boolean).length < 4) delta -= 10;
  return Math.max(-25, Math.min(28, delta));
}

type Props = {
  trust: number;
  topic: TopicFilter;
  className?: string;
};

export function PartnerTrustMeter({ trust, topic, className = "" }: Props) {
  const kind = partnerForTopic(topic);
  const p = PARTNERS[kind];
  const happy = trust >= 60;
  const pct = Math.max(0, Math.min(100, trust));

  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border border-white/20 bg-white/90 px-3 py-2.5 shadow-md ${className}`}
    >
      <motion.div
        key={happy ? "happy" : "mad"}
        animate={{ scale: [1, 1.08, 1], rotate: happy ? [0, -4, 4, 0] : [0, 3, -3, 0] }}
        transition={{ type: "tween", duration: 0.45 }}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-2xl"
        aria-hidden
      >
        {p.emoji}
      </motion.div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate font-display text-xs font-bold text-brand md:text-sm">
            {p.title}
          </p>
          <span className="font-display text-sm font-black text-ink">
            {pct}%
          </span>
        </div>
        <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-ink/10">
          <motion.div
            className={`h-full rounded-full ${
              pct >= 70
                ? "bg-gradient-to-r from-emerald-400 to-correct"
                : pct >= 40
                  ? "bg-gradient-to-r from-amber-400 to-orange-500"
                  : "bg-gradient-to-r from-rose-500 to-accent"
            }`}
            animate={{ width: `${pct}%` }}
            transition={{ type: "spring", stiffness: 180, damping: 22 }}
          />
        </div>
        <p className="mt-1 truncate text-[11px] text-ink/55">
          Uy tín đối tác · {happy ? p.moodHappy : p.moodMad}
        </p>
      </div>
    </div>
  );
}
