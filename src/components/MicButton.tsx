"use client";

import { AudioVisualizer } from "@/components/AudioVisualizer";
import { useMicLevel } from "@/hooks/useMicLevel";

type Props = {
  listening: boolean;
  disabled?: boolean;
  onClick: () => void;
  label?: string;
};

export function MicButton({
  listening,
  disabled,
  onClick,
  label = "Bấm mic để nói",
}: Props) {
  const level = useMicLevel(listening);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex h-28 w-28 items-center justify-center">
        {listening ? (
          <>
            <span className="absolute inset-0 animate-ping rounded-full bg-accent-bright/35" />
            <span className="absolute inset-[-10px] animate-ping rounded-full bg-accent/20 [animation-delay:200ms]" />
          </>
        ) : null}
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          className={`btn-3d relative z-10 flex h-24 w-24 items-center justify-center rounded-full text-4xl text-white disabled:opacity-50 ${
            listening
              ? "border-emerald-900 bg-gradient-to-b from-correct-bright to-correct shadow-xl shadow-emerald-900/30"
              : "border-red-900 bg-gradient-to-b from-accent-bright to-accent shadow-xl shadow-rose-900/35"
          }`}
        >
          🎤
        </button>
      </div>
      {listening ? (
        <div className="w-44">
          <AudioVisualizer level={level} bars={9} active />
        </div>
      ) : null}
    </div>
  );
}
