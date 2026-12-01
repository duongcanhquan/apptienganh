"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import {
  BOON_CATALOG,
  type BoonId,
} from "@/lib/boons";

type Props = {
  open: boolean;
  offer: BoonId[];
  onSelect: (id: BoonId) => void;
};

export function BoonSelectionModal({ open, offer, onSelect }: Props) {
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [picked, setPicked] = useState<BoonId | null>(null);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0B1226]/75 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-3xl rounded-[2rem] border border-white/20 bg-gradient-to-b from-[#1E4FA3] to-[#0B1226] p-5 text-white shadow-2xl md:p-8"
      >
        <p className="font-display text-center text-xs font-bold uppercase tracking-[0.22em] text-amber-200">
          Roguelike Skill Boons
        </p>
        <h2 className="font-display mt-2 text-center text-2xl font-black md:text-3xl">
          Chọn 1 thẻ năng lực
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-center text-sm text-white/70">
          Lật thẻ để xem hiệu ứng, rồi chọn 1 lá trước khi sang chương tiếp theo.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {offer.map((id, index) => {
            const def = BOON_CATALOG[id];
            const isFlipped = flipped[id];
            const isPicked = picked === id;
            return (
              <button
                key={id}
                type="button"
                disabled={Boolean(picked)}
                onClick={() => {
                  if (!isFlipped) {
                    setFlipped((f) => ({ ...f, [id]: true }));
                    return;
                  }
                  setPicked(id);
                  window.setTimeout(() => onSelect(id), 380);
                }}
                className="group relative h-56 [perspective:1200px] disabled:cursor-default"
              >
                <motion.div
                  className="relative h-full w-full [transform-style:preserve-3d]"
                  initial={{ rotateY: 180 }}
                  animate={{
                    rotateY: isFlipped ? 0 : 180,
                    scale: isPicked ? 1.06 : 1,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 20,
                    delay: index * 0.05,
                  }}
                >
                  {/* Back */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-amber-200/40 bg-gradient-to-br from-amber-400/30 to-brand p-4 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                    <span className="text-4xl">🃏</span>
                    <span className="mt-3 font-display text-sm font-bold tracking-wide">
                      Lật thẻ
                    </span>
                  </div>
                  {/* Front */}
                  <div
                    className={`absolute inset-0 flex flex-col rounded-2xl border border-white/30 bg-gradient-to-b ${def.accent} p-4 text-left text-white shadow-xl [backface-visibility:hidden]`}
                  >
                    <span className="text-3xl">{def.icon}</span>
                    <p className="font-display mt-3 text-lg font-black leading-tight">
                      {def.title}
                    </p>
                    <p className="mt-2 flex-1 text-xs leading-relaxed text-white/90 md:text-sm">
                      {def.blurb}
                    </p>
                    <span className="mt-2 rounded-full bg-black/20 px-2 py-1 text-center text-[11px] font-bold uppercase tracking-wide">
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
              className="mt-4 text-center text-sm font-semibold text-amber-200"
            >
              Đã nhận thẻ — chuẩn bị chương tiếp theo…
            </motion.p>
          ) : null}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
