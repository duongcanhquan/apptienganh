"use client";

import { AnimatePresence, motion } from "framer-motion";
import { detectPerformanceMode } from "@/lib/performanceAndHardware";
import type { RoundNumber, ScreenId } from "@/types/game";

export type BgMood =
  | "lobby"
  | "r1"
  | "r2"
  | "r3"
  | "r4"
  | "celebration";

type Props = {
  screen: ScreenId;
  round?: RoundNumber;
};

export function resolveBgMood(
  screen: ScreenId,
  round: RoundNumber = 1,
): BgMood {
  if (screen === "M0") return "lobby";
  if (screen === "M6" || screen === "M7") return "celebration";
  if (screen === "M3" || screen === "M4" || screen === "M5") {
    if (round === 1) return "r1";
    if (round === 2) return "r2";
    if (round === 3) return "r3";
    return "r4";
  }
  return "lobby";
}

const THEMES: Record<BgMood, { gradient: string }> = {
  lobby: {
    gradient:
      "linear-gradient(135deg, #F0F5FF 0%, #F8FAFC 48%, #EEF2FF 100%)",
  },
  r1: {
    gradient:
      "linear-gradient(145deg, #EFF6FF 0%, #F8FAFC 50%, #ECFEFF 100%)",
  },
  r2: {
    gradient:
      "linear-gradient(145deg, #EEF2FF 0%, #F8FAFC 45%, #F5F3FF 100%)",
  },
  r3: {
    gradient:
      "linear-gradient(145deg, #FFF7ED 0%, #F8FAFC 50%, #FEF2F2 100%)",
  },
  r4: {
    gradient:
      "linear-gradient(160deg, #EEF2FF 0%, #F1F5F9 40%, #E0E7FF 100%)",
  },
  celebration: {
    gradient:
      "linear-gradient(145deg, #FFFBEB 0%, #F8FAFC 45%, #EEF2FF 100%)",
  },
};

function AmbientMesh({ mood }: { mood: BgMood }) {
  const low = detectPerformanceMode();
  const blue =
    mood === "r3"
      ? "rgba(211,47,47,0.10)"
      : mood === "celebration"
        ? "rgba(30,79,163,0.10)"
        : "rgba(30,79,163,0.12)";
  const gold = "rgba(245,158,11,0.12)";

  return (
    <>
      <div
        className={`ambient-blob absolute -left-16 -top-20 h-[42vmin] w-[42vmin] rounded-full blur-3xl ${low ? "opacity-40" : "opacity-70"}`}
        style={{ background: blue }}
      />
      <div
        className={`ambient-blob absolute -right-10 top-[18%] h-[36vmin] w-[36vmin] rounded-full blur-3xl ${low ? "opacity-35" : "opacity-60"}`}
        style={{ background: gold, animationDelay: "2.5s" }}
      />
      <div
        className={`ambient-blob absolute bottom-[-12%] left-[28%] h-[40vmin] w-[40vmin] rounded-full blur-3xl ${low ? "opacity-30" : "opacity-55"}`}
        style={{
          background:
            mood === "r4" ? "rgba(37,99,235,0.12)" : "rgba(30,79,163,0.08)",
          animationDelay: "5s",
        }}
      />
      {!low ? (
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #0F172A 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
      ) : null}
    </>
  );
}

export function DynamicBackground({ screen, round = 1 }: Props) {
  const mood = resolveBgMood(screen, round);
  const theme = THEMES[mood];
  const low = detectPerformanceMode();

  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <AnimatePresence mode="sync">
        <motion.div
          key={mood}
          className="absolute inset-0"
          style={{ background: theme.gradient }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: low ? 0.15 : 0.55 }}
        >
          <AmbientMesh mood={mood} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
