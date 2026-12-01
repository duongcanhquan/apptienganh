"use client";

import { LyonMascot, type LyonState } from "@/components/LyonMascot";
import type { LyonMood } from "@/types/game";

/** @deprecated Prefer `<LyonMascot state message />` — kept for gradual migration. */
export function Lyon({
  mood,
  speech,
  size = "lg",
}: {
  mood: LyonMood;
  speech?: string;
  size?: "sm" | "md" | "lg";
}) {
  return <LyonMascot state={mood} message={speech} size={size} />;
}

export type { LyonState };
