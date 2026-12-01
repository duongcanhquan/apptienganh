"use client";

import { motion } from "framer-motion";
import { useState, type ReactNode } from "react";

type Props = {
  frontTitle: string;
  frontBody: ReactNode;
  backTitle: string;
  backBody: ReactNode;
  flipped?: boolean;
  onFlipChange?: (flipped: boolean) => void;
};

export function FlipTipCard({
  frontTitle,
  frontBody,
  backTitle,
  backBody,
  flipped: controlled,
  onFlipChange,
}: Props) {
  const [internal, setInternal] = useState(false);
  const flipped = controlled ?? internal;

  const toggle = () => {
    const next = !flipped;
    setInternal(next);
    onFlipChange?.(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="group relative w-full [perspective:1100px]"
      aria-label="Lật thẻ bí kíp"
    >
      <motion.div
        className="relative min-h-[7.5rem] w-full [transform-style:preserve-3d]"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="absolute inset-0 rounded-2xl border border-white/70 bg-white/95 p-4 text-left shadow-lg [backface-visibility:hidden]">
          <p className="font-display text-xs font-bold uppercase tracking-wider text-brand">
            {frontTitle}
          </p>
          <div className="mt-2 text-sm text-ink/80">{frontBody}</div>
          <p className="mt-3 text-[11px] text-ink/40">Chạm để lật →</p>
        </div>
        <div className="absolute inset-0 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-100 p-4 text-left shadow-lg [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <p className="font-display text-xs font-bold uppercase tracking-wider text-amber-800">
            {backTitle}
          </p>
          <div className="mt-2 text-sm text-amber-950/90">{backBody}</div>
        </div>
      </motion.div>
    </button>
  );
}
