"use client";

import { motion } from "framer-motion";

export function FeedbackStars({ count }: { count: 0 | 1 | 2 | 3 }) {
  return (
    <div className="flex items-center justify-center gap-2 text-5xl md:text-6xl">
      {[0, 1, 2].map((i) => {
        const on = i < count;
        return (
          <motion.span
            key={i}
            initial={{ scale: 0, rotate: -20, opacity: 0 }}
            animate={
              on
                ? { scale: [0, 1.35, 1], rotate: 0, opacity: 1 }
                : { scale: 1, opacity: 0.2 }
            }
            transition={{
              delay: on ? i * 0.18 : 0,
              type: "spring",
              stiffness: 420,
              damping: 14,
            }}
            className={on ? "text-gold-bright drop-shadow" : "text-black/15"}
          >
            ★
          </motion.span>
        );
      })}
    </div>
  );
}
