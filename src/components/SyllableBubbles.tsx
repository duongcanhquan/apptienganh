"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { subscribeTtsSpeaking } from "@/lib/ttsSpeaking";

type Props = {
  parts: string[];
  stressIndex?: number | null;
  /** Boon: Kính Lúp Trọng Âm */
  magnifyStress?: boolean;
  /** HOLD IT highlight target syllable index */
  errorIndex?: number | null;
  /** Karaoke bounce while TTS plays (Chapter 2) */
  karaoke?: boolean;
};

export function SyllableBubbles({
  parts,
  stressIndex = 0,
  magnifyStress = false,
  errorIndex = null,
  karaoke = false,
}: Props) {
  const [active, setActive] = useState(0);
  const [ttsOn, setTtsOn] = useState(false);

  useEffect(() => subscribeTtsSpeaking(setTtsOn), []);

  const partsKey = parts.join("|");
  useEffect(() => {
    if (!karaoke || !ttsOn || parts.length === 0) return;
    const stepMs = Math.max(280, Math.min(700, 1400 / parts.length));
    const id = window.setInterval(() => {
      setActive((i) => (i + 1) % parts.length);
    }, stepMs);
    return () => window.clearInterval(id);
  }, [karaoke, ttsOn, parts.length, partsKey]);

  if (!parts.length) return null;

  const karaokeLive = karaoke && ttsOn;

  return (
    <div className="flex flex-wrap items-end justify-center gap-2 py-2">
      {parts.map((part, i) => {
        const stressed = i === (stressIndex ?? 0);
        const errored = errorIndex != null && i === errorIndex;
        const lit = karaokeLive && i === active;
        const scale = errored
          ? 1.28
          : lit
            ? 1.38
            : stressed && magnifyStress
              ? 1.42
              : stressed
                ? 1.18
                : 1;
        return (
          <motion.span
            key={`${part}-${i}`}
            initial={{ scale: 0.7, opacity: 0, y: 8 }}
            animate={{
              scale,
              opacity: 1,
              y: lit ? -10 : 0,
            }}
            transition={{
              type: "spring",
              stiffness: 420,
              damping: 16,
              delay: karaokeLive ? 0 : i * 0.06,
            }}
            className={`btn-3d inline-flex min-w-[2.25rem] items-center justify-center rounded-xl px-2.5 py-1.5 font-display text-sm font-bold md:text-[15px] ${
              errored
                ? "animate-sq-shake border-rose-900 bg-gradient-to-b from-rose-400 to-[#D32F2F] text-white shadow-lg"
                : lit
                  ? "border-amber-700 bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] text-amber-950 shadow-lg"
                  : stressed
                    ? "border-amber-800 bg-gradient-to-b from-[#FBBF24] to-[#F59E0B] text-white shadow-md"
                    : "border-slate-300 bg-white text-[#1E4FA3] shadow-sm ring-1 ring-slate-200/80"
            }`}
          >
            {part}
          </motion.span>
        );
      })}
    </div>
  );
}
