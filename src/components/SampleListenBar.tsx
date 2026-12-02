"use client";

import { Volume2 } from "lucide-react";
import { unlockAllMediaPlayback, unlockMediaSync } from "@/lib/mobileMedia";

type Props = {
  onListenWord?: () => void;
  onListenSentence?: () => void;
  wordLabel?: string;
  sentenceLabel?: string;
  disabled?: boolean;
  playing?: boolean;
  className?: string;
  /** denser inline chip style next to titles */
  dense?: boolean;
};

/** Inline listen controls beside the prompt — not buried in the bottom dock. */
export function SampleListenBar({
  onListenWord,
  onListenSentence,
  wordLabel = "Nghe từ",
  sentenceLabel = "Nghe câu",
  disabled = false,
  playing = false,
  className = "",
  dense = false,
}: Props) {
  if (!onListenWord && !onListenSentence) return null;

  const withUnlock = (fn: () => void) => () => {
    unlockMediaSync();
    void unlockAllMediaPlayback().catch(() => undefined);
    fn();
  };

  const base = dense
    ? "btn-3d sq-ui inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-base font-extrabold shadow-sm disabled:opacity-45"
    : "btn-3d sq-ui inline-flex min-h-12 items-center gap-2 rounded-2xl px-5 py-2.5 text-base font-extrabold shadow-md disabled:opacity-45";

  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-1.5 ${className}`}
      role="group"
      aria-label="Nghe mẫu"
    >
      {onListenWord ? (
        <button
          type="button"
          disabled={disabled}
          onClick={withUnlock(onListenWord)}
          className={`${base} border-slate-300 bg-white text-[#1E4FA3]`}
        >
          <Volume2
            className={`${dense ? "h-3.5 w-3.5" : "h-4 w-4"} ${
              playing ? "animate-sq-blink text-[#F59E0B]" : ""
            }`}
          />
          {wordLabel}
        </button>
      ) : null}
      {onListenSentence ? (
        <button
          type="button"
          disabled={disabled}
          onClick={withUnlock(onListenSentence)}
          className={`${base} border-[#BFDBFE] bg-[#E8F1FF] text-[#1E4FA3]`}
        >
          <Volume2 className={dense ? "h-3.5 w-3.5" : "h-4 w-4"} />
          {sentenceLabel}
        </button>
      ) : null}
    </div>
  );
}
