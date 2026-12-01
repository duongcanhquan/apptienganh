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

  useEffect(() => {
    if (!karaoke || !ttsOn || parts.length === 0) return;
    const stepMs = Math.max(280, Math.min(700, 1400 / parts.length));
    setActive(0);
    const id = window.setInterval(() => {
      setActive((i) => (i + 1) % parts.length);
    }, stepMs);
    return () => window.clearInterval(id);
  }, [karaoke, ttsOn, parts.length, parts.join("|")]);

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
            className={`inline-flex min-w-[2.6rem] items-center justify-center rounded-full px-3 py-2 font-display text-sm font-bold shadow-md md:text-base ${
              errored
                ? "animate-sq-shake bg-gradient-to-b from-rose-500 to-accent text-white ring-4 ring-rose-200"
                : lit
                  ? "bg-gradient-to-b from-amber-200 to-amber-500 text-amber-950 ring-4 ring-amber-200/80"
                  : stressed
                    ? "bg-gradient-to-b from-amber-300 to-orange-500 text-white ring-2 ring-amber-200"
                    : "bg-white/90 text-brand ring-1 ring-brand/15"
            }`}
          >
            {part}
          </motion.span>
        );
      })}
    </div>
  );
}
