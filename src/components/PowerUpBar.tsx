"use client";

import { LifeBuoy, Lightbulb, RefreshCw, Turtle } from "lucide-react";

type Props = {
  slowMo: boolean;
  tip: boolean;
  swap: boolean;
  onSlowMo: () => void;
  onTip: () => void;
  onSwap: () => void;
  disabled?: boolean;
};

export function PowerUpBar({
  slowMo,
  tip,
  swap,
  onSlowMo,
  onTip,
  onSwap,
  disabled,
}: Props) {
  const pill = (available: boolean) =>
    `inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-bold transition md:text-[11px] ${
      available
        ? "border-slate-200 bg-white text-[#0B1220] shadow-sm hover:border-[#93C5FD] hover:bg-[#E8F1FF]"
        : "cursor-not-allowed border-slate-100 bg-slate-50 text-[#94A3B8] opacity-40"
    }`;

  return (
    <div className="flex flex-wrap items-center justify-center gap-1 md:justify-start md:gap-1.5">
      <span className="sq-ui mr-0.5 hidden items-center gap-1 text-xs font-extrabold text-[#334155] sm:inline-flex">
        <LifeBuoy className="h-3.5 w-3.5 text-[#1E4FA3]" aria-hidden />
        Trợ giúp
      </span>
      <button
        type="button"
        disabled={disabled || !slowMo}
        onClick={onSlowMo}
        className={pill(slowMo && !disabled)}
        title="Slow-Mo 0.65x"
      >
        <Turtle className="h-3.5 w-3.5 text-sky-600" />
        Slow-Mo 0.65x
        <span className="rounded-full bg-slate-100 px-1.5 text-[10px] text-[#64748B]">
          {slowMo ? "1" : "0"}
        </span>
      </button>
      <button
        type="button"
        disabled={disabled || !tip}
        onClick={onTip}
        className={pill(tip && !disabled)}
        title="Bí kíp Lyon"
      >
        <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
        Bí kíp Lyon
        <span className="rounded-full bg-slate-100 px-1.5 text-[10px] text-[#64748B]">
          {tip ? "1" : "0"}
        </span>
      </button>
      <button
        type="button"
        disabled={disabled || !swap}
        onClick={onSwap}
        className={pill(swap && !disabled)}
        title="Đổi câu"
      >
        <RefreshCw className="h-3.5 w-3.5 text-rose-500" />
        Đổi câu
        <span className="rounded-full bg-slate-100 px-1.5 text-[10px] text-[#64748B]">
          {swap ? "1" : "0"}
        </span>
      </button>
    </div>
  );
}
