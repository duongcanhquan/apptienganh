"use client";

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
  const btn =
    "btn-3d rounded-xl border px-2.5 py-2 text-left text-xs font-semibold shadow transition disabled:cursor-not-allowed disabled:opacity-35 md:text-sm";

  return (
    <div className="grid grid-cols-3 gap-2">
      <button
        type="button"
        disabled={disabled || !slowMo}
        onClick={onSlowMo}
        className={`${btn} border-sky-700 bg-gradient-to-b from-sky-400 to-sky-600 text-white`}
      >
        <span className="block font-display text-[11px] uppercase tracking-wide">
          Slow-Mo
        </span>
        <span className="opacity-90">0.65x mẫu</span>
      </button>
      <button
        type="button"
        disabled={disabled || !tip}
        onClick={onTip}
        className={`${btn} border-amber-700 bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950`}
      >
        <span className="block font-display text-[11px] uppercase tracking-wide">
          Bí kíp Lyon
        </span>
        <span className="opacity-90">Lật thẻ 3D</span>
      </button>
      <button
        type="button"
        disabled={disabled || !swap}
        onClick={onSwap}
        className={`${btn} border-rose-800 bg-gradient-to-b from-rose-400 to-rose-600 text-white`}
      >
        <span className="block font-display text-[11px] uppercase tracking-wide">
          Đổi câu
        </span>
        <span className="opacity-90">1 lần/phiên</span>
      </button>
    </div>
  );
}
