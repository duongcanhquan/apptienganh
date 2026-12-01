"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo } from "react";
import {
  detectPerformanceMode,
  particleBudget,
} from "@/lib/performanceAndHardware";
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

const THEMES: Record<
  BgMood,
  { gradient: string; accent: string; label: string }
> = {
  lobby: {
    gradient: "linear-gradient(160deg, #7DD3FC 0%, #93C5FD 40%, #A5B4FC 100%)",
    accent: "#FFF",
    label: "lobby",
  },
  r1: {
    gradient: "linear-gradient(160deg, #BAE6FD 0%, #99F6E4 55%, #BFDBFE 100%)",
    accent: "#0EA5E9",
    label: "r1",
  },
  r2: {
    gradient: "linear-gradient(160deg, #818CF8 0%, #C4B5FD 50%, #A5B4FC 100%)",
    accent: "#6366F1",
    label: "r2",
  },
  r3: {
    gradient: "linear-gradient(160deg, #FB7185 0%, #FDBA74 45%, #FDE68A 100%)",
    accent: "#F97316",
    label: "r3",
  },
  r4: {
    gradient: "linear-gradient(180deg, #0B1226 0%, #1E3A8A 55%, #312E81 100%)",
    accent: "#FBBF24",
    label: "r4",
  },
  celebration: {
    gradient: "linear-gradient(160deg, #FDE68A 0%, #FDBA74 35%, #F9A8D4 100%)",
    accent: "#F59E0B",
    label: "celebration",
  },
};

function FloatingOrbs({ mood }: { mood: BgMood }) {
  const low = detectPerformanceMode();
  const orbs = useMemo(() => {
    const n = particleBudget(mood === "r4" ? 5 : 7);
    return Array.from({ length: n }, (_, i) => ({
      id: i,
      size: 40 + (i % 4) * 28,
      left: `${8 + ((i * 17) % 80)}%`,
      top: `${10 + ((i * 23) % 70)}%`,
      delay: i * 0.4,
      duration: 10 + (i % 5) * 2,
    }));
  }, [mood]);

  if (low && orbs.length === 0) return null;

  return (
    <>
      {orbs.map((o) => (
        <motion.div
          key={o.id}
          className={`absolute rounded-full ${low ? "blur-md" : "blur-2xl"}`}
          style={{
            width: o.size,
            height: o.size,
            left: o.left,
            top: o.top,
            background:
              mood === "r4"
                ? "rgba(251,191,36,0.18)"
                : mood === "celebration"
                  ? "rgba(255,255,255,0.45)"
                  : "rgba(255,255,255,0.35)",
          }}
          animate={
            low
              ? { opacity: 0.45 }
              : { y: [0, -24, 0], x: [0, 12, 0], opacity: [0.35, 0.7, 0.35] }
          }
          transition={{
            duration: o.duration,
            repeat: low ? 0 : Infinity,
            delay: o.delay,
            ease: "easeInOut",
          }}
        />
      ))}
    </>
  );
}

function SoftClouds() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <motion.svg
          key={i}
          viewBox="0 0 200 80"
          className="absolute opacity-40"
          style={{
            width: 180 + i * 40,
            left: `${10 + i * 28}%`,
            top: `${18 + i * 22}%`,
          }}
          animate={{ x: [0, 30, 0] }}
          transition={{ duration: 18 + i * 4, repeat: Infinity, ease: "easeInOut" }}
        >
          <ellipse cx="60" cy="45" rx="50" ry="22" fill="white" />
          <ellipse cx="100" cy="38" rx="40" ry="26" fill="white" />
          <ellipse cx="140" cy="48" rx="45" ry="20" fill="white" />
        </motion.svg>
      ))}
    </>
  );
}

function Spotlight() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute left-1/2 top-[-10%] h-[70%] w-[55%] -translate-x-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.08) 40%, transparent 70%)",
        }}
        animate={{ opacity: [0.55, 0.85, 0.55], scale: [1, 1.04, 1] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent" />
    </div>
  );
}

function Sunburst() {
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 h-[140vmax] w-[140vmax] -translate-x-1/2 -translate-y-1/2">
      <div
        className="h-full w-full animate-sq-spin-slow opacity-40"
        style={{
          background:
            "conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.55) 8deg, transparent 16deg, transparent 24deg, rgba(255,255,255,0.4) 32deg, transparent 40deg)",
        }}
      />
    </div>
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
          transition={{ duration: low ? 0.2 : 0.7 }}
        >
          <FloatingOrbs mood={mood} />
          {!low && (mood === "lobby" || mood === "r1") && <SoftClouds />}
          {mood === "r4" && <Spotlight />}
          {!low && mood === "celebration" && <Sunburst />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
