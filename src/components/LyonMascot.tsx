"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { LyonAnimatedRig } from "@/components/LyonAnimatedRig";
import type { LyonMood } from "@/types/game";

export type LyonState = LyonMood;

type Size = "sm" | "md" | "lg" | "xl";

type Props = {
  state: LyonState;
  message?: string;
  size?: Size;
  className?: string;
  /** 0–100 mic energy for audio-reactive aura */
  audioLevel?: number;
  fever?: boolean;
};

/** Portrait frame so the full body stays inside the phone rows. */
const FRAME: Record<Size, { width: string; height: string }> = {
  sm: { width: "3.15rem", height: "4.55rem" },
  md: { width: "4.7rem", height: "6.15rem" },
  lg: { width: "6rem", height: "8.4rem" },
  /** Desktop M0 hero — 2× md */
  xl: { width: "9.4rem", height: "12.3rem" },
};

const AURA: Record<LyonState, string> = {
  idle: "bg-sky-300/50",
  listening: "bg-rose-300/55",
  happy: "bg-amber-300/60",
  encourage: "bg-orange-200/70",
  celebrate: "bg-amber-200/70",
  thinking: "bg-sky-200/60",
  fever: "bg-amber-300/70",
};

const POSE: Record<
  LyonState,
  { animate: { y?: number[]; rotate?: number[]; scale?: number[] }; duration: number }
> = {
  idle: { animate: { y: [0, -4, 0] }, duration: 3.4 },
  listening: { animate: { rotate: [-2.5, 2.5, -2.5] }, duration: 1.7 },
  happy: { animate: { y: [0, -6, 0] }, duration: 1.15 },
  encourage: { animate: { rotate: [-2, 2, -2] }, duration: 2.6 },
  celebrate: { animate: { y: [0, -7, 0], scale: [1, 1.035, 1] }, duration: 1.25 },
  thinking: { animate: { y: [0, -3, 0] }, duration: 2.8 },
  fever: { animate: { y: [0, -5, 0], scale: [1, 1.03, 1] }, duration: 0.95 },
};

function poseName(state: LyonState): string {
  if (state === "thinking" || state === "fever") return "happy";
  return state;
}

function remoteMascot(state: LyonState): string | null {
  const base = process.env.NEXT_PUBLIC_R2_BASE_URL?.replace(/\/$/, "");
  if (!base) return null;
  return `${base}/mascot/lyon-${poseName(state)}.png`;
}

function localMascot(state: LyonState): string {
  return `/mascot/lyon-${poseName(state)}.png`;
}

function CelebrateStars() {
  const stars = [
    { x: -28, y: -18, delay: 0 },
    { x: 30, y: -22, delay: 0.2 },
    { x: 0, y: -30, delay: 0.4 },
  ];
  return (
    <>
      {stars.map((s, i) => (
        <motion.span
          key={i}
          className="pointer-events-none absolute left-1/2 top-2 text-sm"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{
            x: s.x,
            y: [0, s.y],
            opacity: [0, 0.9, 0],
            scale: [0.6, 1, 0.8],
          }}
          transition={{
            type: "tween",
            duration: 1.6,
            repeat: Infinity,
            delay: s.delay,
            ease: "easeInOut",
          }}
        >
          ⭐
        </motion.span>
      ))}
    </>
  );
}

export function LyonMascot({
  state,
  message,
  size = "lg",
  className = "",
  audioLevel = 0,
  fever = false,
}: Props) {
  const frame = FRAME[size];
  const remote = remoteMascot(state);
  const local = localMascot(state);
  const [src, setSrc] = useState(remote ?? local);
  const [useRig, setUseRig] = useState(false);
  const isFever = fever || state === "fever";
  const pose = isFever ? POSE.fever : POSE[state];

  useEffect(() => {
    setSrc(remote ?? local);
    setUseRig(false);
  }, [local, remote]);

  return (
    <div className={`flex shrink-0 flex-col items-center gap-1 ${className}`}>
      <AnimatePresence mode="wait">
        {message ? (
          <motion.div
            key={message}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ type: "tween", duration: 0.22 }}
            data-lyon-bubble
            className="relative max-w-[min(88vw,18rem)] rounded-2xl border border-sky-100 bg-white/95 px-3 py-1.5 text-center font-medium text-[#0B1220] shadow-lg shadow-blue-900/10"
            style={{ fontSize: "clamp(0.75rem, 1.8vmin, 0.95rem)" }}
          >
            <span className="font-body">{message}</span>
            <span className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b border-r border-slate-200/80 bg-white" />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="relative" style={{ width: frame.width, height: frame.height }}>
        <div
          className={`pointer-events-none absolute inset-x-1 bottom-0 h-2/5 rounded-full blur-xl ${AURA[state]}`}
        />
        {state === "celebrate" || isFever ? <CelebrateStars /> : null}

        {useRig ? (
          <LyonAnimatedRig
            state={state}
            audioLevel={audioLevel}
            fever={isFever}
            className="h-full w-full"
          />
        ) : (
          <motion.div
            className="h-full w-full origin-bottom"
            animate={pose.animate}
            transition={{
              type: "tween",
              duration: pose.duration,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <AnimatePresence mode="wait">
              <motion.img
                key={src}
                src={src}
                alt=""
                aria-hidden
                draggable={false}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="pointer-events-none h-full w-full object-contain object-bottom select-none"
                onError={() => {
                  if (src !== local) setSrc(local);
                  else setUseRig(true);
                }}
              />
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  );
}
