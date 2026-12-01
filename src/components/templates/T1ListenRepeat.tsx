"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FlipTipCard } from "@/components/FlipTipCard";
import { HeardBanner } from "@/components/HeardBanner";
import { HoldItOverlay } from "@/components/HoldItOverlay";
import { LivePromptHighlight } from "@/components/LivePromptHighlight";
import { LyonMascot, type LyonState } from "@/components/LyonMascot";
import { PitchWaveVisualizer } from "@/components/PitchWaveVisualizer";
import { PlayBottomDock } from "@/components/PlayBottomDock";
import { PowerUpBar } from "@/components/PowerUpBar";
import { SyllableBubbles } from "@/components/SyllableBubbles";
import { ThoughtChunkPractice } from "@/components/ThoughtChunkPractice";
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
import { shouldAvoidParallelMicCapture, isTouchMobile } from "@/lib/mobileMedia";
import { playSample, playText, stopSpeaking } from "@/lib/tts";
import type { BankQuestion } from "@/types/game";

type Props = {
  question: BankQuestion;
  attempt: 1 | 2;
  onAttemptChange: (attempt: 1 | 2) => void;
  onComplete: (result: ScoreOutcome) => void;
  onListeningChange: (listening: boolean) => void;
  lyon?: {
    state: LyonState;
    message?: string;
    audioLevel?: number;
    fever?: boolean;
  };
};

export function T1ListenRepeat({
  question,
  attempt,
  onAttemptChange,
  onComplete,
  onListeningChange,
  lyon,
}: Props) {
  const {
    mode,
    powerUps,
    spendSlowMo,
    spendTip,
    spendSwap,
    boons,
    pushIntonation,
    enrichLastResult,
  } = useGame();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [showTip, setShowTip] = useState(false);
  /** In standard mode users can still practice the sample sentence */
  const [focusSentence, setFocusSentence] = useState(false);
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
  const hasSentence = Boolean(question.longSentence);
  const longMode =
    (mode === "long-shadowing" || focusSentence) && hasSentence;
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
    setFocusSentence(mode === "long-shadowing" && Boolean(question.longSentence));
    speech.reset();
    stopSpeaking();
    const ac = new AbortController();
    (async () => {
      // Mobile browsers block autoplay outside the tap gesture — ask user to tap Listen
      if (isTouchMobile()) {
        setStatus("Chạm «Nghe từ» / «Nghe câu mẫu» rồi bấm mic đỏ để nói.");
        setBusy(false);
        return;
      }
      setBusy(true);
      try {
        const rate = isRound2 ? 0.75 : 1;
        if (word) {
          await playSample(question.id, word, { rate, signal: ac.signal });
        }
        if (question.longSentence && !ac.signal.aborted) {
          await playText(question.longSentence, {
            rate: mode === "long-shadowing" ? 0.85 : 0.95,
            signal: ac.signal,
          });
        }
      } catch {
        /* abort / autoplay blocked */
      } finally {
        if (!ac.signal.aborted) setBusy(false);
      }
    })();
    const micRec = micRecRef.current;
    return () => {
      ac.abort();
      stopSpeaking();
      void micRec.stop().catch(() => undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id, mode]);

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

  useEffect(() => {
    if (speech.listening) return;
    // Release Gemini mic clip when recognition ends without a final (timeout/error)
    void micRecRef.current.stop().catch(() => undefined);
  }, [speech.listening]);

  const toggleMic = () => {
    if (busy) return;
    if (speech.listening) {
      speech.stop();
      void micRecRef.current.stop().catch(() => undefined);
      setStatus("Đã dừng mic — nói xong hệ thống sẽ chấm điểm tự động.");
      return;
    }
    stopSpeaking();
    setHoldIt(null);
    setStatus(
      longMode
        ? "🎙️ Đang nghe… hãy đọc cả câu. Hệ thống chấm điểm tự động khi nhận giọng."
        : `🎙️ Đang nghe… hãy nói “${word}”. Hệ thống chấm điểm tự động khi nhận giọng.`,
    );
    listenStartedAtRef.current = Date.now();
    // Parallel MicRecorder steals the mic from Web Speech on phones — skip on mobile
    if (isRound2 && !shouldAvoidParallelMicCapture()) {
      void micRecRef.current.start();
    }
    speech.start();
  };

  const playWordModel = async (rate = 1) => {
    setBusy(true);
    setStatus(`🔊 Đang phát: “${word || speakTarget}”…`);
    try {
      const mode = await playSample(question.id, word || speakTarget, { rate });
      setStatus(mode === "mp3" ? null : "Đã phát bằng giọng máy (TTS).");
    } catch {
      setStatus("Không phát được mẫu — kiểm tra loa/volume rồi bấm lại Nghe từ.");
    } finally {
      setBusy(false);
    }
  };

  const playSentenceModel = async (rate = 0.95) => {
    if (!question.longSentence) return;
    setBusy(true);
    setStatus("🔊 Đang phát câu mẫu…");
    try {
      await playText(question.longSentence, { rate });
      setStatus(null);
    } catch {
      setStatus("Không phát được câu mẫu — thử lại nút Nghe câu.");
    } finally {
      setBusy(false);
    }
  };

  const playModel = async (rate = 1) => {
    if (longMode && question.longSentence) {
      await playSentenceModel(rate);
      return;
    }
    await playWordModel(rate);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0 px-2 pt-1 md:px-2.5">
        <PowerUpBar
          slowMo={powerUps.slowMo}
          tip={powerUps.tip}
          swap={powerUps.swap}
          disabled={busy}
          onSlowMo={() => {
            if (!spendSlowMo()) return;
            slowRef.current = true;
            void playModel(0.65);
          }}
          onTip={() => {
            if (!spendTip()) return;
            setShowTip(true);
          }}
          onSwap={() => {
            spendSwap();
          }}
        />
      </div>

      <div className="sq-desktop-fit grid min-h-0 flex-1 grid-cols-1 gap-1 overflow-hidden px-2 py-1 md:gap-1.5 md:px-2.5 lg:grid-cols-12">
        <aside className="sq-mobile-aside sq-desktop-aside flex min-h-0 flex-col overflow-hidden rounded-xl border border-sky-100 bg-gradient-to-br from-[#E8F1FF] via-white to-[#FEF3C7]/40 p-1.5 shadow-sm lg:col-span-3">
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
            <LyonMascot
              state={lyon?.state ?? "idle"}
              message={lyon?.message}
              size="sm"
              audioLevel={lyon?.audioLevel}
              fever={lyon?.fever}
            />
          </div>
          <PitchWaveVisualizer
            parts={parts}
            stressIndex={stressIdx}
            listening={speech.listening}
            audioLevel={lyon?.audioLevel}
            className="sq-mobile-aside-meter sq-desktop-hide-short mt-1 w-full shrink-0"
          />
          <div className="sq-mobile-aside-meter mt-1 flex shrink-0 items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setMirror((v) => !v)}
              className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-[#1E4FA3] shadow-sm"
            >
              {mirror ? "Tắt gương" : "Gương"}
            </button>
            {mirror ? (
              <video
                ref={videoRef}
                muted
                playsInline
                className="h-10 w-10 rounded-full border-2 border-white object-cover shadow [transform:scaleX(-1)]"
              />
            ) : null}
          </div>
        </aside>

        <section className="flex min-h-0 flex-col overflow-hidden lg:col-span-9">
          <GameCard className="relative flex min-h-0 flex-1 flex-col overflow-hidden !p-2 text-center md:!p-3">
            <div className="flex min-h-0 flex-1 flex-col justify-center overflow-hidden">
              <p className="font-display text-[clamp(1.35rem,3.2vmin,2.35rem)] font-extrabold leading-none text-[#0B1220]">
                {word}
              </p>
              {question.ipa ? (
                <p className="sq-ipa-pill font-ipa mt-1.5 text-sm">
                  {question.ipa}
                </p>
              ) : null}
              {question.meaning ? (
                <p className="mt-1 text-sm text-[#52627A]">
                  {question.meaning}
                </p>
              ) : null}

              <SyllableBubbles
                parts={parts}
                stressIndex={stressIdx}
                magnifyStress={boons.stressLens || isRound2}
                errorIndex={holdIt ? stressIdx : null}
                karaoke={isRound2}
              />

              {question.longSentence ? (
                <div className="mt-1 max-h-[28vh] overflow-hidden rounded-xl bg-[#E8F1FF] px-2 py-1.5 text-left md:px-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[#1E4FA3]">
                      Câu mẫu · Thought groups
                    </p>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setFocusSentence(false)}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          !longMode
                            ? "bg-[#1E4FA3] text-white"
                            : "bg-white text-[#1E4FA3] ring-1 ring-[#BFDBFE]"
                        }`}
                      >
                        Luyện từ
                      </button>
                      <button
                        type="button"
                        onClick={() => setFocusSentence(true)}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          longMode
                            ? "bg-[#1E4FA3] text-white"
                            : "bg-white text-[#1E4FA3] ring-1 ring-[#BFDBFE]"
                        }`}
                      >
                        Luyện câu
                      </button>
                    </div>
                  </div>
                  {longMode ? (
                    <ThoughtChunkPractice
                      sentence={question.longSentence}
                      heard={speech.heardText}
                      enabled={shouldOfferChunkPractice(
                        question.longSentence,
                        true,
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
                    <p className="mt-1 text-[11px] text-[#94A3B8]">
                      {question.longSentenceVi}
                    </p>
                  ) : null}
                </div>
              ) : (
                <LivePromptHighlight
                  text={word}
                  heard={speech.heardText}
                  className="mt-2 font-display text-xl font-black md:text-2xl"
                />
              )}

              {showTip ? (
                <div className="mt-2">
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

              <div className="mt-1.5">
                <HeardBanner
                  text={speech.heardText}
                  confidence={
                    speech.finalTranscript ? speech.confidence : null
                  }
                  listening={speech.listening}
                />
              </div>
              {status ? (
                <p className="mt-1 text-xs font-semibold text-[#D32F2F]">{status}</p>
              ) : null}
              {speech.error ? (
                <p className="mt-1 text-xs text-[#D32F2F]">{speech.error}</p>
              ) : null}
            </div>
          </GameCard>
        </section>
      </div>

      <PlayBottomDock
        onListen={() =>
          void playWordModel(slowRef.current ? 0.65 : isRound2 ? 0.75 : 1)
        }
        listenLabel="Nghe từ"
        onListenSentence={
          hasSentence
            ? () =>
                void playSentenceModel(
                  slowRef.current ? 0.65 : isRound2 ? 0.75 : 0.95,
                )
            : undefined
        }
        listenSentenceLabel="Nghe câu mẫu"
        listenDisabled={busy}
        listening={speech.listening}
        micDisabled={busy}
        onMic={toggleMic}
        status={
          <>
            Lượt {attempt}/2 ·{" "}
            {longMode ? "Đọc câu mẫu" : "Đọc lại từ"}
            {hasSentence ? " · Có mẫu câu" : ""}
          </>
        }
        manualEmphasize={speech.forceManual}
        manualDisabled={busy}
        onManualPass={() => {
          void finish(
            manualPass({ question, attempt, heardText: speech.heardText }),
            "complete",
          );
        }}
        onManualFail={() => {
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
