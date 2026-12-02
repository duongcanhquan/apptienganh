"use client";

import type { ReactNode } from "react";
import { MicButton } from "@/components/MicButton";
import { unlockAllMediaPlayback, unlockMediaSync } from "@/lib/mobileMedia";

type Props = {
  listening: boolean;
  micDisabled?: boolean;
  onMic: () => void;
  micLabel?: string;
  status?: ReactNode;
};

/** Bottom dock: chỉ micro. Lyon tự chấm % khi nghe xong. */
export function PlayBottomDock({
  listening,
  micDisabled,
  onMic,
  micLabel,
  status,
}: Props) {
  const withUnlock = (fn: () => void) => () => {
    unlockMediaSync();
    void unlockAllMediaPlayback().catch(() => undefined);
    fn();
  };

  return (
    <div className="relative z-20 shrink-0 border-t border-sky-100/80 bg-gradient-to-t from-white via-white/95 to-white/80 px-3 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md">
      {status ? (
        <div className="sq-ui mb-1.5 text-center text-sm font-bold text-[#334155]">
          {status}
        </div>
      ) : null}
      <div className="mx-auto flex max-w-lg items-end justify-center">
        <MicButton
          listening={listening}
          disabled={micDisabled}
          onClick={withUnlock(onMic)}
          label={micLabel}
        />
      </div>
    </div>
  );
}
