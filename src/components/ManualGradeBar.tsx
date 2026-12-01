"use client";

import { Button } from "@/components/ui/Button";

type Props = {
  onPass: () => void;
  onFail: () => void;
  disabled?: boolean;
  /** Highlight after 2nd mic failure */
  emphasize?: boolean;
};

/** Always-available fallback when mic / Web Speech fails. */
export function ManualGradeBar({
  onPass,
  onFail,
  disabled,
  emphasize = false,
}: Props) {
  return (
    <div
      className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 z-40 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6 ${
        emphasize ? "animate-sq-blink" : ""
      }`}
    >
      <p
        className={`rounded-full px-3 py-1 text-xs font-bold shadow ${
          emphasize
            ? "bg-accent text-white ring-2 ring-amber-300"
            : "bg-white/90 font-semibold text-ink/60"
        }`}
      >
        {emphasize ? "⚠ Tự chấm dự phòng (mic lỗi ×2)" : "Tự chấm (mic lỗi)"}
      </p>
      <div className="flex gap-2">
        <Button
          size="md"
          variant="success"
          disabled={disabled}
          onClick={onPass}
        >
          Đạt
        </Button>
        <Button
          size="md"
          variant="danger"
          disabled={disabled}
          onClick={onFail}
        >
          Chưa đạt
        </Button>
      </div>
    </div>
  );
}
