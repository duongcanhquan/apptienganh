"use client";

import { motion } from "framer-motion";

export function ProgressDots({
  total = 4,
  current,
}: {
  total?: number;
  current: number;
}) {
  return (
    <div
      className="relative flex items-center gap-0"
      aria-label={`Câu ${current}/${total}`}
    >
      {Array.from({ length: total }, (_, i) => {
        const index = i + 1;
        const done = index < current;
        const active = index === current;
        return (
          <div key={index} className="flex items-center">
            {i > 0 ? (
              <div className="relative h-1 w-5 overflow-hidden rounded-full bg-white/25 md:w-8">
                <motion.div
                  className="absolute inset-y-0 left-0 bg-gold-bright"
                  initial={false}
                  animate={{ width: done || active ? "100%" : "0%" }}
                  transition={{ duration: 0.35 }}
                />
              </div>
            ) : null}
            <motion.span
              className={`relative z-10 block h-3.5 w-3.5 rounded-full md:h-4 md:w-4 ${
                done
                  ? "bg-correct"
                  : active
                    ? "bg-gold-bright shadow-[0_0_12px_rgba(251,191,36,0.8)]"
                    : "bg-white/40"
              }`}
              animate={active ? { scale: [1, 1.25, 1] } : { scale: 1 }}
              transition={
                active
                  ? { duration: 1.1, repeat: Infinity, ease: "easeInOut" }
                  : undefined
              }
            />
          </div>
        );
      })}
    </div>
  );
}
