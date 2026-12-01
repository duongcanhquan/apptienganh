"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { TopBarBrandMark } from "@/components/BrandLogos";
import { ProgressDots } from "./ProgressDots";
import { ACT_META, type RoundNumber } from "@/types/game";

type Props = {
  round: RoundNumber;
  questionIndex: number;
  totalQuestions?: number;
  score: number;
  shields: number;
  combo: number;
  fever?: boolean;
  onExit: () => void;
};

export function TopBar({
  round,
  questionIndex,
  totalQuestions = 4,
  score,
  shields,
  combo,
  fever = false,
  onExit,
}: Props) {
  const q = questionIndex + 1;
  const prev = useRef(score);
  const [delta, setDelta] = useState<number | null>(null);
  const meta = ACT_META[round];

  useEffect(() => {
    if (score > prev.current) {
      setDelta(score - prev.current);
      const t = window.setTimeout(() => setDelta(null), 1000);
      prev.current = score;
      return () => window.clearTimeout(t);
    }
    prev.current = score;
  }, [score]);

  return (
    <header
      className={`relative z-20 flex shrink-0 items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-white shadow-xl md:px-5 md:py-3 ${
        fever
          ? "border-amber-300/80 bg-gradient-to-r from-amber-500 via-brand to-accent shadow-amber-500/40 animate-pulse"
          : "border-white/20 bg-gradient-to-r from-brand to-brand-bright shadow-blue-900/25"
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <TopBarBrandMark />
          <button
            type="button"
            onClick={onExit}
            className="btn-3d flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-brand-dark bg-white text-sm font-bold text-brand shadow md:h-10 md:w-10"
            aria-label="Thoát phiên"
            title="Thoát"
          >
            ✕
          </button>
          <div className="min-w-0">
            <p className="font-display truncate text-[11px] font-bold uppercase tracking-[0.12em] text-white/90 md:text-sm">
              Chương {round}: {meta.name}
            </p>
            <div className="mt-1.5">
              <ProgressDots current={q} total={totalQuestions} />
            </div>
          </div>
        </div>
      </div>

      <div className="relative flex items-center gap-1.5 md:gap-3">
        <div
          className="flex items-center gap-0.5 rounded-xl bg-white/15 px-2 py-1 backdrop-blur"
          title="Khiên Tự Tin"
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`text-sm md:text-base ${i < shields ? "opacity-100" : "opacity-25 grayscale"}`}
            >
              🛡️
            </span>
          ))}
        </div>

        {combo >= 2 ? (
          <motion.div
            key={combo}
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`rounded-xl px-2 py-1 text-center font-display text-xs font-black md:text-sm ${
              fever
                ? "bg-amber-300 text-amber-950"
                : "bg-white/20 text-white"
            }`}
          >
            x{combo}
            <span className="block text-[9px] font-bold uppercase tracking-wide opacity-80">
              Combo
            </span>
          </motion.div>
        ) : null}

        <div className="rounded-xl bg-white/15 px-2.5 py-1 text-right backdrop-blur md:px-3">
          <p className="text-[9px] uppercase tracking-wide text-white/70">Điểm</p>
          <p className="font-display text-lg font-black leading-none md:text-xl">
            {score}
          </p>
        </div>

        <AnimatePresence>
          {delta != null ? (
            <motion.span
              key={delta + "-" + score}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: -18 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute -left-1 top-0 font-display text-lg font-black text-gold-bright drop-shadow"
            >
              +{delta}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
