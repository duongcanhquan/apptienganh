"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Mic2,
  Radio,
  TowerControl,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect } from "react";
import { VietMyLogo } from "@/components/BrandLogos";
import { LyonMascot } from "@/components/LyonMascot";
import { playWhoosh } from "@/lib/sfx";
import { ACT_META, type RoundNumber } from "@/types/game";

const MISSION: Record<RoundNumber, string> = {
  1: "Phát âm từ lõi · IPA & độ rõ âm",
  2: "Trọng âm · nhịp điệu Karaoke",
  3: "Giải mã ngữ cảnh · điền từ",
  4: "Studio · phản xạ giao tiếp thực chiến",
};

const ICONS: Record<RoundNumber, LucideIcon> = {
  1: Mic2,
  2: TowerControl,
  3: BookOpen,
  4: Radio,
};

type Props = {
  act: RoundNumber | null;
  onDone?: () => void;
  durationMs?: number;
};

export function ActTransitionBanner({
  act,
  onDone,
  durationMs = 1600,
}: Props) {
  useEffect(() => {
    if (act == null) return;
    playWhoosh();
    const t = window.setTimeout(() => onDone?.(), durationMs);
    return () => window.clearTimeout(t);
  }, [act, durationMs, onDone]);

  const Icon = act != null ? ICONS[act] : Mic2;

  return (
    <AnimatePresence>
      {act != null ? (
        <motion.div
          key={act}
          className="fixed inset-0 z-[90] flex items-center justify-center overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="absolute inset-0 bg-[#0F172A]/60 backdrop-blur-[2px]" />

          <motion.div
            className="absolute h-[30%] w-[170%] -rotate-12 bg-[#1E4FA3] shadow-2xl"
            initial={{ x: "-130%" }}
            animate={{ x: "0%" }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.div
            className="absolute h-[24%] w-[170%] rotate-[10deg] bg-[#D32F2F] shadow-2xl"
            initial={{ x: "130%" }}
            animate={{ x: "0%" }}
            transition={{ duration: 0.6, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
          />

          <button
            type="button"
            onClick={() => onDone?.()}
            className="absolute right-4 top-4 z-20 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-[#475569] shadow hover:bg-white"
          >
            Bỏ qua
          </button>

          <motion.div
            className="relative z-10 mx-4 flex max-w-lg flex-col items-center rounded-[28px] border border-white/30 bg-white/95 px-6 py-5 text-center shadow-2xl backdrop-blur-md"
            initial={{ scale: 0.88, y: 28, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 1.04, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 22, delay: 0.1 }}
          >
            <VietMyLogo size="sm" className="mb-2 !h-14" />
            <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1E4FA3] to-[#2563EB] text-white shadow-lg">
              <Icon className="h-7 w-7" />
            </div>
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-[#1E4FA3]">
              Chương {act} / 4
            </p>
            <h2 className="font-display mt-1 text-2xl font-black text-[#0F172A] md:text-3xl">
              {ACT_META[act].name}
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-[#475569]">
              {MISSION[act]}
            </p>
            <div className="mt-3 scale-90">
              <LyonMascot state="celebrate" message="Bờm dựng hết cỡ — chương mới, nói cho Lyon nghe!" size="sm" />
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
