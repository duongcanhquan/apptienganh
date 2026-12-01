"use client";

import { Mic } from "lucide-react";
import { AudioVisualizer } from "@/components/AudioVisualizer";
import { useMicLevel } from "@/hooks/useMicLevel";

type Props = {
  listening: boolean;
  disabled?: boolean;
  onClick: () => void;
  label?: string;
  compact?: boolean;
};

export function MicButton({
  listening,
  disabled,
  onClick,
  label = "Bấm mic để nói",
  compact = true,
}: Props) {
  const level = useMicLevel(listening);
  const wrap = compact ? "h-[4.25rem] w-[4.25rem] md:h-[4.75rem] md:w-[4.75rem]" : "h-24 w-24";
  const btn = compact
    ? "h-14 w-14 md:h-16 md:w-16"
    : "h-20 w-20";

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className={`relative flex items-center justify-center ${wrap}`}>
        {listening ? (
          <>
            <span className="absolute inset-0 animate-ping rounded-full bg-[#E11D48]/28" />
            <span className="absolute inset-[-8px] animate-ping rounded-full bg-[#D32F2F]/16 [animation-delay:160ms]" />
            <span
              className="absolute rounded-full border-2 border-[#FB7185]/45"
              style={{
                width: `${(compact ? 64 : 88) + level * 0.28}px`,
                height: `${(compact ? 64 : 88) + level * 0.28}px`,
                transition: "width 80ms linear, height 80ms linear",
              }}
            />
          </>
        ) : null}
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          className={`btn-3d relative z-10 flex items-center justify-center rounded-full text-white disabled:opacity-50 ${btn} ${
            listening
              ? "border-emerald-900 bg-gradient-to-b from-emerald-400 to-emerald-600 shadow-xl shadow-emerald-900/30"
              : "border-red-950 bg-gradient-to-b from-[#E11D48] to-[#D32F2F] shadow-xl shadow-rose-900/35"
          }`}
        >
          <Mic className={compact ? "h-6 w-6 md:h-7 md:w-7" : "h-9 w-9"} strokeWidth={2.4} />
        </button>
      </div>
      {listening ? (
        <div className="w-36 md:w-44">
          <AudioVisualizer level={level} bars={9} active />
        </div>
      ) : null}
    </div>
  );
}
