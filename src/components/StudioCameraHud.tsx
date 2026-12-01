"use client";

import { motion } from "framer-motion";
import { forwardRef, useEffect, useState } from "react";

type Props = {
  recording?: boolean;
  listening?: boolean;
  /** Live words-per-minute estimate */
  wpm?: number;
  className?: string;
  size?: "md" | "lg";
};

/**
 * Modern broadcast-style circular camera frame for Chapter 4.
 */
export const StudioCameraHud = forwardRef<HTMLVideoElement, Props>(
  function StudioCameraHud(
    {
      recording = false,
      listening = false,
      wpm = 0,
      className = "",
      size = "lg",
    },
    ref,
  ) {
    const px =
      size === "lg"
        ? "h-28 w-28 sm:h-40 sm:w-40 md:h-52 md:w-52"
        : "h-24 w-24 sm:h-32 sm:w-32 md:h-40 md:w-40";
    const [tick, setTick] = useState(0);

    useEffect(() => {
      if (!listening) return;
      const id = window.setInterval(() => setTick((t) => t + 1), 200);
      return () => window.clearInterval(id);
    }, [listening]);

    const displayWpm = listening
      ? Math.max(wpm, 40 + (tick % 7) * 3)
      : wpm;

    return (
      <div className={`relative ${px} ${className}`}>
        {/* Slow radar ring */}
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, #3B82F6 40deg, transparent 90deg, #FBBF24 140deg, transparent 180deg, #D32F2F 230deg, transparent 280deg)",
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
        />
        <div className="absolute inset-[3px] rounded-full bg-[#0B1226]" />

        {/* Inner frame */}
        <div className="absolute inset-[8px] overflow-hidden rounded-full bg-[#111827] shadow-[inset_0_0_24px_rgba(0,0,0,0.55)] ring-1 ring-white/20">
          <video
            ref={ref}
            muted
            playsInline
            autoPlay
            className="h-full w-full object-cover [transform:scaleX(-1)]"
          />
          {/* Face alignment grid */}
          <div className="pointer-events-none absolute inset-0 opacity-35">
            <div className="absolute left-1/2 top-[18%] h-[64%] w-[58%] -translate-x-1/2 rounded-[45%] border border-dashed border-white/50" />
            <div className="absolute left-[18%] right-[18%] top-1/2 h-px bg-white/25" />
            <div className="absolute bottom-[22%] left-1/2 top-[22%] w-px -translate-x-1/2 bg-white/25" />
          </div>
          {/* Corner brackets */}
          <span className="pointer-events-none absolute left-3 top-3 h-4 w-4 border-l-2 border-t-2 border-sky-300/80" />
          <span className="pointer-events-none absolute right-3 top-3 h-4 w-4 border-r-2 border-t-2 border-sky-300/80" />
          <span className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-sky-300/80" />
          <span className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-sky-300/80" />
        </div>

        {recording ? (
          <span className="absolute left-2 top-2 z-10 flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-black text-white shadow">
            <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
            REC
          </span>
        ) : null}

        <div className="absolute -bottom-1 left-1/2 z-10 -translate-x-1/2 rounded-full border border-white/20 bg-[#0B1226]/90 px-3 py-1 font-mono text-[11px] font-bold text-amber-300 shadow">
          WPM {Math.round(displayWpm)}
        </div>
      </div>
    );
  },
);
