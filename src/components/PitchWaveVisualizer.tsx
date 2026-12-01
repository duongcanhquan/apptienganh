"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Props = {
  /** Syllable / stress pattern drives the sample contour */
  parts: string[];
  stressIndex?: number | null;
  /** When true, tap live mic for player overlay */
  listening?: boolean;
  active?: boolean;
  className?: string;
};

function sampleContour(
  parts: string[],
  stressIndex: number,
  width: number,
  height: number,
): string {
  const n = Math.max(parts.length, 2);
  const pts: string[] = [];
  for (let i = 0; i <= 32; i += 1) {
    const t = i / 32;
    const syl = Math.min(n - 1, Math.floor(t * n));
    const stressBoost = syl === stressIndex ? 1 : 0.45;
    const wave =
      Math.sin(t * Math.PI * n) * 0.35 +
      Math.sin(t * Math.PI * 2) * 0.15;
    const y =
      height * 0.55 -
      (wave + stressBoost * 0.35) * height * 0.38 -
      (syl === stressIndex ? height * 0.08 : 0);
    const x = t * width;
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

/**
 * Pitch contour (sample) + live mic overlay for Chapters 1–2.
 */
export function PitchWaveVisualizer({
  parts,
  stressIndex = 0,
  listening = false,
  active = true,
  className = "",
}: Props) {
  const width = 320;
  const height = 72;
  const samplePath = useMemo(
    () => sampleContour(parts, stressIndex ?? 0, width, height),
    [parts, stressIndex],
  );

  const [livePath, setLivePath] = useState("");
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!listening || !active) {
      setLivePath("");
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      return;
    }

    let raf = 0;
    let cancelled = false;
    let audioCtx: AudioContext | null = null;
    const history: number[] = Array.from({ length: 48 }, () => height * 0.55);

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        audioCtx = new AudioContext();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(data);
          // Rough pitch proxy: energy-weighted bin in speech band
          let sum = 0;
          let w = 0;
          for (let i = 4; i < 64; i += 1) {
            sum += i * data[i];
            w += data[i];
          }
          const avg = data.reduce((a, b) => a + b, 0) / data.length;
          const centroid = w > 0 ? sum / w : 20;
          const y =
            height * 0.72 -
            (centroid / 64) * height * 0.45 -
            (avg / 255) * height * 0.2;
          history.push(Math.max(8, Math.min(height - 8, y)));
          if (history.length > 48) history.shift();

          const d = history
            .map((yy, i) => {
              const x = (i / (history.length - 1)) * width;
              return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${yy.toFixed(1)}`;
            })
            .join(" ");
          setLivePath(d);
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setLivePath("");
      }
    }

    void start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      void audioCtx?.close();
    };
  }, [listening, active]);

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-brand/15 bg-gradient-to-b from-white/90 to-brand-soft/60 px-2 py-2 shadow-inner ${className}`}
    >
      <div className="mb-1 flex items-center justify-between px-1 text-[10px] font-bold uppercase tracking-wider text-ink/45">
        <span>Pitch contour</span>
        <span className={listening ? "text-accent" : "text-brand"}>
          {listening ? "● Giọng bạn" : "Mẫu Lyon"}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-16 w-full"
        aria-hidden
      >
        <path
          d={`M0,${height * 0.55} H${width}`}
          stroke="rgba(30,79,163,0.15)"
          strokeWidth="1"
          fill="none"
        />
        <path
          d={samplePath}
          fill="none"
          stroke="#1E4FA3"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.85"
        />
        {livePath ? (
          <path
            d={livePath}
            fill="none"
            stroke="#D32F2F"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.9"
          />
        ) : null}
      </svg>
    </div>
  );
}
