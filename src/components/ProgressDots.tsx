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
      className="relative flex items-center gap-1.5"
      aria-label={`Câu ${current}/${total}`}
    >
      {Array.from({ length: total }, (_, i) => {
        const index = i + 1;
        const done = index < current;
        const active = index === current;
        return (
          <div key={index} className="relative h-2.5 overflow-hidden rounded-full bg-white/30 md:h-3">
            {active ? (
              <motion.span
                layoutId="sq-pill-progress"
                className="absolute inset-y-0 left-0 rounded-full bg-[#FBBF24] shadow-[0_0_12px_rgba(251,191,36,0.75)]"
                style={{ width: "100%" }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
              />
            ) : (
              <span
                className={`absolute inset-y-0 left-0 rounded-full ${
                  done ? "w-full bg-emerald-400" : "w-0"
                }`}
              />
            )}
            <span
              className={`block ${
                done ? "w-8 md:w-10" : active ? "w-10 md:w-12" : "w-5 md:w-6"
              }`}
            />
          </div>
        );
      })}
    </div>
  );
}
