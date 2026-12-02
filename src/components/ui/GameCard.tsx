"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  glow?: "none" | "correct" | "wrong" | "near" | "uncertain" | "studio";
  shake?: boolean;
} & Omit<HTMLMotionProps<"div">, "children">;

export function GameCard({
  children,
  className = "",
  glow = "none",
  shake = false,
  ...motionProps
}: Props) {
  const glowClass =
    glow === "correct"
      ? "ring-4 ring-emerald-400/50 shadow-emerald-600/15"
      : glow === "near"
        ? "ring-4 ring-amber-300/55 shadow-amber-500/10"
        : glow === "uncertain"
          ? "ring-4 ring-sky-300/50 shadow-sky-500/10"
          : glow === "wrong"
            ? "ring-4 ring-rose-300/50"
            : glow === "studio"
              ? "ring-2 ring-[#1E4FA3]/25 shadow-blue-900/15"
              : "shadow-blue-900/10";

  return (
    <motion.div
      className={`rounded-2xl border border-sky-100/90 bg-white/95 p-3 shadow-xl backdrop-blur-md md:p-4 ${glowClass} ${
        shake ? "animate-sq-shake" : ""
      } ${className}`}
      {...motionProps}
    >
      {children}
    </motion.div>
  );
}
