"use client";

import confetti from "canvas-confetti";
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

export function M5QuestionResult() {
  const {
    currentRound,
    questionIndex,
    currentScore,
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
  } = useGame();

  const [showVideo, setShowVideo] = useState(false);
  const stars = lastQuestionResult?.stars ?? 0;
  const isRound4 = currentRound === 4;
  const videoUrl = lastQuestionResult?.videoUrl;
  const passed = (lastQuestionResult?.score ?? 0) > 0;

  useEffect(() => {
    if (!passed) return;
    const end = Date.now() + 700;
    const frame = () => {
      confetti({
        particleCount: 28,
        spread: 62,
        startVelocity: 28,
        origin: { y: 0.55 },
        colors: ["#FBBF24", "#34D399", "#3B82F6", "#F43F5E"],
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  }, [passed, lastQuestionResult?.questionId]);

  return (
    <ScreenShell>
      <TopBar
        round={currentRound}
        questionIndex={questionIndex}
        score={currentScore}
        shields={shields}
        combo={comboStreak}
        fever={feverMode}
        onExit={requestHome}
      />

      <div className="sq-scroll mt-3 flex min-h-0 flex-1 flex-col items-center justify-center gap-4 text-center">
        <FeedbackStars count={stars} />

        <LyonMascot state={lyonMood} message={lyonSpeech} size="md" />

        <GameCard
          className="w-full max-w-xl text-left"
          glow={passed ? "correct" : "wrong"}
          shake={!passed}
        >
          <p className="font-display text-xs font-bold uppercase tracking-wide text-brand">
            Mình nghe được
          </p>
          {isRound4 && lastQuestionResult?.weakWords?.length ? (
            <HighlightedTranscript
              text={
                lastQuestionResult.userTranscript ??
                lastQuestionResult.heardText
              }
              weakWords={lastQuestionResult.weakWords}
              className="mt-2 text-2xl font-bold text-ink"
            />
          ) : (
            <p className="mt-2 text-2xl font-bold text-ink">
              {lastQuestionResult?.heardText ?? "—"}
            </p>
          )}

          {isRound4 && lastQuestionResult?.expressionLadder ? (
            <div className="mt-3 space-y-2 rounded-2xl bg-brand-soft/60 p-3 text-sm">
              <p className="font-display text-[11px] font-bold uppercase tracking-wider text-brand">
                Expression Ladder
              </p>
              <p>
                <span className="text-ink/45">1 · </span>
                {lastQuestionResult.expressionLadder.userSaid.replace(
                  /【|】/g,
                  "",
                )}
              </p>
              <p className="font-semibold text-brand">
                <span className="font-normal text-ink/45">2 · </span>
                {lastQuestionResult.expressionLadder.grammarFixed}
              </p>
              <p className="font-semibold text-ink">
                <span className="font-normal text-ink/45">3 · </span>
                {lastQuestionResult.expressionLadder.nativeProVersion}
              </p>
              {lastQuestionResult.expressionLadder.nativeWhy ? (
                <p className="text-xs text-ink/55">
                  {lastQuestionResult.expressionLadder.nativeWhy}
                </p>
              ) : null}
            </div>
          ) : isRound4 && lastQuestionResult?.correctedSentence ? (
            <p className="mt-3 text-base text-brand">
              Câu chỉnh sửa:{" "}
              <span className="font-semibold">
                {lastQuestionResult.correctedSentence}
              </span>
            </p>
          ) : null}

          {lastQuestionResult?.audioEnriching ? (
            <p className="mt-2 animate-sq-blink text-xs font-semibold text-brand">
              Lyon đang bổ sung chi tiết phát âm / ngữ điệu…
            </p>
          ) : null}
          {lastQuestionResult?.intonationScore != null ? (
            <p className="mt-2 text-sm text-ink/60">
              Ngữ điệu {lastQuestionResult.intonationScore}/100
              {lastQuestionResult.fluencyWpm
                ? ` · ~${lastQuestionResult.fluencyWpm} wpm`
                : ""}
            </p>
          ) : null}
          {lastQuestionResult?.pronunciationErrors?.length ? (
            <p className="mt-1 text-sm text-accent">
              Âm vị: {lastQuestionResult.pronunciationErrors.join(", ")}
            </p>
          ) : null}

          {isRound4 &&
          (lastQuestionResult?.step1Score != null ||
            lastQuestionResult?.step3Score != null) ? (
            <p className="mt-2 text-sm text-ink/60">
              Bước 1: {lastQuestionResult.step1Score ?? 0}/25 · Bước 3:{" "}
              {lastQuestionResult.step3Score ?? 0}/15
            </p>
          ) : null}

          <p className="font-display mt-3 text-2xl font-black text-correct">
            +{lastQuestionResult?.score ?? 0}
            <span className="text-base font-bold text-ink/40">
              {" "}
              / {lastQuestionResult?.maxScore ?? 0}
            </span>
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {(lastQuestionResult?.comboCount ?? 0) >= 3 ? (
              <span className="rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-3 py-1 text-sm font-black text-white shadow">
                Combo x{lastQuestionResult?.comboCount} 🔥 +
                {lastQuestionResult?.comboBonus ?? 5}
              </span>
            ) : null}
            {lastQuestionResult?.baseScore != null &&
            lastQuestionResult.comboBonus ? (
              <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand">
                Gốc {lastQuestionResult.baseScore}
              </span>
            ) : null}
          </div>
        </GameCard>

        {isRound4 && videoUrl ? (
          <div className="flex w-full max-w-xl flex-col items-center gap-3">
            <Button
              size="md"
              variant="secondary"
              onClick={() => setShowVideo((v) => !v)}
            >
              {showVideo ? "Ẩn video" : "Xem lại video vừa quay"}
            </Button>
            {showVideo ? (
              <video
                src={videoUrl}
                controls
                playsInline
                className="max-h-56 w-full rounded-3xl bg-black shadow-lg"
              />
            ) : null}
          </div>
        ) : null}

        <Button onClick={continueAfterQuestion}>Tiếp</Button>
      </div>

      <ConfirmHomeModal
        open={showHomeConfirm}
        onCancel={cancelHome}
        onConfirm={confirmHome}
      />
    </ScreenShell>
  );
}
