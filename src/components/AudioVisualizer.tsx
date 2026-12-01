"use client";

type Props = {
  /** 0–100 mic energy */
  level: number;
  bars?: number;
  active?: boolean;
  className?: string;
};

export function AudioVisualizer({
  level,
  bars = 7,
  active = true,
  className = "",
}: Props) {
  return (
    <div
      className={`flex h-12 items-end justify-center gap-1.5 rounded-2xl bg-white/80 px-3 py-2 shadow-inner backdrop-blur ${className}`}
      aria-hidden
    >
      {Array.from({ length: bars }, (_, i) => {
        const center = (bars - 1) / 2;
        const dist = Math.abs(i - center) / Math.max(center, 1);
        const shape = 1 - dist * 0.45;
        const pulse = active ? Math.sin(Date.now() / 120 + i) * 0.08 + 1 : 1;
        const h = Math.max(
          12,
          Math.round(level * shape * pulse * 0.7),
        );
        return (
          <span
            key={i}
            className={`w-2 rounded-full transition-[height] duration-75 ${
              level > 8
                ? "bg-gradient-to-t from-accent to-accent-bright"
                : "bg-brand/25"
            }`}
            style={{ height: `${h}%`, minHeight: 8 }}
          />
        );
      })}
    </div>
  );
}
