"use client";

import { FeedbackStars } from "@/components/FeedbackStars";
import { LyonMascot } from "@/components/LyonMascot";
import { ScreenShell } from "@/components/ScreenShell";
import { Button } from "@/components/ui/Button";
import { GameCard } from "@/components/ui/GameCard";
import { useGame } from "@/context/GameContext";
import { ROUND_LEVEL, ROUND_MAX } from "@/lib/scoring";

export function M6RoundResult() {
  const {
    currentRound,
    roundScore,
    continueAfterRound,
    stopAfterRound,
    lyonMood,
    lyonSpeech,
  } = useGame();

  const max = ROUND_MAX[currentRound];
  const stars = Math.max(
    0,
    Math.min(3, Math.round((roundScore / max) * 3)),
  ) as 0 | 1 | 2 | 3;
  const isLast = currentRound >= 4;

  return (
    <ScreenShell>
      <div className="sq-scroll flex min-h-0 flex-1 flex-col items-center justify-center gap-5 text-center">
        <GameCard className="w-full max-w-xl !bg-gradient-to-br !from-brand !to-brand-bright text-white">
          <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-white/70">
            Chương {currentRound} · {ROUND_LEVEL[currentRound]}
          </p>
          <h2 className="font-display mt-2 text-3xl font-black md:text-5xl">
            Kết thúc chương
          </h2>
        </GameCard>

        <FeedbackStars count={stars} />

        <p className="font-display text-3xl font-black text-brand md:text-4xl">
          {roundScore}
          <span className="text-xl text-ink/40"> / {max}</span>
        </p>

        <LyonMascot state={lyonMood} message={lyonSpeech} />

        {!isLast ? (
          <p className="max-w-md text-sm text-ink/60">
            Chơi tiếp để mở màn chọn thẻ năng lực Roguelike (1 trong 3 lá bài).
          </p>
        ) : null}

        <div className="flex flex-wrap justify-center gap-3">
          {isLast ? (
            <Button onClick={stopAfterRound}>Xem tổng kết</Button>
          ) : (
            <>
              <Button onClick={continueAfterRound}>▶ Chọn Boon &amp; chơi tiếp</Button>
              <Button variant="secondary" onClick={stopAfterRound}>
                ■ Dừng lại
              </Button>
            </>
          )}
        </div>
      </div>
    </ScreenShell>
  );
}
