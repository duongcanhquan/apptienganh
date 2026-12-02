"use client";

import type { ReactNode } from "react";
import { Check, Hand, X } from "lucide-react";
import { MicButton } from "@/components/MicButton";
import { unlockAllMediaPlayback, unlockMediaSync } from "@/lib/mobileMedia";

type Props = {
  listening: boolean;
  micDisabled?: boolean;
  onMic: () => void;
  micLabel?: string;
  status?: ReactNode;
  manualEmphasize?: boolean;
  manualDisabled?: boolean;
  onManualPass: () => void;
  onManualFail: () => void;
};

/** Bottom dock: Mic + Đạt/Chưa only — listen samples live next to the prompt. */
export function PlayBottomDock({
  listening,
  micDisabled,
  onMic,
  micLabel,
  status,
  manualEmphasize = false,
  manualDisabled,
  onManualPass,
  onManualFail,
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
      <div className="mx-auto flex max-w-lg items-end justify-center gap-4 sm:gap-8">
        <MicButton
          listening={listening}
          disabled={micDisabled}
          onClick={withUnlock(onMic)}
          label={micLabel}
        />

        <div className="mb-1 flex flex-col items-center gap-1.5">
          <p
            className={`sq-ui inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
              manualEmphasize
                ? "bg-amber-100 text-amber-900 ring-1 ring-[#F59E0B]"
                : "text-[#334155]"
            }`}
          >
            <Hand className="h-3.5 w-3.5" aria-hidden />
            {manualEmphasize ? "Mic lỗi — chấm tay" : "Chấm tay"}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={manualDisabled}
              onClick={onManualPass}
              className={`btn-3d sq-ui inline-flex min-h-12 min-w-[4.5rem] items-center justify-center gap-1.5 rounded-xl border-emerald-800 bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2 text-base font-extrabold text-white shadow-md disabled:opacity-45 ${
                manualEmphasize ? "ring-2 ring-[#FBBF24]" : ""
              }`}
            >
              <Check className="h-4 w-4" aria-hidden />
              Đạt
            </button>
            <button
              type="button"
              disabled={manualDisabled}
              onClick={onManualFail}
              className={`btn-3d sq-ui inline-flex min-h-12 min-w-[6.25rem] items-center justify-center gap-1.5 rounded-xl border-red-900 bg-gradient-to-b from-[#E11D48] to-[#D32F2F] px-4 py-2 text-base font-extrabold text-white shadow-md disabled:opacity-45 ${
                manualEmphasize ? "ring-2 ring-[#FBBF24]" : ""
              }`}
            >
              <X className="h-4 w-4" aria-hidden />
              Chưa đạt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
