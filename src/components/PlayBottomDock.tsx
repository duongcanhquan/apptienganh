"use client";

import { Volume2 } from "lucide-react";
import type { ReactNode } from "react";
import { MicButton } from "@/components/MicButton";
import { unlockAllMediaPlayback, unlockMediaSync } from "@/lib/mobileMedia";

type Props = {
  onListen: () => void;
  listenDisabled?: boolean;
  listenLabel?: string;
  onListenSentence?: () => void;
  listenSentenceLabel?: string;
  samplePlaying?: boolean;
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

/** Bottom dock: Nghe · Mic · Đạt/Chưa */
export function PlayBottomDock({
  onListen,
  listenDisabled,
  listenLabel = "Nghe",
  onListenSentence,
  listenSentenceLabel = "Câu",
  samplePlaying = false,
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
    <div className="relative z-20 shrink-0 border-t border-sky-100/80 bg-gradient-to-t from-white via-white/95 to-white/80 px-2 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1 backdrop-blur-md md:px-3">
      {status ? (
        <div className="mb-0.5 text-center text-[10px] font-medium text-[#64748B]">
          {status}
        </div>
      ) : null}
      <div className="mx-auto grid max-w-3xl grid-cols-[1fr_auto_1fr] items-end gap-2 md:gap-3">
        <div className="flex flex-col items-end gap-1">
          <button
            type="button"
            disabled={listenDisabled}
            onClick={withUnlock(onListen)}
            className="btn-3d inline-flex min-h-10 items-center gap-1.5 rounded-xl border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#1E4FA3] shadow-sm disabled:opacity-45"
          >
            <Volume2
              className={`h-4 w-4 ${samplePlaying ? "animate-sq-blink text-[#F59E0B]" : ""}`}
            />
            {listenLabel}
          </button>
          {onListenSentence ? (
            <button
              type="button"
              disabled={listenDisabled}
              onClick={withUnlock(onListenSentence)}
              className="btn-3d inline-flex min-h-9 items-center gap-1 rounded-xl border-[#BFDBFE] bg-[#E8F1FF] px-2.5 py-1 text-[11px] font-bold text-[#1E4FA3] shadow-sm disabled:opacity-45"
            >
              <Volume2 className="h-3.5 w-3.5" />
              {listenSentenceLabel}
            </button>
          ) : null}
        </div>

        <MicButton
          listening={listening}
          disabled={micDisabled}
          onClick={withUnlock(onMic)}
          label={micLabel}
        />

        <div className="flex flex-col items-start gap-1">
          {manualEmphasize ? (
            <p className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-[#F59E0B]">
              Mic lỗi — tự chấm
            </p>
          ) : (
            <p className="px-1 text-[10px] font-semibold text-[#94A3B8]">Đạt / Chưa</p>
          )}
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={manualDisabled}
              onClick={onManualPass}
              className={`btn-3d min-h-10 rounded-xl border-emerald-800 bg-gradient-to-b from-emerald-400 to-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm disabled:opacity-45 ${
                manualEmphasize ? "ring-2 ring-[#FBBF24]" : ""
              }`}
            >
              Đạt
            </button>
            <button
              type="button"
              disabled={manualDisabled}
              onClick={onManualFail}
              className={`btn-3d min-h-10 rounded-xl border-red-900 bg-gradient-to-b from-[#E11D48] to-[#D32F2F] px-3 py-1.5 text-xs font-bold text-white shadow-sm disabled:opacity-45 ${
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
