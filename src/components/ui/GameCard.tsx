"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  glow?: "none" | "correct" | "wrong" | "studio";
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
      ? "ring-4 ring-correct/50 shadow-correct/20"
      : glow === "wrong"
        ? "ring-4 ring-accent/40"
        : glow === "studio"
          ? "ring-2 ring-white/30 shadow-indigo-950/40"
          : "shadow-blue-900/10";

  return (
    <motion.div
      className={`rounded-3xl border border-white/70 bg-white/95 p-5 shadow-xl backdrop-blur-md md:p-8 ${glowClass} ${
        shake ? "animate-sq-shake" : ""
      } ${className}`}
      {...motionProps}
    >
      {children}
    </motion.div>
  );
}
