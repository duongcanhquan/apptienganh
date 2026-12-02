"use client";

import { Home } from "lucide-react";
import { useCallback, useEffect } from "react";
import { ScreenShell } from "@/components/ScreenShell";
import { TopBar } from "@/components/TopBar";
import { ConfirmHomeModal, Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { T1ListenRepeat } from "@/components/templates/T1ListenRepeat";
import { T2FillWord } from "@/components/templates/T2FillWord";
import { T3TalkRetry } from "@/components/templates/T3TalkRetry";
import { useGame } from "@/context/GameContext";
import { useMicLevel } from "@/hooks/useMicLevel";
import { preloadNextInQueue } from "@/lib/performanceAndHardware";
import type { ScoreOutcome } from "@/lib/roundScoring";

export function M4Question() {
  const {
    currentRound,
    questionIndex,
    currentScore,
    currentQuestion,
    roundQuestions,
    attempt,
    setAttempt,
    setLyon,
    lyonMood,
    lyonSpeech,
    showHomeConfirm,
    requestHome,
    cancelHome,
    confirmHome,
    submitQuestionResult,
    shields,
    comboStreak,
    feverMode,
    openGuide,
    showGuide,
    closeGuide,
    practiceLocale,
    screen,
  } = useGame();

  const listening = lyonMood === "listening";
  const audioLevel = useMicLevel(listening);

  useEffect(() => {
    preloadNextInQueue(roundQuestions, questionIndex, practiceLocale);
  }, [roundQuestions, questionIndex, practiceLocale]);

  const handleComplete = useCallback(
    (outcome: ScoreOutcome) => {
      const quality = outcome.matchQuality;
      setLyon(
        outcome.passed
          ? "celebrate"
          : quality === "uncertain"
            ? "thinking"
            : "encourage",
        outcome.feedback,
      );
      submitQuestionResult({
        score: outcome.score,
        maxScore: outcome.maxScore,
        stars: outcome.stars,
        attempt: outcome.attemptUsed ?? attempt,
        heardText: outcome.heardText,
        feedback: outcome.feedback,
        wrongWords: outcome.weakWords,
        step1Score: outcome.step1Score,
        step3Score: outcome.step3Score,
        weakWords: outcome.weakWords,
        correctedSentence: outcome.correctedSentence,
        userTranscript: outcome.userTranscript,
        videoUrl: outcome.videoUrl,
        answerDurationMs: outcome.answerDurationMs,
        audioEnriching: outcome.audioEnriching,
        pronunciationErrors: outcome.pronunciationErrors,
        intonationScore: outcome.intonationScore,
        fluencyWpm: outcome.fluencyWpm,
        matchPercent: outcome.matchPercent,
        asrConfidence: outcome.asrConfidence,
        matchQuality: outcome.matchQuality,
        passed: outcome.passed,
        expressionLadder: outcome.expressionLadder,
      });
    },
    [attempt, setLyon, submitQuestionResult],
  );

  const handleListening = useCallback(
    (isListening: boolean) => {
      if (isListening) {
        setLyon("listening", "Suỵt… Lyon đang vểnh tai nghe bạn nè.");
      } else if (screen === "M4") {
        // Don't clobber celebrate/encourage after submit moves to M5.
        setLyon("idle", "Nhìn câu mẫu, hít sâu, rồi bấm mic khi sẵn sàng.");
      }
    },
    [setLyon, screen],
  );

  if (!currentQuestion) {
    return (
      <ScreenShell>
        <div className="sq-bento-card flex flex-col items-center gap-4 p-6 text-center">
          <p className="font-display text-lg font-bold text-[#1E4FA3]">
            Không có câu hỏi trong chương này
          </p>
          <p className="text-sm text-[#64748B]">
            Bộ lọc quá chặt hoặc kho câu đã dùng hết. Hãy thoát về sảnh và chọn
            lại chuyên ngành / độ khó.
          </p>
          <Button onClick={requestHome}>
            <Home className="h-4 w-4" aria-hidden />
            Về sảnh
          </Button>
        </div>
        <ConfirmHomeModal
          open={showHomeConfirm}
          onCancel={cancelHome}
          onConfirm={confirmHome}
        />
      </ScreenShell>
    );
  }

  const act = currentQuestion.act;
  const lyonProps = {
    state: lyonMood,
    message: lyonSpeech,
    audioLevel,
    fever: feverMode,
  };

  return (
    <ScreenShell className="!gap-0 md:!py-3">
      <TopBar
        round={currentRound}
        questionIndex={questionIndex}
        score={currentScore}
        shields={shields}
        combo={comboStreak}
        fever={feverMode}
        onExit={requestHome}
        onHelp={openGuide}
      />

      <div
        className={`mt-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[24px] border border-slate-200/80 bg-white/70 shadow-xl shadow-blue-900/5 backdrop-blur-sm md:mt-2.5 ${
          feverMode ? "fever-frame ring-2 ring-amber-300/80" : ""
        }`}
      >
        {act === 1 || act === 2 ? (
          <T1ListenRepeat
            key={currentQuestion.id}
            question={currentQuestion}
            attempt={attempt}
            onAttemptChange={setAttempt}
            onComplete={handleComplete}
            onListeningChange={handleListening}
            lyon={lyonProps}
          />
        ) : null}

        {act === 3 ? (
          <T2FillWord
            key={currentQuestion.id}
            question={currentQuestion}
            attempt={attempt}
            onAttemptChange={setAttempt}
            onComplete={handleComplete}
            onListeningChange={handleListening}
            lyon={lyonProps}
          />
        ) : null}

        {act === 4 ? (
          <T3TalkRetry
            key={currentQuestion.id}
            question={currentQuestion}
            onComplete={handleComplete}
            onListeningChange={handleListening}
            onLyonMessage={(mood, message) => setLyon(mood, message)}
            lyon={lyonProps}
          />
        ) : null}
      </div>

      <ConfirmHomeModal
        open={showHomeConfirm}
        onCancel={cancelHome}
        onConfirm={confirmHome}
      />

      <Modal
        open={showGuide}
        title="Hướng dẫn nhanh"
        onClose={closeGuide}
        actions={
          <Button onClick={closeGuide} className="w-full sm:w-auto">
            Đã hiểu
          </Button>
        }
      >
        <ul className="list-disc space-y-1.5 pl-5 text-left text-sm text-[#475569]">
          <li>Nghe mẫu → bấm mic đỏ → nói rõ ràng.</li>
          <li>Slow-Mo / Bí kíp / Đổi câu: mỗi loại 1 lần/phiên.</li>
          <li>Lyon chấm máy theo độ khớp — đọc sai sẽ được động viên, đọc chuẩn mới qua câu.</li>
          <li>3 trái tim = Khiên Tự Tin; Combo ≥3 bật Fever Mode.</li>
        </ul>
      </Modal>
    </ScreenShell>
  );
}
