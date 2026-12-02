"use client";

import { BookOpen, CaseSensitive, TextQuote } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlipTipCard } from "@/components/FlipTipCard";
import { HeardBanner } from "@/components/HeardBanner";
import { HoldItOverlay } from "@/components/HoldItOverlay";
import { LivePromptHighlight } from "@/components/LivePromptHighlight";
import { LyonMascot, type LyonState } from "@/components/LyonMascot";
import { PitchWaveVisualizer } from "@/components/PitchWaveVisualizer";
import { PlayBottomDock } from "@/components/PlayBottomDock";
import { PowerUpBar } from "@/components/PowerUpBar";
import { SampleListenBar } from "@/components/SampleListenBar";
import { SyllableBubbles } from "@/components/SyllableBubbles";
import { ThoughtChunkPractice } from "@/components/ThoughtChunkPractice";
import { GameCard } from "@/components/ui/GameCard";
import { useGame } from "@/context/GameContext";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { MicRecorder } from "@/lib/micRecorder";
import { stopMediaStream } from "@/lib/performanceAndHardware";
import { evaluateAudioClip } from "@/lib/recordAudio";
import {
  scoreRound1or2,
  scoreShadowing,
  type ScoreOutcome,
} from "@/lib/roundScoring";
import { extractWrongWords } from "@/lib/sessionEngine";
import { playEncourage, playNearMiss, playRetry } from "@/lib/sfx";
import { shouldOfferChunkPractice } from "@/lib/thoughtChunks";
import { shouldAvoidParallelMicCapture } from "@/lib/mobileMedia";
import { getPracticeLocaleConfig } from "@/lib/practiceLocale";
import { playSample, playText, stopSpeaking } from "@/lib/tts";
import type { BankQuestion } from "@/types/game";

type Props = {
  question: BankQuestion;
  attempt: 1 | 2 | 3;
  onAttemptChange: (attempt: 1 | 2 | 3) => void;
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
    practiceLocale,
    powerUps,
    spendSlowMo,
    spendTip,
    spendSwap,
    boons,
    pushIntonation,
    enrichLastResult,
  } = useGame();
  const speechLang = getPracticeLocaleConfig(practiceLocale).speechLang;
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
        if (withWrong.matchQuality === "near_miss") playNearMiss();
        else if (withWrong.matchQuality === "uncertain") playEncourage();
        else playRetry();
        setStatus(withWrong.feedback);
        onAttemptChange(attempt < 3 ? ((attempt + 1) as 1 | 2 | 3) : 3);
        const rate = slowRef.current || isRound2 ? 0.65 : 0.85;
        await playText(speakTarget, { rate, locale: practiceLocale }).catch(
          () => undefined,
        );
        finishingRef.current = false;
        setBusy(false);
        return;
      }

      onComplete(withWrong);
      finishingRef.current = false;
      setBusy(false);
    },
    [attempt, isRound2, onAttemptChange, onComplete, practiceLocale, speakTarget],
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
            locale: practiceLocale,
          });
          if (!audio?.listened) {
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
        locale: practiceLocale,
      });
      if (audio?.listened) {
        pushIntonation(audio.intonationScore);
        if (audio.criticalError && attempt < 3) {
          pendingOutcomeRef.current = { outcome: withDuration, next: "retry" };
          setHoldIt({
            errors: audio.pronunciationErrors,
            feedbackVi: audio.feedbackVi,
            highlight: audio.improvedSentence || word,
          });
          onAttemptChange((attempt + 1) as 1 | 2 | 3);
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
      practiceLocale,
      pushIntonation,
      speakTarget,
      word,
    ],
  );

  const speech = useSpeechRecognition({
    lang: speechLang,
    act: question.act,
    matchAgainst: longMode ? speakTarget : word || speakTarget,
    onFinal: (result) => {
      if (longMode) {
        const longOutcome: ScoreOutcome = {
          ...scoreShadowing({
            question,
            expected: speakTarget,
            transcript: result.transcript,
            confidence: result.confidence,
            attempt,
          }),
          weakWords: extractWrongWords(speakTarget, result.transcript, 4),
        };
        void runAudioGate(
          longOutcome,
          longOutcome.passed || attempt >= 3 ? "complete" : "retry",
        );
        return;
      }

      const outcome = scoreRound1or2({
        question: {
          ...question,
          word,
        },
        transcript: result.transcript,
        confidence: result.confidence,
        attempt,
      });
      void runAudioGate(
        outcome,
        outcome.passed || attempt >= 3 ? "complete" : "retry",
      );
    },
  });

  useEffect(() => {
    onListeningChange(speech.listening);
    if (!speech.listening && status === "Đang nghe…") {
      setStatus(null);
    }
  }, [speech.listening, onListeningChange, status]);

  useEffect(() => {
    finishingRef.current = false;
    slowRef.current = false;
    setShowTip(false);
    setStatus(null);
    setFocusSentence(mode === "long-shadowing" && Boolean(question.longSentence));
    speech.reset();
    stopSpeaking();
    setBusy(false);
    const micRec = micRecRef.current;
    return () => {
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
      setStatus(null);
      return;
    }
    stopSpeaking();
    setHoldIt(null);
    setStatus("Đang nghe…");
    listenStartedAtRef.current = Date.now();
    // Parallel MicRecorder steals the mic from Web Speech on phones — skip on mobile
    if (isRound2 && !shouldAvoidParallelMicCapture()) {
      void micRecRef.current.start();
    }
    speech.start();
  };

  const playWordModel = async (rate = 1) => {
    setBusy(true);
    setStatus(null);
    try {
      await playSample(question.id, word || speakTarget, {
        rate,
        locale: practiceLocale,
      });
    } catch {
      setStatus("Không phát được — thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const playSentenceModel = async (rate = 0.95) => {
    if (!question.longSentence) return;
    setBusy(true);
    setStatus(null);
    try {
      await playText(question.longSentence, { rate, locale: practiceLocale });
    } catch {
      setStatus("Không phát được câu — thử lại.");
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

  const listening = speech.listening;

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col overflow-hidden ${listening ? "sq-listen-mode" : ""}`}
    >
      <div className="sq-listen-hide shrink-0 px-2 pt-1 md:px-2.5">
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

      <div className="sq-play-stage sq-desktop-fit">
        <aside className="sq-mobile-aside sq-desktop-aside flex min-h-0 flex-col overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-[#E8F1FF] via-white to-[#FEF3C7]/40 p-2 shadow-sm">
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
            <LyonMascot
              state={lyon?.state ?? "idle"}
              message={listening ? undefined : lyon?.message}
              size="sm"
              audioLevel={lyon?.audioLevel}
              fever={lyon?.fever}
            />
          </div>
          <PitchWaveVisualizer
            parts={parts}
            stressIndex={stressIdx}
            listening={listening}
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

        <section className="flex min-h-0 flex-col overflow-hidden">
          <GameCard className="relative mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden !p-3 text-center md:!p-6">
            <div
              className={`sq-prompt-scroll flex min-h-0 flex-1 flex-col items-center md:justify-center md:overflow-hidden ${
                listening ? "justify-start" : "justify-center"
              }`}
            >
              {/* Always-visible speak target — word and/or sample sentence */}
              <div
                className={`w-full shrink-0 ${
                  listening ? "sq-listen-prompt sq-listen-prompt-fade" : ""
                }`}
              >
                {longMode && question.longSentence ? (
                  <>
                    <p className="sq-ui mb-1 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1E4FA3]">
                      <BookOpen className="h-3.5 w-3.5" aria-hidden />
                      Đọc câu mẫu
                    </p>
                    <LivePromptHighlight
                      text={question.longSentence}
                      heard={speech.heardText}
                      className="text-center text-base font-bold leading-snug text-[#0B1220] md:text-xl"
                    />
                    <p className="mt-1 text-center text-sm font-semibold text-[#64748B]">
                      ({word}
                      {question.ipa ? ` · ${question.ipa}` : ""})
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-display text-[clamp(1.85rem,6.5vw,4.75rem)] font-extrabold leading-none tracking-tight text-[#0B1220]">
                      {word}
                    </p>
                    {question.ipa ? (
                      <p className="font-ipa mt-1.5 text-center text-[clamp(1.05rem,2.2vw,2rem)] font-semibold leading-tight text-[#1E4FA3]">
                        {question.ipa}
                      </p>
                    ) : null}
                    {question.meaning && !listening ? (
                      <p className="sq-ui mt-2 text-center text-base font-bold text-[#334155] md:text-xl">
                        {question.meaning}
                      </p>
                    ) : null}
                    {question.longSentence ? (
                      <div className="mt-2 rounded-xl bg-[#E8F1FF] px-3 py-2 text-center">
                        <p className="sq-ui mb-1 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#1E4FA3]">
                          <BookOpen className="h-3.5 w-3.5" aria-hidden />
                          Câu mẫu
                        </p>
                        <LivePromptHighlight
                          text={question.longSentence}
                          heard={speech.heardText}
                          className="text-center text-sm font-semibold leading-snug text-[#0B1220] md:text-lg"
                        />
                      </div>
                    ) : (
                      <LivePromptHighlight
                        text={word}
                        heard={speech.heardText}
                        className="mt-2 font-display text-lg font-black md:text-2xl"
                      />
                    )}
                  </>
                )}
              </div>

              <SampleListenBar
                className={`mt-2 shrink-0 ${listening ? "sq-listen-hide" : ""}`}
                disabled={busy}
                onListenWord={() =>
                  void playWordModel(
                    slowRef.current ? 0.65 : isRound2 ? 0.75 : 1,
                  )
                }
                onListenSentence={
                  hasSentence
                    ? () =>
                        void playSentenceModel(
                          slowRef.current ? 0.65 : isRound2 ? 0.75 : 0.95,
                        )
                    : undefined
                }
                wordLabel="Nghe từ"
                sentenceLabel="Nghe câu"
              />

              <div className={`shrink-0 ${listening ? "sq-listen-hide" : ""}`}>
                <SyllableBubbles
                  parts={parts}
                  stressIndex={stressIdx}
                  magnifyStress={boons.stressLens || isRound2}
                  errorIndex={holdIt ? stressIdx : null}
                  karaoke={isRound2}
                />
              </div>

              {question.longSentence ? (
                <div
                  className={`mt-2 w-full shrink-0 ${listening ? "sq-listen-hide" : ""}`}
                >
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setFocusSentence(false)}
                        className={`sq-ui inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-extrabold ${
                          !longMode
                            ? "bg-[#1E4FA3] text-white"
                            : "bg-white text-[#1E4FA3] ring-1 ring-[#BFDBFE]"
                        }`}
                      >
                        <CaseSensitive className="h-4 w-4" aria-hidden />
                        Luyện từ
                      </button>
                      <button
                        type="button"
                        onClick={() => setFocusSentence(true)}
                        className={`sq-ui inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-extrabold ${
                          longMode
                            ? "bg-[#1E4FA3] text-white"
                            : "bg-white text-[#1E4FA3] ring-1 ring-[#BFDBFE]"
                        }`}
                      >
                        <TextQuote className="h-4 w-4" aria-hidden />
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
                  ) : null}
                  {question.longSentenceVi ? (
                    <p className="sq-ui mt-2 text-center text-sm font-semibold text-[#475569] md:text-base">
                      {question.longSentenceVi}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {showTip && !listening ? (
                <div className="mt-2 shrink-0">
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

              <div className="mt-1.5 max-md:hidden">
                <HeardBanner
                  text={speech.heardText}
                  confidence={
                    speech.finalTranscript ? speech.confidence : null
                  }
                  listening={listening}
                />
              </div>
              {status && !listening ? (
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
        listening={listening}
        micDisabled={busy}
        onMic={toggleMic}
        heardText={speech.heardText}
        confidence={speech.finalTranscript ? speech.confidence : null}
        status={
          listening
            ? undefined
            : status
              ? status
              : (
                  <>
                    Lượt {attempt}/3 · {longMode ? "Câu" : "Từ"}
                  </>
                )
        }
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
          void playText(speakTarget, { rate: 0.65, locale: practiceLocale });
        }}
      />

    </div>
  );
}
