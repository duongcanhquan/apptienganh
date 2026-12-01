"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { LyonAnimatedRig } from "@/components/LyonAnimatedRig";
import type { LyonMood } from "@/types/game";

export type LyonState = LyonMood;

type Size = "sm" | "md" | "lg";

type Props = {
  state: LyonState;
  message?: string;
  size?: Size;
  className?: string;
  /** 0–100 mic energy for audio-reactive aura / ears */
  audioLevel?: number;
  fever?: boolean;
};

/** Clamp-friendly CSS sizes — safe under Windows 125%/150% scaling. */
const SIZE_CSS: Record<Size, string> = {
  sm: "clamp(4.5rem, 12vmin, 6.5rem)",
  md: "clamp(5.5rem, 16vmin, 8.75rem)",
  lg: "clamp(7rem, 22vmin, 12.25rem)",
};

const AURA: Record<LyonState, string> = {
  idle: "from-sky-300/70 via-blue-400/40 to-transparent",
  listening: "from-rose-400/80 via-accent-bright/50 to-transparent",
  happy: "from-amber-300/90 via-gold/50 to-transparent",
  encourage: "from-orange-300/70 via-amber-200/40 to-transparent",
  celebrate: "from-yellow-200/95 via-pink-300/50 to-transparent",
  thinking: "from-indigo-300/80 via-sky-300/40 to-transparent",
  fever: "from-amber-200 via-yellow-400/80 to-orange-500/50",
};

function mascotUrl(state: LyonState): string | null {
  const base = process.env.NEXT_PUBLIC_R2_BASE_URL?.replace(/\/$/, "");
  if (!base) return null;
  const mapped =
    state === "thinking" || state === "fever" ? "happy" : state;
  return `${base}/mascot/lyon-${mapped}.png`;
}

function CelebrateStars() {
  const stars = [
    { x: -72, y: -42, delay: 0 },
    { x: 78, y: -52, delay: 0.12 },
    { x: -56, y: 28, delay: 0.28 },
    { x: 62, y: 24, delay: 0.4 },
  ];
  return (
    <>
      {stars.map((s, i) => (
        <motion.span
          key={i}
          className="pointer-events-none absolute left-1/2 top-1/2 text-xl"
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
          animate={{
            x: s.x,
            y: [0, s.y, s.y - 12],
            opacity: [0, 1, 0],
            scale: [0.4, 1.1, 0.85],
          }}
          transition={{
            duration: 1.4,
            repeat: Infinity,
            delay: s.delay,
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
  const sizeCss = SIZE_CSS[size];
  const remote = mascotUrl(state);
  const [useImage, setUseImage] = useState(false);
  const isFever = fever || state === "fever";
  const pulse = 1 + Math.min(0.22, (audioLevel / 100) * 0.22);

  useEffect(() => {
    // Prefer SVG rig; optional R2 art as soft underlay when available
    setUseImage(Boolean(remote));
  }, [remote, state]);

  return (
    <div className={`flex shrink-0 flex-col items-center gap-2 md:gap-3 ${className}`}>
      <AnimatePresence mode="wait">
        {message ? (
          <motion.div
            key={message}
            initial={{ opacity: 0, y: 10, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 420, damping: 22 }}
            className="relative max-w-[min(90vw,28rem)] rounded-[1.6rem] border border-white/80 bg-white px-4 py-2.5 text-center font-medium text-ink shadow-xl shadow-blue-900/10"
            style={{ fontSize: "clamp(0.85rem, 2.4vmin, 1.125rem)" }}
          >
            <span className="font-body">{message}</span>
            <span className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b border-r border-white/80 bg-white" />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div
        className="relative"
        style={{
          width: `calc(${sizeCss} + clamp(1rem, 3vmin, 2.25rem))`,
          height: `calc(${sizeCss} + clamp(1rem, 3vmin, 2.25rem))`,
        }}
      >
        <motion.div
          className={`absolute inset-0 rounded-full bg-gradient-to-b blur-xl ${AURA[state]}`}
          animate={{ opacity: [0.5, 0.9, 0.5], scale: pulse }}
          transition={{ duration: state === "listening" ? 0.4 : 2.2, repeat: Infinity }}
        />

        {state === "celebrate" || isFever ? <CelebrateStars /> : null}

        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ width: sizeCss, height: sizeCss }}
        >
          {useImage && remote ? (
            // Soft photo underlay (optional CDN art)
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={remote}
              alt=""
              aria-hidden
              crossOrigin="anonymous"
              className="pointer-events-none absolute inset-0 h-full w-full rounded-full object-cover opacity-25 mix-blend-multiply"
              onError={() => setUseImage(false)}
            />
          ) : null}
          <LyonAnimatedRig
            state={state}
            audioLevel={audioLevel}
            fever={isFever}
            className="h-full w-full"
          />
        </div>
      </div>
    </div>
  );
}
