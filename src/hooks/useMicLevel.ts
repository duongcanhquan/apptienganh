"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Visual-only mic energy (0–100).
 *
 * IMPORTANT: Do NOT open getUserMedia here.
 * On mobile, a second mic stream steals the device from Web Speech API
 * and breaks listening after the M0 device check already succeeded.
 */
export function useMicLevel(active: boolean) {
  const [level, setLevel] = useState(0);
  const frameRef = useRef(0);
  const tickRef = useRef(0);

  useEffect(() => {
    if (!active) {
      cancelAnimationFrame(frameRef.current);
      queueMicrotask(() => setLevel(0));
      return;
    }

    let alive = true;
    const loop = () => {
      if (!alive) return;
      tickRef.current += 1;
      const t = tickRef.current;
      // Soft animated bars so Lyon / MicButton still feel alive
      const wave =
        28 +
        Math.abs(Math.sin(t / 6)) * 36 +
        Math.abs(Math.sin(t / 11 + 1.2)) * 22;
      setLevel(Math.min(100, Math.round(wave)));
      frameRef.current = requestAnimationFrame(loop);
    };
    frameRef.current = requestAnimationFrame(loop);

    return () => {
      alive = false;
      cancelAnimationFrame(frameRef.current);
    };
  }, [active]);

  return level;
}
