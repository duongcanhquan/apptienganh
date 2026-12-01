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
        <div className="mb-1 text-center text-[10px] font-medium text-[#64748B]">
          {status}
        </div>
      ) : null}
      <div className="mx-auto flex max-w-md items-end justify-center gap-5 sm:gap-8">
        <MicButton
          listening={listening}
          disabled={micDisabled}
          onClick={withUnlock(onMic)}
          label={micLabel}
        />

        <div className="mb-1 flex flex-col items-center gap-1">
          {manualEmphasize ? (
            <p className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-[#F59E0B]">
              Mic lỗi — tự chấm
            </p>
          ) : (
            <p className="text-[10px] font-semibold text-[#94A3B8]">Đạt / Chưa</p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={manualDisabled}
              onClick={onManualPass}
              className={`btn-3d min-h-11 min-w-[3.25rem] rounded-xl border-emerald-800 bg-gradient-to-b from-emerald-400 to-emerald-600 px-3.5 py-2 text-sm font-bold text-white shadow-sm disabled:opacity-45 ${
                manualEmphasize ? "ring-2 ring-[#FBBF24]" : ""
              }`}
            >
              Đạt
            </button>
            <button
              type="button"
              disabled={manualDisabled}
              onClick={onManualFail}
              className={`btn-3d min-h-11 min-w-[3.25rem] rounded-xl border-red-900 bg-gradient-to-b from-[#E11D48] to-[#D32F2F] px-3.5 py-2 text-sm font-bold text-white shadow-sm disabled:opacity-45 ${
                manualEmphasize ? "ring-2 ring-[#FBBF24]" : ""
              }`}
            >
              Chưa
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
