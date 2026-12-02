"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { VietMyLogo } from "@/components/BrandLogos";
import { BOON_CATALOG, type BoonId } from "@/lib/boons";

type Props = {
  open: boolean;
  offer: BoonId[];
  onSelect: (id: BoonId) => void;
};

export function BoonSelectionModal({ open, offer, onSelect }: Props) {
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [picked, setPicked] = useState<BoonId | null>(null);
  const [hover, setHover] = useState<BoonId | null>(null);

  useEffect(() => {
    if (!open) return;
    setFlipped({});
    setPicked(null);
    setHover(null);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0F172A]/75 p-3 backdrop-blur-sm md:p-4">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-3xl rounded-2xl border border-white/20 bg-gradient-to-b from-[#1E4FA3] via-[#123A7A] to-[#0B1220] p-3 text-white shadow-2xl md:p-5"
      >
        <div className="mb-2 flex justify-center">
          <VietMyLogo size="sm" className="!h-12" />
        </div>
        <p className="font-display text-center text-[10px] font-bold uppercase tracking-[0.22em] text-amber-200">
          Roguelike Skill Boons
        </p>
        <h2 className="font-display mt-0.5 text-center text-lg font-black md:text-xl">
          Chọn 1 thẻ năng lực
        </h2>
        <p className="mx-auto mt-0.5 max-w-lg text-center text-[11px] text-white/70 md:text-xs">
          Lật thẻ xem hiệu ứng, rồi chọn 1 lá trước chương tiếp theo.
        </p>

        <div className="mt-3 grid gap-2 sm:grid-cols-3 md:gap-2.5">
          {offer.map((id, index) => {
            const def = BOON_CATALOG[id];
            const isFlipped = flipped[id];
            const isPicked = picked === id;
            const lit = hover === id || isPicked;
            return (
              <button
                key={id}
                type="button"
                disabled={Boolean(picked)}
                onMouseEnter={() => setHover(id)}
                onMouseLeave={() => setHover(null)}
                onClick={() => {
                  if (!isFlipped) {
                    setFlipped((f) => ({ ...f, [id]: true }));
                    return;
                  }
                  setPicked(id);
                  window.setTimeout(() => onSelect(id), 380);
                }}
                className="group relative h-36 [perspective:1200px] disabled:cursor-default md:h-44"
              >
                <motion.div
                  className={`relative h-full w-full rounded-2xl [transform-style:preserve-3d] ${
                    lit ? "ring-2 ring-[#FBBF24] ring-offset-2 ring-offset-[#163D80]" : ""
                  }`}
                  initial={{ rotateY: 180 }}
                  animate={{
                    rotateY: isFlipped ? 0 : 180,
                    scale: isPicked ? 1.05 : lit ? 1.02 : 1,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 20,
                    delay: index * 0.05,
                  }}
                >
                  <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-amber-200/50 bg-gradient-to-br from-amber-300/25 to-[#1E4FA3] p-4 shadow-[0_0_24px_rgba(251,191,36,0.2)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
                    <span className="text-4xl">🃏</span>
                    <span className="mt-2 font-display text-sm font-bold tracking-wide">
                      Lật thẻ
                    </span>
                  </div>
                  <div
                    className={`absolute inset-0 flex flex-col rounded-2xl border border-white/35 bg-gradient-to-b ${def.accent} p-3.5 text-left text-white shadow-xl [backface-visibility:hidden]`}
                  >
                    <span className="text-2xl md:text-3xl">{def.icon}</span>
                    <p className="font-display mt-2 text-base font-black leading-tight md:text-lg">
                      {def.title}
                    </p>
                    <p className="mt-1.5 flex-1 text-[11px] leading-relaxed text-white/90 md:text-xs">
                      {def.blurb}
                    </p>
                    <span className="mt-2 rounded-full bg-black/25 px-2 py-1 text-center text-[10px] font-bold uppercase tracking-wide">
                      {isFlipped ? "Chạm để chọn" : "…"}
                    </span>
                  </div>
                </motion.div>
              </button>
            );
          })}
        </div>

        <AnimatePresence>
          {picked ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-3 text-center text-sm font-semibold text-amber-200"
            >
              Đã nhận thẻ — chuẩn bị chương tiếp theo…
            </motion.p>
          ) : null}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
