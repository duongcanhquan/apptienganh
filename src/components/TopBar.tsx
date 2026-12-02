"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Flame,
  Heart,
  HelpCircle,
  Home,
  Mic2,
  Radio,
  TowerControl,
  Trophy,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
  onHelp?: () => void;
};

const CHAPTER: Record<
  RoundNumber,
  { Icon: LucideIcon; badge: string }
> = {
  1: { Icon: Mic2, badge: "bg-sky-500/25 text-sky-50 ring-sky-300/50" },
  2: {
    Icon: TowerControl,
    badge: "bg-teal-500/25 text-teal-50 ring-teal-300/50",
  },
  3: { Icon: BookOpen, badge: "bg-orange-500/25 text-orange-50 ring-orange-300/50" },
  4: { Icon: Radio, badge: "bg-amber-400/30 text-amber-50 ring-amber-200/60" },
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
  onHelp,
}: Props) {
  const q = questionIndex + 1;
  const prev = useRef(score);
  const prevShields = useRef(shields);
  const [delta, setDelta] = useState<number | null>(null);
  const [broken, setBroken] = useState<number | null>(null);
  const meta = ACT_META[round];
  const { Icon, badge } = CHAPTER[round];

  useEffect(() => {
    if (score > prev.current) {
      setDelta(score - prev.current);
      const t = window.setTimeout(() => setDelta(null), 1000);
      prev.current = score;
      return () => window.clearTimeout(t);
    }
    prev.current = score;
  }, [score]);

  useEffect(() => {
    if (shields < prevShields.current) {
      setBroken(prevShields.current - 1);
      const t = window.setTimeout(() => setBroken(null), 500);
      prevShields.current = shields;
      return () => window.clearTimeout(t);
    }
    prevShields.current = shields;
  }, [shields]);

  return (
    <header
      className={`relative z-20 flex h-12 shrink-0 items-center justify-between gap-1.5 rounded-xl border px-1.5 text-white shadow-lg md:h-14 md:gap-2 md:px-2.5 ${
        fever
          ? "border-amber-300/80 bg-gradient-to-r from-amber-500 via-[#1E4FA3] to-[#D32F2F] shadow-amber-500/40"
          : "border-white/30 bg-gradient-to-r from-[#123A7A] via-[#1E4FA3] to-[#2B6CB0] shadow-blue-900/30"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1 md:gap-1.5">
        <button
          type="button"
          onClick={onExit}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-[#1E4FA3] shadow-sm transition hover:bg-red-50 hover:text-[#D32F2F] md:h-9 md:w-9"
          aria-label="Về trang chủ"
          title="Thoát"
        >
          <Home className="h-3.5 w-3.5" strokeWidth={2.4} />
        </button>
        <span
          className={`sq-ui inline-flex max-w-[46vw] items-center gap-1 truncate rounded-full px-2.5 py-1 text-xs font-extrabold ring-1 md:max-w-none md:px-3 md:text-sm ${badge}`}
        >
          <Icon className="h-3 w-3 shrink-0" />
          <span className="truncate">
            Ch.{round}: {meta.name}
          </span>
        </span>
      </div>

      <div className="hidden shrink-0 sm:block">
        <ProgressDots current={q} total={totalQuestions} />
      </div>

      <div className="relative flex flex-1 items-center justify-end gap-1 md:gap-1.5">
        <div className="sm:hidden">
          <ProgressDots current={q} total={totalQuestions} />
        </div>

        <div className="flex items-center gap-0.5 rounded-lg bg-white/15 px-1.5 py-0.5 backdrop-blur">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              animate={
                broken === i
                  ? { scale: [1, 1.35, 0.6], rotate: [0, -18, 12], opacity: [1, 1, 0.35] }
                  : { scale: 1, opacity: 1 }
              }
              transition={{ duration: 0.45 }}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  i < shields
                    ? "fill-[#FB7185] text-[#E11D48]"
                    : "fill-white/10 text-white/25"
                }`}
              />
            </motion.span>
          ))}
        </div>

        {combo >= 2 ? (
          <motion.div
            key={combo}
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`sq-ui flex items-center gap-0.5 rounded-lg px-2 py-1 text-sm font-extrabold ${
              fever || combo >= 3
                ? "bg-amber-300 text-amber-950"
                : "bg-white/20 text-white"
            }`}
          >
            <Flame className="h-3 w-3 text-orange-600" />
            x{combo}
          </motion.div>
        ) : null}

        <div className="rounded-lg bg-white/15 px-2 py-0.5 text-right backdrop-blur">
          <p className="sq-ui inline-flex items-center justify-end gap-1 text-[11px] font-bold uppercase tracking-wide text-white/90">
            <Trophy className="h-3 w-3 text-[#FBBF24]" aria-hidden />
            Điểm
          </p>
          <p className="font-display text-base font-black leading-none md:text-lg">
            {score}
          </p>
        </div>

        {onHelp ? (
          <button
            type="button"
            onClick={onHelp}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30"
            aria-label="Hướng dẫn nhanh"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        ) : null}

        <AnimatePresence>
          {delta != null ? (
            <motion.span
              key={delta + "-" + score}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: -14 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute right-8 top-0 font-display text-sm font-black text-[#FBBF24] drop-shadow"
            >
              +{delta}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
