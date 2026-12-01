"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FlipTipCard } from "@/components/FlipTipCard";
import { HeardBanner } from "@/components/HeardBanner";
import { HoldItOverlay } from "@/components/HoldItOverlay";
import { LivePromptHighlight } from "@/components/LivePromptHighlight";
import { ManualGradeBar } from "@/components/ManualGradeBar";
import { MicButton } from "@/components/MicButton";
import { PitchWaveVisualizer } from "@/components/PitchWaveVisualizer";
import { PowerUpBar } from "@/components/PowerUpBar";
import { SyllableBubbles } from "@/components/SyllableBubbles";
import { ThoughtChunkPractice } from "@/components/ThoughtChunkPractice";
import { Button } from "@/components/ui/Button";
import { GameCard } from "@/components/ui/GameCard";
import { useGame } from "@/context/GameContext";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { MicRecorder } from "@/lib/micRecorder";
import { stopMediaStream } from "@/lib/performanceAndHardware";
import { evaluateAudioClip } from "@/lib/recordAudio";
import {
  manualFail,
  manualPass,
  scoreRound1or2,
  type ScoreOutcome,
} from "@/lib/roundScoring";
import { extractWrongWords } from "@/lib/sessionEngine";
import { playRetry } from "@/lib/sfx";
import { shouldOfferChunkPractice } from "@/lib/thoughtChunks";
import { playSample, playText, stopSpeaking } from "@/lib/tts";
import type { BankQuestion } from "@/types/game";

type Props = {
  question: BankQuestion;
  attempt: 1 | 2;
  onAttemptChange: (attempt: 1 | 2) => void;
  onComplete: (result: ScoreOutcome) => void;
  onListeningChange: (listening: boolean) => void;
};

export function T1ListenRepeat({
  question,
  attempt,
  onAttemptChange,
  onComplete,
  onListeningChange,
}: Props) {
  const {
    mode,
    powerUps,
    useSlowMo,
    useTip,
    useSwap,
    boons,
    pushIntonation,
    enrichLastResult,
  } = useGame();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [showTip, setShowTip] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [holdIt, setHoldIt] = useState<{
    errors: string[];
    feedbackVi: string;
    highlight: string;
  } | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const finishingRef = useRef(false);
  const slowRef = useRef(false);
  const micRecRef = useRef(new MicRecorder());
  const listenStartedAtRef = useRef<number | null>(null);
  const pendingOutcomeRef = useRef<{
    outcome: ScoreOutcome;
    next: "complete" | "retry";
  } | null>(null);

  const word = question.word ?? "";
  const isRound2 = question.round === 2;
  const longMode = mode === "long-shadowing" && Boolean(question.longSentence);
  const speakTarget = longMode ? question.longSentence! : word;
  const parts = question.syllableBreakdown?.length
    ? question.syllableBreakdown
    : [word];
  const stressIdx = question.stressIndex ?? 0;

  const finish = useCallback(
    async (outcome: ScoreOutcome, nextAction: "complete" | "retry") => {
      if (finishingRef.current) return;
      finishingRef.current = true;
      setBusy(true);

      const withWrong: ScoreOutcome = {
        ...outcome,
        weakWords:
          outcome.weakWords ??
          extractWrongWords(speakTarget, outcome.heardText, 4),
      };

      if (nextAction === "retry") {
        playRetry();
        setStatus(withWrong.feedback);
        onAttemptChange(2);
        const rate = slowRef.current || isRound2 ? 0.65 : 0.85;
        await playText(speakTarget, { rate }).catch(() => undefined);
        finishingRef.current = false;
        setBusy(false);
        return;
      }

      onComplete(withWrong);
      finishingRef.current = false;
      setBusy(false);
    },
    [isRound2, onAttemptChange, onComplete, speakTarget],
  );

  /** V4 Optimistic Hybrid: local score @ 0ms, Gemini enriches in background. */
  const runAudioGate = useCallback(
    async (outcome: ScoreOutcome, next: "complete" | "retry") => {
      const duration =
        listenStartedAtRef.current != null
          ? Date.now() - listenStartedAtRef.current
          : undefined;
      listenStartedAtRef.current = null;
      const withDuration: ScoreOutcome = {
        ...outcome,
        answerDurationMs: duration,
      };

      if (!isRound2) {
        void finish(withDuration, next);
        return;
      }

      const clipPromise = micRecRef.current.stop();
      // Optimistic: never block Lyon / M5 on Gemini
      if (next === "complete") {
        void finish(
          { ...withDuration, audioEnriching: true },
          "complete",
        );
        void (async () => {
          const clip = await clipPromise;
          if (!clip) {
            enrichLastResult({ audioEnriching: false });
            return;
          }
          const audio = await evaluateAudioClip({
            audioBase64: clip.base64,
            mimeType: clip.mimeType,
            expectedText: speakTarget,
            act: 2,
            word,
          });
          if (!audio) {
            enrichLastResult({ audioEnriching: false });
            return;
          }
          pushIntonation(audio.intonationScore);
          enrichLastResult({
            audioEnriching: false,
            heardText: audio.actualHeard || withDuration.heardText,
            feedback: audio.feedbackVi || withDuration.feedback,
            weakWords: audio.pronunciationErrors.slice(0, 3),
            pronunciationErrors: audio.pronunciationErrors,
            intonationScore: audio.intonationScore,
            fluencyWpm: audio.fluencyWpm,
          });
        })();
        return;
      }

      // Retry path: still allow Hold-It if critical phoneme error
      setBusy(true);
      const clip = await clipPromise;
      if (!clip) {
        void finish(withDuration, next);
        return;
      }
      const audio = await evaluateAudioClip({
        audioBase64: clip.base64,
        mimeType: clip.mimeType,
        expectedText: speakTarget,
        act: 2,
        word,
      });
      if (audio) {
        pushIntonation(audio.intonationScore);
        if (audio.criticalError && attempt === 1) {
          pendingOutcomeRef.current = { outcome: withDuration, next: "retry" };
          setHoldIt({
            errors: audio.pronunciationErrors,
            feedbackVi: audio.feedbackVi,
            highlight: audio.improvedSentence || word,
          });
          onAttemptChange(2);
          finishingRef.current = false;
          setBusy(false);
          return;
        }
        const merged: ScoreOutcome = {
          ...withDuration,
          heardText: audio.actualHeard || withDuration.heardText,
          feedback: audio.feedbackVi || withDuration.feedback,
          weakWords: audio.pronunciationErrors.slice(0, 3),
          detail: `Ngữ điệu ${audio.intonationScore}/100 · ~${audio.fluencyWpm} wpm`,
        };
        void finish(merged, next);
        return;
      }
      void finish(withDuration, next);
    },
    [
      attempt,
      enrichLastResult,
      finish,
      isRound2,
      onAttemptChange,
      pushIntonation,
      speakTarget,
      word,
    ],
  );

  const speech = useSpeechRecognition({
    lang: "en-US",
    act: question.act,
    onFinal: (result) => {
      const outcome = scoreRound1or2({
        question: {
          ...question,
          word: longMode ? speakTarget.split(/\s+/)[0] ?? word : word,
        },
        transcript: result.transcript,
        confidence: result.confidence,
        attempt,
      });

      if (longMode) {
        const exp = speakTarget
          .toLowerCase()
          .replace(/[^a-z0-9\s']/g, " ")
          .split(/\s+/)
          .filter((w) => w.length > 2);
        const heard = result.transcript
          .toLowerCase()
          .replace(/[^a-z0-9\s']/g, " ")
          .split(/\s+/)
          .filter(Boolean);
        const hits = exp.filter((w) =>
          heard.some((h) => h.includes(w) || w.includes(h)),
        );
        const ratio = exp.length ? hits.length / exp.length : 0;
        const passed = ratio >= 0.45 && result.confidence >= 0.4;
        const maxScore = question.points;
        const raw = passed ? maxScore : 0;
        const score = passed
          ? attempt === 1
            ? raw
            : Math.round(raw * 0.5)
          : 0;
        const longOutcome: ScoreOutcome = {
          passed,
          rawScore: raw,
          maxScore,
          score,
          stars: score >= maxScore * 0.85 ? 3 : score > 0 ? 2 : 0,
          heardText: result.transcript,
          feedback: passed
            ? "Shadowing tốt! Nối âm khá mượt."
            : attempt === 1
              ? "Thử lại — đọc chậm theo nhịp câu dài."
              : "Gần rồi — nghe mẫu và luyện thêm nhé.",
          weakWords: extractWrongWords(speakTarget, result.transcript, 4),
        };
        void runAudioGate(
          longOutcome,
          longOutcome.passed || attempt === 2 ? "complete" : "retry",
        );
        return;
      }

      void runAudioGate(
        outcome,
        outcome.passed || attempt === 2 ? "complete" : "retry",
      );
    },
  });

  useEffect(() => {
    onListeningChange(speech.listening);
  }, [speech.listening, onListeningChange]);

  useEffect(() => {
    finishingRef.current = false;
    slowRef.current = false;
    setShowTip(false);
    setStatus(null);
    speech.reset();
    stopSpeaking();
    const ac = new AbortController();
    (async () => {
      setBusy(true);
      try {
        const rate = isRound2 ? 0.75 : 1;
        if (longMode) {
          await playText(speakTarget, { rate: 0.85, signal: ac.signal });
        } else {
          await playSample(question.id, word, { rate, signal: ac.signal });
        }
      } catch {
        /* abort */
      } finally {
        if (!ac.signal.aborted) setBusy(false);
      }
    })();
    return () => {
      ac.abort();
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  useEffect(() => {
    if (!mirror) {
      stopMediaStream(stream);
      setStream(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });
        if (cancelled) {
          stopMediaStream(s);
          return;
        }
        setStream(s);
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          await videoRef.current.play();
        }
      } catch {
        setMirror(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mirror]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => stopMediaStream(stream);
  }, [stream]);

  const toggleMic = () => {
    if (busy) return;
    if (speech.listening) {
      speech.stop();
      return;
    }
    stopSpeaking();
    setHoldIt(null);
    listenStartedAtRef.current = Date.now();
    if (isRound2) void micRecRef.current.start();
    speech.start();
  };

  const playModel = async (rate = 1) => {
    setBusy(true);
    try {
      if (longMode) await playText(speakTarget, { rate });
      else await playSample(question.id, word, { rate });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex flex-col items-center gap-3 text-center">
      <PowerUpBar
        slowMo={powerUps.slowMo}
        tip={powerUps.tip}
        swap={powerUps.swap}
        disabled={busy}
        onSlowMo={() => {
          if (!useSlowMo()) return;
          slowRef.current = true;
          void playModel(0.65);
        }}
        onTip={() => {
          if (!useTip()) return;
          setShowTip(true);
        }}
        onSwap={() => {
          useSwap();
        }}
      />

      <GameCard className="relative w-full max-w-3xl" glow="none">
        <button
          type="button"
          onClick={() => setMirror((v) => !v)}
          className="absolute right-3 top-3 rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-bold text-brand"
        >
          {mirror ? "Tắt gương" : "Gương khẩu hình"}
        </button>

        {mirror ? (
          <div className="mb-3 flex justify-end">
            <video
              ref={videoRef}
              muted
              playsInline
              className="h-24 w-24 rounded-full border-2 border-white object-cover shadow-lg [transform:scaleX(-1)]"
            />
          </div>
        ) : null}

        <p className="font-display text-4xl font-black text-brand md:text-5xl">
          {word}
        </p>
        <p className="font-ipa mt-2 text-2xl text-accent md:text-3xl">
          {question.ipa}
        </p>
        {question.meaning ? (
          <p className="mt-2 text-base text-ink/70 md:text-lg">{question.meaning}</p>
        ) : null}

        <SyllableBubbles
          parts={parts}
          stressIndex={stressIdx}
          magnifyStress={boons.stressLens || isRound2}
          errorIndex={holdIt ? stressIdx : null}
          karaoke={isRound2}
        />

        <PitchWaveVisualizer
          parts={parts}
          stressIndex={stressIdx}
          listening={speech.listening}
          className="mt-2 w-full"
        />

        {question.longSentence ? (
          <div className="mt-3 rounded-2xl bg-brand-soft/80 px-4 py-3 text-left">
            <p className="font-display text-[11px] font-bold uppercase tracking-wider text-brand">
              Câu dài · Long shadowing · Live highlight
            </p>
            {longMode ? (
              <ThoughtChunkPractice
                sentence={question.longSentence}
                heard={speech.heardText}
                enabled={shouldOfferChunkPractice(
                  question.longSentence,
                  longMode,
                )}
              />
            ) : (
              <LivePromptHighlight
                text={question.longSentence}
                heard={speech.heardText}
                className="mt-1 text-sm font-medium md:text-base"
              />
            )}
            {question.longSentenceVi ? (
              <p className="mt-1 text-xs text-ink/50">{question.longSentenceVi}</p>
            ) : null}
          </div>
        ) : (
          <LivePromptHighlight
            text={word}
            heard={speech.heardText}
            className="mt-3 font-display text-2xl font-black md:text-3xl"
          />
        )}
      </GameCard>

      {showTip ? (
        <div className="w-full max-w-3xl">
          <FlipTipCard
            frontTitle="Mặt trước"
            frontBody={
              <span>
                Từ <strong>{word}</strong> {question.ipa}
              </span>
            }
            backTitle="Bí kíp phát âm"
            backBody={
              question.pronunciationTip ||
              "Nhấn âm tiết vàng cam, đọc chậm rồi tăng tốc."
            }
            flipped
          />
        </div>
      ) : null}

      <Button
        size="md"
        variant="secondary"
        disabled={busy}
        onClick={() => void playModel(slowRef.current ? 0.65 : isRound2 ? 0.75 : 1)}
      >
        Nghe mẫu
      </Button>

      <MicButton
        listening={speech.listening}
        disabled={busy}
        onClick={toggleMic}
      />
      <p className="text-sm text-ink/60">
        Lượt {attempt}/2 · {longMode ? "Đọc cả câu dài" : "Đọc lại từ"}
      </p>

      <HeardBanner
        text={speech.heardText}
        confidence={speech.finalTranscript ? speech.confidence : null}
        listening={speech.listening}
      />

      {status ? <p className="font-semibold text-accent">{status}</p> : null}
      {speech.error ? <p className="text-sm text-accent">{speech.error}</p> : null}

      <ManualGradeBar
        disabled={busy}
        emphasize={speech.forceManual}
        onPass={() => {
          void finish(
            manualPass({ question, attempt, heardText: speech.heardText }),
            "complete",
          );
        }}
        onFail={() => {
          const outcome = manualFail({
            question,
            attempt,
            heardText: speech.heardText,
          });
          void finish(outcome, attempt === 1 ? "retry" : "complete");
        }}
      />

      <HoldItOverlay
        open={Boolean(holdIt)}
        errors={holdIt?.errors ?? []}
        feedbackVi={holdIt?.feedbackVi}
        highlight={holdIt?.highlight}
        onRetry={() => {
          setHoldIt(null);
          pendingOutcomeRef.current = null;
          finishingRef.current = false;
          void playText(speakTarget, { rate: 0.65 });
        }}
      />
    </div>
  );
}
