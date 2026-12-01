"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useEffect } from "react";
import { BRAND_ASSETS } from "@/components/BrandLogos";
import { playWhoosh } from "@/lib/sfx";
import { ACT_META, type RoundNumber } from "@/types/game";

const MISSION: Record<RoundNumber, string> = {
  1: "MISSION: IPA & Độ rõ âm",
  2: "MISSION: Trọng âm & Nhịp điệu",
  3: "MISSION: Ngữ cảnh & Điền từ",
  4: "MISSION: Studio · Phản xạ giao tiếp",
};

type Props = {
  act: RoundNumber | null;
  onDone?: () => void;
  durationMs?: number;
};

/**
 * Persona/Duolingo-inspired slash banners between acts (~1.5s).
 */
export function ActTransitionBanner({
  act,
  onDone,
  durationMs = 1500,
}: Props) {
  useEffect(() => {
    if (act == null) return;
    playWhoosh();
    const t = window.setTimeout(() => onDone?.(), durationMs);
    return () => window.clearTimeout(t);
  }, [act, durationMs, onDone]);

  return (
    <AnimatePresence>
      {act != null ? (
        <motion.div
          key={act}
          className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="absolute inset-0 bg-[#0B1226]/55 backdrop-blur-[1px]" />

          {/* Brand slash ribbons */}
          <motion.div
            className="absolute h-[28%] w-[160%] -rotate-12 bg-[#1E4FA3] shadow-2xl"
            initial={{ x: "-120%" }}
            animate={{ x: "120%" }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.div
            className="absolute h-[22%] w-[160%] rotate-[8deg] bg-[#D32F2F] shadow-2xl"
            initial={{ x: "120%" }}
            animate={{ x: "-120%" }}
            transition={{ duration: 0.9, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          />

          <motion.div
            className="relative z-10 mx-4 max-w-lg rounded-2xl border border-white/25 bg-black/40 px-6 py-5 text-center text-white shadow-2xl backdrop-blur-md"
            initial={{ scale: 0.85, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 1.05, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 22, delay: 0.12 }}
          >
            <div className="mx-auto mb-3 flex h-12 w-28 items-center justify-center overflow-hidden rounded-lg bg-black/50">
              <Image
                src={BRAND_ASSETS.vietmyWhite}
                alt=""
                width={112}
                height={48}
                className="h-11 w-auto object-contain"
                aria-hidden
              />
            </div>
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.28em] text-amber-300">
              Act {act} / 4
            </p>
            <h2 className="font-display mt-2 text-3xl font-black md:text-4xl">
              {ACT_META[act].name}
            </h2>
            <p className="mt-2 text-sm font-semibold text-white/80 md:text-base">
              {MISSION[act]}
            </p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
