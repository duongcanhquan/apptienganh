"use client";

import { VietMyLogo } from "@/components/BrandLogos";
import { LyonMascot } from "@/components/LyonMascot";
import { ScreenShell, Panel } from "@/components/ScreenShell";
import { Button } from "@/components/ui/Button";
import { useGame } from "@/context/GameContext";
import { ACT_META } from "@/types/game";

export function M3RoundIntro() {
  const {
    currentRound,
    beginRound,
    picking,
    lyonMood,
    lyonSpeech,
    requestHome,
    mode,
    level,
    topic,
  } = useGame();

  const meta = ACT_META[currentRound];

  return (
    <ScreenShell>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <VietMyLogo size="xs" className="!h-8 shadow-sm" />
          <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-brand">
            Chương {currentRound}/4
          </p>
        </div>
        <button
          type="button"
          onClick={requestHome}
          className="rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-brand"
        >
          Thoát
        </button>
      </div>

      <Panel className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 text-center">
        <LyonMascot state={lyonMood} message={lyonSpeech} size="md" />
        <div>
          <h2 className="font-display text-3xl font-black text-brand md:text-4xl">
            {meta.name}
          </h2>
          <p className="mt-2 text-sm text-ink/60 md:text-base">
            4 câu · tối đa {meta.max} điểm · trục{" "}
            <strong className="text-brand">{meta.skill}</strong>
          </p>
          <p className="mt-1 text-xs text-ink/45">
            {topic} · {level} · {mode}
          </p>
        </div>
        <Button
          onClick={beginRound}
          disabled={picking}
          className="min-w-52"
        >
          {picking ? "Đang chọn đề…" : "Vào trận"}
        </Button>
      </Panel>
    </ScreenShell>
  );
}
