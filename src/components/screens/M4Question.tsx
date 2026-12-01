"use client";

import { useCallback, useEffect } from "react";
import { LyonMascot } from "@/components/LyonMascot";
import { ScreenShell, Panel } from "@/components/ScreenShell";
import { TopBar } from "@/components/TopBar";
import { ConfirmHomeModal } from "@/components/ui/Modal";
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
  } = useGame();

  const listening = lyonMood === "listening";
  const audioLevel = useMicLevel(listening);

  useEffect(() => {
    preloadNextInQueue(roundQuestions, questionIndex);
  }, [roundQuestions, questionIndex]);

  const handleComplete = useCallback(
    (outcome: ScoreOutcome) => {
      setLyon(
        outcome.score > 0 ? "happy" : "encourage",
        outcome.feedback,
      );
      submitQuestionResult({
        score: outcome.score,
        maxScore: outcome.maxScore,
        stars: outcome.stars,
        attempt,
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
        expressionLadder: outcome.expressionLadder,
      });
    },
    [attempt, setLyon, submitQuestionResult],
  );

  const handleListening = useCallback(
    (isListening: boolean) => {
      if (isListening) setLyon("listening", "Lyon đang nghe bạn…");
    },
    [setLyon],
  );

  if (!currentQuestion) {
    return (
      <ScreenShell>
        <Panel>Không có câu hỏi.</Panel>
      </ScreenShell>
    );
  }

  const act = currentQuestion.act;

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

      <Panel
        className={`sq-scroll mt-3 flex min-h-0 flex-1 flex-col gap-4 ${
          feverMode ? "rounded-[1.75rem] ring-4 ring-amber-300/80" : ""
        } ${act === 4 ? "!bg-[#0B1226]/90 text-white" : ""}`}
      >
        <LyonMascot
          state={lyonMood}
          message={lyonSpeech}
          size="sm"
          audioLevel={audioLevel}
          fever={feverMode}
        />

        {act === 1 || act === 2 ? (
          <T1ListenRepeat
            key={currentQuestion.id}
            question={currentQuestion}
            attempt={attempt}
            onAttemptChange={setAttempt}
            onComplete={handleComplete}
            onListeningChange={handleListening}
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
          />
        ) : null}

        {act === 4 ? (
          <T3TalkRetry
            key={currentQuestion.id}
            question={currentQuestion}
            onComplete={handleComplete}
            onListeningChange={handleListening}
            onLyonMessage={(mood, message) => setLyon(mood, message)}
          />
        ) : null}
      </Panel>

      <ConfirmHomeModal
        open={showHomeConfirm}
        onCancel={cancelHome}
        onConfirm={confirmHome}
      />
    </ScreenShell>
  );
}
