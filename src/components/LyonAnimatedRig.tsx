"use client";

import { motion, useAnimationFrame } from "framer-motion";
import { useEffect, useState } from "react";
import { subscribeTtsSpeaking } from "@/lib/ttsSpeaking";
import type { LyonMood } from "@/types/game";

type Props = {
  state: LyonMood;
  /** 0–100 mic energy */
  audioLevel?: number;
  fever?: boolean;
  className?: string;
};

/**
 * Multi-layer SVG Lyon with joint animation:
 * blink, ear/head react to mic, lip-sync while TTS, fever shades + fire ring.
 */
export function LyonAnimatedRig({
  state,
  audioLevel = 0,
  fever = false,
  className = "",
}: Props) {
  const [blink, setBlink] = useState(false);
  const [ttsSpeaking, setTtsSpeaking] = useState(false);
  const [mouthPhase, setMouthPhase] = useState(0);
  const [fireSpin, setFireSpin] = useState(0);

  const isFever = fever || state === "fever";
  const level = Math.min(100, Math.max(0, audioLevel)) / 100;
  const headTilt =
    state === "listening"
      ? -6 - level * 10
      : state === "thinking"
        ? 5
        : level * 4 - 2;
  const earLift = 8 + level * 22;
  const speaking = ttsSpeaking || state === "listening";

  useEffect(() => subscribeTtsSpeaking(setTtsSpeaking), []);

  useEffect(() => {
    let timeout = 0;
    const schedule = () => {
      const wait = 2800 + Math.random() * 1600;
      timeout = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 120);
        schedule();
      }, wait);
    };
    schedule();
    return () => window.clearTimeout(timeout);
  }, []);

  useAnimationFrame((t) => {
    if (speaking) {
      setMouthPhase(Math.sin(t / 90) * 0.5 + 0.5);
    } else {
      setMouthPhase((p) => (p > 0.05 ? p * 0.85 : 0));
    }
    if (isFever) setFireSpin((t / 18) % 360);
  });

  const mouthOpen = 4 + mouthPhase * 14;
  const eyeScaleY = blink ? 0.12 : 1;

  return (
    <div className={`relative ${className}`}>
      {isFever ? (
        <div
          className="pointer-events-none absolute inset-[-18%] rounded-full"
          style={{
            background: `conic-gradient(from ${fireSpin}deg, #F59E0B, #FBBF24, transparent 40%, #D32F2F, #F59E0B)`,
            filter: "blur(2px)",
            opacity: 0.85,
            animation: "sq-spin-slow 4s linear infinite",
          }}
        />
      ) : null}

      <motion.svg
        viewBox="0 0 200 200"
        className="relative h-full w-full drop-shadow-lg"
        role="img"
        aria-label={`Lyon ${state}`}
        animate={{ rotate: headTilt, y: state === "happy" ? [0, -6, 0] : 0 }}
        transition={
          state === "happy"
            ? { y: { duration: 0.7, repeat: Infinity }, rotate: { type: "spring", stiffness: 200 } }
            : { type: "spring", stiffness: 220, damping: 18 }
        }
      >
        <defs>
          <radialGradient id="lyonFace" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#FFE0A8" />
            <stop offset="100%" stopColor="#F6C57A" />
          </radialGradient>
          <linearGradient id="lyonMane" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E53935" />
            <stop offset="100%" stopColor="#D32F2F" />
          </linearGradient>
        </defs>

        {/* Mane / body silhouette */}
        <circle cx="100" cy="102" r="78" fill="url(#lyonMane)" />
        <circle cx="42" cy="72" r="28" fill="#D32F2F" />
        <circle cx="158" cy="72" r="28" fill="#D32F2F" />
        <circle cx="48" cy="132" r="24" fill="#C62828" />
        <circle cx="152" cy="132" r="24" fill="#C62828" />
        <circle cx="100" cy="40" r="26" fill="#E53935" />

        {/* Ears — lift with mic */}
        <g
          style={{
            transformOrigin: "58px 58px",
            transform: `rotate(${-earLift * 0.35}deg) translateY(${-earLift * 0.15}px)`,
          }}
        >
          <circle cx="58" cy="58" r="16" fill="#F6C57A" />
          <circle cx="58" cy="58" r="8" fill="#F3A6A0" />
        </g>
        <g
          style={{
            transformOrigin: "142px 58px",
            transform: `rotate(${earLift * 0.35}deg) translateY(${-earLift * 0.15}px)`,
          }}
        >
          <circle cx="142" cy="58" r="16" fill="#F6C57A" />
          <circle cx="142" cy="58" r="8" fill="#F3A6A0" />
        </g>

        {/* Face */}
        <circle cx="100" cy="108" r="58" fill="url(#lyonFace)" />
        <ellipse cx="100" cy="124" rx="34" ry="26" fill="#FFE0A8" />

        {/* Eyes */}
        <g transform={`translate(0 ${(1 - eyeScaleY) * 8})`}>
          <ellipse
            cx="78"
            cy="98"
            rx="8"
            ry={8 * eyeScaleY}
            fill="#1A2433"
          />
          <ellipse
            cx="122"
            cy="98"
            rx="8"
            ry={8 * eyeScaleY}
            fill="#1A2433"
          />
          {!blink && state !== "thinking" ? (
            <>
              <circle cx="80" cy="96" r="2.4" fill="#fff" />
              <circle cx="124" cy="96" r="2.4" fill="#fff" />
            </>
          ) : null}
          {state === "thinking" && !blink ? (
            <path
              d="M116 94 Q122 98 116 102"
              fill="none"
              stroke="#1A2433"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ) : null}
        </g>

        {/* Nose */}
        <ellipse cx="100" cy="114" rx="8" ry="6" fill="#C47A4A" />

        {/* Mouth lip-sync */}
        <ellipse
          cx="100"
          cy={122 + mouthOpen * 0.15}
          rx={16 + mouthPhase * 4}
          ry={mouthOpen}
          fill="#1A2433"
          opacity={0.85}
        />
        {mouthPhase > 0.35 ? (
          <ellipse
            cx="100"
            cy={124 + mouthOpen * 0.2}
            rx={8}
            ry={mouthOpen * 0.35}
            fill="#E85A5A"
          />
        ) : (
          <path
            d="M82 120 Q100 132 118 120"
            fill="none"
            stroke="#1A2433"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity={0.9}
          />
        )}

        {/* Jersey */}
        <path
          d="M62 155 Q100 175 138 155 L148 192 L52 192 Z"
          fill="#1E4FA3"
        />
        <rect x="88" y="158" width="24" height="10" rx="3" fill="#EAF0FA" />
        <circle cx="100" cy="180" r="10" fill="#fff" />
        <text
          x="100"
          y="184"
          textAnchor="middle"
          fontSize="10"
          fontWeight="800"
          fill="#1E4FA3"
        >
          L
        </text>

        {/* Fever sunglasses */}
        {isFever ? (
          <g>
            <rect
              x="62"
              y="90"
              width="34"
              height="16"
              rx="4"
              fill="#1A2433"
              opacity="0.92"
            />
            <rect
              x="104"
              y="90"
              width="34"
              height="16"
              rx="4"
              fill="#1A2433"
              opacity="0.92"
            />
            <path
              d="M96 96 H104"
              stroke="#1A2433"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M66 94 H92"
              stroke="#FBBF24"
              strokeWidth="1.5"
              opacity="0.7"
            />
            <path
              d="M108 94 H134"
              stroke="#FBBF24"
              strokeWidth="1.5"
              opacity="0.7"
            />
          </g>
        ) : null}
      </motion.svg>
    </div>
  );
}
