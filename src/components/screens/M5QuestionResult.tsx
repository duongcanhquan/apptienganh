"use client";

import confetti from "canvas-confetti";
import { Check, Ear, Lightbulb, ListOrdered, Volume2, X, HelpCircle, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { FeedbackStars } from "@/components/FeedbackStars";
import { HighlightedTranscript } from "@/components/HighlightedTranscript";
import { LyonMascot } from "@/components/LyonMascot";
import { ScreenShell } from "@/components/ScreenShell";
import { TopBar } from "@/components/TopBar";
import { Button } from "@/components/ui/Button";
import { GameCard } from "@/components/ui/GameCard";
import { ConfirmHomeModal } from "@/components/ui/Modal";
import { useGame } from "@/context/GameContext";
import {
  AUTO_PASS_PERCENT,
  matchQuality as gradeMatchQuality,
  qualityLabelVi,
  type MatchQuality,
} from "@/lib/roundScoring";
import { playText } from "@/lib/tts";

function qualityTone(quality: MatchQuality): {
  badge: string;
  glow: "correct" | "near" | "uncertain" | "wrong";
  title: string;
  Icon: typeof Check;
} {
  switch (quality) {
    case "correct":
      return {
        badge: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200",
        glow: "correct",
        title: "Chuẩn rồi!",
        Icon: Check,
      };
    case "near_miss":
      return {
        badge: "bg-amber-50 text-amber-900 ring-1 ring-amber-200",
        glow: "near",
        title: "Suýt rồi!",
        Icon: Sparkles,
      };
    case "uncertain":
      return {
        badge: "bg-sky-50 text-sky-900 ring-1 ring-sky-200",
        glow: "uncertain",
        title: "Chưa nghe rõ",
        Icon: HelpCircle,
      };
    default:
      return {
        badge: "bg-rose-50 text-rose-800 ring-1 ring-rose-200",
        glow: "wrong",
        title: "Chưa khớp",
        Icon: X,
      };
  }
}

export function M5QuestionResult() {
  const {
    currentRound,
    questionIndex,
    currentScore,
    currentQuestion,
    lastQuestionResult,
    lyonMood,
    lyonSpeech,
    showHomeConfirm,
    requestHome,
    cancelHome,
    confirmHome,
    continueAfterQuestion,
    shields,
    comboStreak,
    feverMode,
    practiceLocale,
  } = useGame();

  const [showVideo, setShowVideo] = useState(false);
  const stars = lastQuestionResult?.stars ?? 0;
  const isRound4 = currentRound === 4;
  const videoUrl = lastQuestionResult?.videoUrl;
  const matchPercent =
    lastQuestionResult?.matchPercent ??
    (lastQuestionResult?.maxScore
      ? Math.round(
          ((lastQuestionResult.score ?? 0) / lastQuestionResult.maxScore) * 100,
        )
      : 0);
  const quality: MatchQuality =
    lastQuestionResult?.matchQuality ??
    gradeMatchQuality(matchPercent, lastQuestionResult?.asrConfidence ?? 0);
  const passed =
    lastQuestionResult?.passed === true ||
    (lastQuestionResult?.passed !== false &&
      quality === "correct" &&
      matchPercent >= AUTO_PASS_PERCENT);
  const tone = qualityTone(quality);
  const tip =
    currentQuestion?.pronunciationTip ||
    currentQuestion?.grammarNote ||
    lastQuestionResult?.feedback ||
    null;
  const tipExample =
    currentQuestion?.longSentence ||
    currentQuestion?.sampleAnswer ||
    lastQuestionResult?.correctedSentence ||
    null;

  useEffect(() => {
    if (!passed || quality !== "correct") return;
    const burst = stars >= 3 ? 40 : stars >= 2 ? 24 : 14;
    const end = Date.now() + (stars >= 3 ? 900 : 550);
    const frame = () => {
      confetti({
        particleCount: burst,
        spread: stars >= 3 ? 72 : 52,
        startVelocity: 28,
        origin: { y: 0.55 },
        colors: ["#FBBF24", "#34D399", "#3B82F6", "#F43F5E"],
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  }, [passed, quality, stars, lastQuestionResult?.questionId]);

  useEffect(() => {
    // Only auto-advance on a genuine pass — give time to read near-miss coaching.
    if (!passed || quality !== "correct") return;
    const timer = window.setTimeout(() => continueAfterQuestion(), 1700);
    return () => window.clearTimeout(timer);
  }, [passed, quality, lastQuestionResult?.questionId, continueAfterQuestion]);

  return (
    <ScreenShell className="!gap-0">
      <TopBar
        round={currentRound}
        questionIndex={questionIndex}
        score={currentScore}
        shields={shields}
        combo={comboStreak}
        fever={feverMode}
        onExit={requestHome}
      />

      <div className="sq-desktop-fit mt-1 grid min-h-0 flex-1 grid-cols-1 gap-1.5 overflow-hidden lg:grid-cols-12 lg:gap-2">
        <aside className="sq-mobile-aside sq-desktop-aside flex min-h-0 flex-row items-center gap-2 overflow-hidden rounded-xl border border-sky-100 bg-gradient-to-br from-[#E8F1FF] via-white to-[#ECFDF5] p-2 shadow-sm lg:col-span-3 lg:max-h-none lg:flex-col lg:justify-center lg:gap-1.5 lg:p-2.5">
          <div className="flex flex-col items-center gap-1">
            <p
              className={`sq-ui inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold ${tone.badge}`}
            >
              <tone.Icon className="h-4 w-4" aria-hidden />
              {tone.title} · {matchPercent}%
            </p>
            <FeedbackStars count={stars} compact />
            <p
              className={`font-display text-xl font-black md:text-2xl ${
                passed ? "text-[#10B981]" : "text-[#64748B]"
              }`}
            >
              +{lastQuestionResult?.score ?? 0}
              <span className="text-xs font-bold text-[#94A3B8]">
                {" "}
                / {lastQuestionResult?.maxScore ?? 0}
              </span>
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#94A3B8]">
              {qualityLabelVi(quality)}
            </p>
          </div>
          <LyonMascot state={lyonMood} message={lyonSpeech} size="sm" />
          {(lastQuestionResult?.comboCount ?? 0) >= 3 && passed ? (
            <span className="rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-2.5 py-0.5 text-[10px] font-black text-white shadow">
              Combo x{lastQuestionResult?.comboCount}
              {(lastQuestionResult?.comboBonus ?? 0) > 0
                ? ` +${lastQuestionResult?.comboBonus}`
                : ""}
            </span>
          ) : null}
        </aside>

        <section className="flex min-h-0 flex-col overflow-hidden lg:col-span-9">
          <GameCard
            className="flex min-h-0 flex-1 flex-col overflow-hidden !p-2 text-left md:!p-3"
            glow={tone.glow}
            shake={quality === "wrong"}
          >
            <div className="sq-scroll min-h-0 flex-1 space-y-1 overflow-y-auto">
              <div>
                <p className="sq-ui inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E4FA3]">
                  <Ear className="h-4 w-4" aria-hidden />
                  Mình nghe được
                </p>
                {isRound4 && lastQuestionResult?.weakWords?.length ? (
                  <HighlightedTranscript
                    text={
                      lastQuestionResult.userTranscript ??
                      lastQuestionResult.heardText
                    }
                    weakWords={lastQuestionResult.weakWords}
                    className="mt-0.5 text-base font-bold text-[#0B1220] md:text-lg"
                  />
                ) : (
                  <p className="mt-0.5 text-base font-bold text-[#0B1220] md:text-lg">
                    {lastQuestionResult?.heardText ?? "—"}
                  </p>
                )}
              </div>

              {tip ? (
                <div className="rounded-xl bg-[#E8F1FF] px-2.5 py-2 ring-1 ring-[#BFDBFE]">
                  <p className="sq-ui inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E4FA3]">
                    <Lightbulb className="h-4 w-4" aria-hidden />
                    {quality === "correct" ? "Lyon khen" : "Thẻ Bí Kíp Sư Phạm"}
                  </p>
                  <p className="mt-0.5 text-sm leading-snug text-[#334155]">{tip}</p>
                  {tipExample && quality !== "correct" ? (
                    <p className="mt-1 text-[11px] text-[#64748B]">
                      VD:{" "}
                      <span className="font-semibold text-[#0B1220]">
                        {tipExample}
                      </span>
                    </p>
                  ) : null}
                </div>
              ) : null}

              {isRound4 && lastQuestionResult?.expressionLadder ? (
                <div className="space-y-1 rounded-xl bg-slate-50 p-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="sq-ui inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E4FA3]">
                      <ListOrdered className="h-4 w-4" aria-hidden />
                      Thang Diễn Đạt 3 Tầng
                    </p>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#1E4FA3] shadow-sm ring-1 ring-slate-200"
                      onClick={() =>
                        void playText(
                          lastQuestionResult.expressionLadder
                            ?.nativeProVersion ||
                            lastQuestionResult.correctedSentence ||
                            "",
                          { rate: 0.95, locale: practiceLocale },
                        )
                      }
                    >
                      <Volume2 className="h-3 w-3" />
                      Nghe mẫu
                    </button>
                  </div>
                  <p className="text-[11px] text-[#64748B] line-clamp-2">
                    <span className="font-bold text-[#94A3B8]">1 · </span>
                    {String(lastQuestionResult.expressionLadder.userSaid ?? "").replace(
                      /【|】/g,
                      "",
                    )}
                  </p>
                  <p className="text-[11px] font-semibold text-[#1E4FA3] line-clamp-2">
                    <span className="font-normal text-[#94A3B8]">2 · </span>
                    {lastQuestionResult.expressionLadder.grammarFixed}
                  </p>
                  <p className="text-[11px] font-semibold text-[#0B1220] line-clamp-2">
                    <span className="font-normal text-[#94A3B8]">3 · </span>
                    {lastQuestionResult.expressionLadder.nativeProVersion}
                  </p>
                </div>
              ) : isRound4 && lastQuestionResult?.correctedSentence ? (
                <p className="text-sm text-[#1E4FA3]">
                  Câu chỉnh sửa:{" "}
                  <span className="font-semibold">
                    {lastQuestionResult.correctedSentence}
                  </span>
                </p>
              ) : null}

              {lastQuestionResult?.audioEnriching ? (
                <p className="animate-sq-blink text-[11px] font-semibold text-[#1E4FA3]">
                  Lyon đang bổ sung chi tiết phát âm / ngữ điệu…
                </p>
              ) : null}
              {lastQuestionResult?.intonationScore != null ? (
                <p className="text-[11px] text-[#64748B]">
                  Ngữ điệu {lastQuestionResult.intonationScore}/100
                  {lastQuestionResult.fluencyWpm
                    ? ` · ~${lastQuestionResult.fluencyWpm} wpm`
                    : ""}
                </p>
              ) : null}

              {isRound4 && videoUrl ? (
                <div className="space-y-1">
                  <Button
                    size="md"
                    variant="secondary"
                    onClick={() => setShowVideo((v) => !v)}
                  >
                    {showVideo ? "Ẩn video" : "Xem lại video khẩu hình"}
                  </Button>
                  {showVideo ? (
                    <video
                      src={videoUrl}
                      controls
                      playsInline
                      className="max-h-28 w-full rounded-xl bg-black shadow"
                    />
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="mt-2 shrink-0 space-y-1">
              <Button onClick={continueAfterQuestion} className="w-full">
                {passed ? "Câu tiếp theo →" : "Tiếp tục →"}
              </Button>
              {passed ? (
                <p className="sq-ui text-center text-xs font-bold text-[#64748B]">
                  Đọc chuẩn — tự sang câu sau
                </p>
              ) : (
                <p className="sq-ui text-center text-xs font-bold text-[#64748B]">
                  Đọc tip của Lyon rồi bấm tiếp tục
                </p>
              )}
            </div>
          </GameCard>
        </section>
      </div>

      <ConfirmHomeModal
        open={showHomeConfirm}
        onCancel={cancelHome}
        onConfirm={confirmHome}
      />
    </ScreenShell>
  );
}
