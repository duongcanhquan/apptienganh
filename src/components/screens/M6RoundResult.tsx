"use client";

import { Flag, Trophy } from "lucide-react";
import { VietMyLogo } from "@/components/BrandLogos";
import { FeedbackStars } from "@/components/FeedbackStars";
import { LyonMascot } from "@/components/LyonMascot";
import { ScreenShell } from "@/components/ScreenShell";
import { Button } from "@/components/ui/Button";
import { useGame } from "@/context/GameContext";
import { ROUND_LEVEL, ROUND_MAX } from "@/lib/scoring";
import { ACT_META } from "@/types/game";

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
  const nextRound = Math.min(4, currentRound + 1);
  const meta = ACT_META[currentRound];

  return (
    <ScreenShell>
      <div className="mb-1 flex h-14 shrink-0 items-center">
        <VietMyLogo size="sm" className="!h-12" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden">
        <div className="sq-bento-card sq-desktop-fit flex w-full max-w-3xl flex-col overflow-hidden p-2.5 md:flex-row md:items-center md:gap-4 md:p-4">
          <div className="flex shrink-0 flex-col items-center gap-1.5 md:w-[36%]">
            <FeedbackStars count={stars} compact />
            <LyonMascot
              state={lyonMood === "idle" ? "celebrate" : lyonMood}
              message={lyonSpeech}
              size="md"
            />
          </div>

          <div className="mt-1.5 flex min-w-0 flex-1 flex-col items-center text-center md:mt-0 md:items-start md:text-left">
            <div className="w-full rounded-xl bg-gradient-to-r from-[#123A7A] via-[#1E4FA3] to-[#2B6CB0] px-3 py-2 text-white shadow-md">
              <p className="sq-ui inline-flex items-center gap-1.5 text-sm font-extrabold text-white/90">
                <Flag className="h-4 w-4" aria-hidden />
                Chương {currentRound} · {ROUND_LEVEL[currentRound]}
              </p>
              <h2 className="font-display mt-0.5 inline-flex items-center gap-2 text-lg font-extrabold md:text-xl">
                <Trophy className="h-5 w-5 text-[#FBBF24]" aria-hidden />
                {meta.name} hoàn thành!
              </h2>
            </div>

            <p className="font-display mt-2 text-2xl font-black text-[#1E4FA3] md:text-3xl">
              {roundScore}
              <span className="text-base text-[#94A3B8]"> / {max}</span>
            </p>

            {!isLast ? (
              <p className="mt-1 max-w-sm text-xs text-[#64748B]">
                Tiếp theo mở thẻ năng lực Roguelike, rồi vào Chương {nextRound}.
              </p>
            ) : (
              <p className="mt-1 max-w-sm text-xs text-[#64748B]">
                Bạn đã hoàn thành 4 chương — xem phiếu đánh giá tổng kết.
              </p>
            )}

            <div className="mt-2.5 flex w-full flex-col gap-2 sm:flex-row">
              {isLast ? (
                <Button onClick={stopAfterRound} className="min-w-44">
                  Xem Phiếu Điểm →
                </Button>
              ) : (
                <>
                  <Button onClick={continueAfterRound} className="min-w-44">
                    Tiếp tục Chương {nextRound} →
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={stopAfterRound}
                    className="min-w-40 border-slate-300 bg-white text-[#475569]"
                  >
                    Dừng &amp; Xem Phiếu
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </ScreenShell>
  );
}
