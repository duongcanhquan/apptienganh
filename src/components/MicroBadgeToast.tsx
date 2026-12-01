"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import {
  MICRO_BADGE_META,
  type MicroBadgeId,
} from "@/lib/microBadges";

type Props = {
  badgeId: MicroBadgeId | null;
  onDone: () => void;
};

export function MicroBadgeToast({ badgeId, onDone }: Props) {
  useEffect(() => {
    if (!badgeId) return;
    const t = window.setTimeout(onDone, 3200);
    return () => window.clearTimeout(t);
  }, [badgeId, onDone]);

  const meta = badgeId ? MICRO_BADGE_META[badgeId] : null;

  return (
    <AnimatePresence>
      {badgeId && meta ? (
        <motion.div
          key={badgeId + String(Date.now())}
          initial={{ opacity: 0, y: -16, x: 12, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 380, damping: 24 }}
          className="pointer-events-none fixed right-3 top-3 z-[80] max-w-[min(92vw,20rem)] rounded-2xl border border-white/80 bg-white/95 px-3.5 py-2.5 shadow-xl shadow-blue-900/15 backdrop-blur-sm md:right-6 md:top-5"
          role="status"
        >
          <p className="font-display text-[11px] font-bold uppercase tracking-wider text-brand">
            Huy hiệu
          </p>
          <p className="mt-0.5 text-sm font-black text-ink">
            <span className="mr-1" aria-hidden>
              {meta.emoji}
            </span>
            {meta.titleVi}
          </p>
          <p className="text-[11px] text-ink/55">{meta.detailVi}</p>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
