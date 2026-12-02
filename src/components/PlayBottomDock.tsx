"use client";

import type { ReactNode } from "react";
import { HeardBanner } from "@/components/HeardBanner";
import { MicButton } from "@/components/MicButton";
import { unlockAllMediaPlayback, unlockMediaSync } from "@/lib/mobileMedia";

type Props = {
  listening: boolean;
  micDisabled?: boolean;
  onMic: () => void;
  micLabel?: string;
  status?: ReactNode;
  /** Live ASR text — shown compact under mic on phone so card prompt stays visible */
  heardText?: string;
  confidence?: number | null;
};

/** Bottom dock: mic + compact status/heard. Lyon tự chấm % khi nghe xong. */
export function PlayBottomDock({
  listening,
  micDisabled,
  onMic,
  micLabel,
  status,
  heardText,
  confidence,
}: Props) {
  const withUnlock = (fn: () => void) => () => {
    unlockMediaSync();
    void unlockAllMediaPlayback().catch(() => undefined);
    fn();
  };

  return (
    <div
      className={`relative z-20 shrink-0 border-t border-sky-100/80 bg-gradient-to-t from-white via-white/95 to-white/80 px-3 backdrop-blur-md pb-[max(0.35rem,env(safe-area-inset-bottom))] ${
        listening ? "pt-1" : "pt-1.5"
      }`}
    >
      {listening ? (
        <div className="mb-1 lg:hidden">
          <HeardBanner
            text={heardText || ""}
            confidence={confidence}
            listening={listening}
            compact
          />
        </div>
      ) : null}
      {status ? (
        <div className="sq-ui mb-1 text-center text-xs font-bold text-[#334155] md:mb-1.5 md:text-sm">
          {status}
        </div>
      ) : null}
      <div className="mx-auto flex max-w-lg items-end justify-center">
        <MicButton
          listening={listening}
          disabled={micDisabled}
          onClick={withUnlock(onMic)}
          label={micLabel}
          compact
          hideVisualizerOnMobile
        />
      </div>
    </div>
  );
}
