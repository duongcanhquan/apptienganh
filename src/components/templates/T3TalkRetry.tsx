"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ListOrdered, MessageCircle, Repeat, Volume2 } from "lucide-react";
import { HeardBanner } from "@/components/HeardBanner";
import { HighlightedTranscript } from "@/components/HighlightedTranscript";
import { LyonMascot, type LyonState } from "@/components/LyonMascot";
import { PlayBottomDock } from "@/components/PlayBottomDock";
import { Button } from "@/components/ui/Button";
import { GameCard } from "@/components/ui/GameCard";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { includesWord, sentenceMatchRatio } from "@/lib/pronunciation";
import {
  finalizeRound4,
  manualFail,
  manualPass,
  scoreRound4Step3,
  type ScoreOutcome,
} from "@/lib/roundScoring";
import { getPracticeLocaleConfig } from "@/lib/practiceLocale";
import { playRetry } from "@/lib/sfx";
import { ManualGradeBar } from "@/components/ManualGradeBar";
import { playSample, playText, stopSpeaking } from "@/lib/tts";
import type { BankQuestion, LyonMood } from "@/types/game";
import { QUESTION_TYPE_LABELS } from "@/types/game";
import { FlipTipCard } from "@/components/FlipTipCard";
import { HoldItOverlay } from "@/components/HoldItOverlay";
import { PartnerTrustMeter } from "@/components/PartnerTrustMeter";
import { PowerUpBar } from "@/components/PowerUpBar";
import { StudioCameraHud } from "@/components/StudioCameraHud";
import { useGame } from "@/context/GameContext";
import { MicRecorder } from "@/lib/micRecorder";
import { pickSupportedVideoMime } from "@/lib/mediaHardware";
import { shouldAvoidParallelMicCapture } from "@/lib/mobileMedia";
import { stopMediaStream } from "@/lib/performanceAndHardware";

type Step = 1 | 2 | 3;

type EvaluatePayload = {
  step1Score: number;
  weakWords: string[];
  correctedSentence: string;
  lyonFeedback: string;
  userSaid?: string;
  grammarFixed?: string;
  nativeProVersion?: string;
  nativeWhy?: string;
  expressionLadder?: {
    userSaid: string;
    grammarFixed: string;
    nativeProVersion: string;
    nativeWhy?: string;
  };
};

type Props = {
  question: BankQuestion;
  onComplete: (result: ScoreOutcome) => void;
  onListeningChange: (listening: boolean) => void;
  onLyonMessage?: (mood: LyonMood, message: string) => void;
  lyon?: {
    state: LyonState;
    message?: string;
    audioLevel?: number;
    fever?: boolean;
  };
};

function pickMimeType(): string {
  return pickSupportedVideoMime();
}

export function T3TalkRetry({
  question,
  onComplete,
  onListeningChange,
  onLyonMessage,
  lyon,
}: Props) {
  const {
    powerUps,
    practiceLocale,
    spendSlowMo,
    spendTip,
    spendSwap,
    boons,
    partnerTrust,
    topic,
  } = useGame();
  const speechLang = getPracticeLocaleConfig(practiceLocale).speechLang;
  const [step, setStep] = useState<Step>(1);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [step1Attempt, setStep1Attempt] = useState<1 | 2 | 3>(1);
  const [step3Attempt, setStep3Attempt] = useState<1 | 2 | 3>(1);
  const [bestStep3, setBestStep3] = useState(0);
  const [evaluation, setEvaluation] = useState<EvaluatePayload | null>(null);
  const [userTranscript, setUserTranscript] = useState("");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [showFormula, setShowFormula] = useState(false);
  const [holdIt, setHoldIt] = useState<{
    errors: string[];
    feedbackVi: string;
    highlight: string;
  } | null>(null);
  const freeHint = boons.keywordHint
    ? (question.hintKeywords?.[0] || question.keywords?.[0] || null)
    : null;

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const finishingRef = useRef(false);
  const audioRecRef = useRef(new MicRecorder());
  const listenStartedAtRef = useRef<number | null>(null);

  const ask = question.situation || question.sampleAnswer || "";
  const hints = useMemo(
    () =>
      question.hintKeywords?.length
        ? question.hintKeywords
        : (question.keywords ?? []),
    [question.hintKeywords, question.keywords],
  );
  const sample = question.sampleAnswer ?? "";
  const typeLabel =
    QUESTION_TYPE_LABELS[question.questionType ?? ""] ||
    question.questionType ||
    "Nhập vai Studio";

  // Camera preview
  useEffect(() => {
    let cancelled = false;

    async function openCamera() {
      try {
        // Preview video-only — MicRecorder / SpeechRecognition own the mic track
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: "user" },
        });
        if (cancelled) {
          stopMediaStream(stream);
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraError(null);
      } catch {
        setCameraError(
          "Không mở được camera — cứ nói vào mic, Lyon vẫn chấm % được.",
        );
      }
    }

    finishingRef.current = false;
    void openCamera();
    onLyonMessage?.("idle", "Tới lượt bạn nhập vai! Nhìn gợi ý rồi nói, Lyon đang chờ.");

    return () => {
      cancelled = true;
      stopSpeaking();
      try {
        recorderRef.current?.stop();
      } catch {
        /* ignore */
      }
      stopMediaStream(streamRef.current);
      streamRef.current = null;
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  const stopRecording = useCallback((): Promise<string | null> => {
    return new Promise((resolve) => {
      const recorder = recorderRef.current;
      if (!recorder || recorder.state === "inactive") {
        resolve(videoUrl);
        return;
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "video/webm",
        });
        chunksRef.current = [];
        const url = URL.createObjectURL(blob);
        setVideoUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        resolve(url);
      };
      try {
        recorder.stop();
      } catch {
        resolve(videoUrl);
      }
    });
  }, [videoUrl]);

  const startRecording = useCallback(() => {
    const stream = streamRef.current;
    if (!stream) return;
    chunksRef.current = [];
    const mime = pickMimeType();
    try {
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.start(200);
      recorderRef.current = recorder;
    } catch {
      recorderRef.current = null;
    }
  }, []);

  const completeRound4 = useCallback(
    (step3Score: number, heard: string, feedback: string) => {
      if (finishingRef.current || !evaluation) return;
      finishingRef.current = true;
      const duration =
        listenStartedAtRef.current != null
          ? Date.now() - listenStartedAtRef.current
          : undefined;
      listenStartedAtRef.current = null;
      const ladder =
        evaluation.expressionLadder ??
        (evaluation.grammarFixed
          ? {
              userSaid: evaluation.userSaid || userTranscript,
              grammarFixed: evaluation.grammarFixed,
              nativeProVersion:
                evaluation.nativeProVersion || evaluation.correctedSentence,
              nativeWhy: evaluation.nativeWhy,
            }
          : undefined);
      const outcome = finalizeRound4({
        step1Score: evaluation.step1Score,
        step3Score,
        heardText: heard,
        feedback,
        weakWords: evaluation.weakWords,
        correctedSentence: evaluation.correctedSentence,
        userTranscript,
        videoUrl,
        expressionLadder: ladder,
        answerDurationMs: duration,
      });
      onComplete(outcome);
    },
    [evaluation, onComplete, userTranscript, videoUrl],
  );

  const handleStep3Final = useCallback(
    (transcript: string) => {
      if (!evaluation) return;
      const ratio = sentenceMatchRatio(
        evaluation.correctedSentence,
        transcript,
      );
      const points = scoreRound4Step3(ratio);
      const nextBest = Math.max(bestStep3, points);
      setBestStep3(nextBest);

      const good = ratio >= 0.8;
      if (good || step3Attempt >= 3) {
        completeRound4(
          nextBest,
          transcript,
          good || nextBest >= 10
            ? "Giỏi lắm! Phát âm rõ hơn hẳn rồi."
            : "Cố gắng rồi — Lyon ghi điểm, mình sang câu khác nhé.",
        );
        return;
      }

      playRetry();
      setStep3Attempt((step3Attempt + 1) as 1 | 2 | 3);
      setStatus(
        `Khớp ${(ratio * 100).toFixed(0)}% — đọc lại lần ${step3Attempt + 1}.`,
      );
      onLyonMessage?.(
        "encourage",
        "Suýt rồi! Nghe Lyon đọc một lần, rồi nói lại cả câu nhé.",
      );
      void playText(evaluation.correctedSentence, {
        rate: 0.75,
        locale: practiceLocale,
      });
    },
    [
      bestStep3,
      completeRound4,
      evaluation,
      onLyonMessage,
      practiceLocale,
      step3Attempt,
    ],
  );

  const runStep1Evaluate = useCallback(
    async (transcript: string) => {
      if (finishingRef.current || busy) return;
      const trimmed = transcript.trim();
      const tokenCount = trimmed
        ? practiceLocale === "en"
          ? trimmed.split(/\s+/).filter(Boolean).length
          : [...trimmed.replace(/\s+/g, "")].length
        : 0;
      const minTokens = practiceLocale === "en" ? 4 : 6;
      if (tokenCount < minTokens && step1Attempt < 3) {
        playRetry();
        setStep1Attempt((step1Attempt + 1) as 1 | 2 | 3);
        setStatus("Nói dài hơn một chút — ít nhất một câu hoàn chỉnh.");
        onLyonMessage?.(
          "encourage",
          "Lyon chưa nghe đủ. Nói một câu trọn, dùng gợi ý nếu cần!",
        );
        return;
      }

      setBusy(true);
      setUserTranscript(trimmed);
      setStatus("Lyon đang chấm và dựng Thang Diễn Đạt…");
      onLyonMessage?.("thinking", "Lyon đang nghĩ cách nâng câu của bạn…");
      void stopRecording();

      try {
        const res = await fetch("/api/evaluate-r4", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: ask,
            hints,
            sampleAnswer: sample,
            userTranscript: trimmed,
            locale: practiceLocale,
          }),
        });
        const data = (await res.json()) as EvaluatePayload & { error?: string };
        if (!res.ok || data.error) {
          throw new Error(data.error || "evaluate failed");
        }
        const payload: EvaluatePayload = {
          step1Score: data.step1Score ?? 0,
          weakWords: data.weakWords ?? [],
          correctedSentence:
            data.correctedSentence || sample || trimmed,
          lyonFeedback:
            data.lyonFeedback ||
            "Hay đấy — xem Thang Diễn Đạt rồi đọc lại câu đã sửa nhé.",
          userSaid: data.userSaid || trimmed,
          grammarFixed: data.grammarFixed || data.correctedSentence || sample,
          nativeProVersion:
            data.nativeProVersion || data.correctedSentence || sample,
          nativeWhy: data.nativeWhy,
          expressionLadder: data.expressionLadder,
        };
        setEvaluation(payload);
        setStep(2);
        setStatus(null);
        onLyonMessage?.(
          payload.step1Score >= 12 ? "happy" : "encourage",
          payload.lyonFeedback,
        );
      } catch {
        // Offline fallback — still unlock Expression Ladder from sample.
        const fallback: EvaluatePayload = {
          step1Score: tokenCount >= minTokens ? 12 : 6,
          weakWords: [],
          correctedSentence: sample || trimmed,
          lyonFeedback:
            "Lyon dựng thang diễn đạt từ câu mẫu. Đọc lại câu đã sửa nhé!",
          userSaid: trimmed,
          grammarFixed: sample || trimmed,
          nativeProVersion: sample || trimmed,
        };
        setEvaluation(fallback);
        setStep(2);
        setStatus(null);
        onLyonMessage?.("encourage", fallback.lyonFeedback);
      } finally {
        setBusy(false);
      }
    },
    [
      ask,
      busy,
      hints,
      onLyonMessage,
      practiceLocale,
      sample,
      step1Attempt,
      stopRecording,
    ],
  );

  const speech = useSpeechRecognition({
    lang: speechLang,
    act: 4,
    matchAgainst:
      step === 3
        ? evaluation?.correctedSentence || sample || ask
        : sample || ask,
    onFinal: (result) => {
      if (step === 1) {
        void runStep1Evaluate(result.transcript);
      } else if (step === 3) {
        handleStep3Final(result.transcript);
      }
    },
  });

  useEffect(() => {
    onListeningChange(speech.listening);
  }, [speech.listening, onListeningChange]);

  useEffect(() => {
    if (speech.listening) return;
    // Release Gemini mic clip on timeout / no-speech / manual stop
    void audioRecRef.current.stop().catch(() => undefined);
  }, [speech.listening]);

  const toggleMic = async () => {
    if (busy || step === 2) return;
    if (speech.listening) {
      speech.stop();
      void audioRecRef.current.stop().catch(() => undefined);
      if (step === 1) await stopRecording();
      return;
    }
    stopSpeaking();
    setHoldIt(null);
    setStatus("Đang nghe…");
    listenStartedAtRef.current = Date.now();
    if (step === 1) startRecording();
    // Parallel MicRecorder fights Web Speech on phones — skip on mobile
    if (
      (step === 1 || step === 3) &&
      !shouldAvoidParallelMicCapture()
    ) {
      void audioRecRef.current.start();
    }
    onLyonMessage?.("listening", "Suỵt… Lyon đang vểnh tai nghe bạn nè.");
    speech.start();
  };

  const goToStep3 = async () => {
    if (!evaluation) return;
    setStep(3);
    setStep3Attempt(1);
    setBestStep3(0);
    setStatus(null);
    onLyonMessage?.(
      "idle",
      "Đọc lại câu Lyon vừa sửa. Lần này nói rõ, Lyon ghi % liền!",
    );
    finishingRef.current = false;
    await playText(evaluation.correctedSentence, {
      rate: 0.9,
      locale: practiceLocale,
    }).catch(() => undefined);
  };

  const liveText = speech.heardText || userTranscript;
  const wpm = speech.heardText
    ? Math.round(
        (speech.heardText.split(/\s+/).filter(Boolean).length / Math.max(2, 4)) *
          60,
      )
    : 0;
  const sampleTarget =
    step === 3
      ? evaluation?.correctedSentence || sample || ask
      : sample || ask;

  const listening = speech.listening;

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col overflow-hidden ${listening ? "sq-listen-mode" : ""}`}
    >
      <div className="sq-listen-hide shrink-0 px-2.5 pt-2 md:px-3 md:pt-2.5">
        <PowerUpBar
          slowMo={powerUps.slowMo}
          tip={powerUps.tip}
          swap={powerUps.swap}
          disabled={busy}
          onSlowMo={() => {
            if (!spendSlowMo()) return;
            void playText(evaluation?.correctedSentence || sample || ask, {
              rate: 0.65,
              locale: practiceLocale,
            });
          }}
          onTip={() => {
            if (!spendTip()) return;
            setShowFormula(true);
          }}
          onSwap={() => spendSwap()}
        />
      </div>

      <div className="sq-play-stage sq-desktop-fit">
        <aside className="sq-mobile-aside sq-desktop-aside flex min-h-0 flex-col gap-1 overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-[#E8F1FF] via-white to-[#FEF3C7]/40 p-2 shadow-sm">
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
            <LyonMascot
              state={lyon?.state ?? "idle"}
              message={listening ? undefined : lyon?.message}
              size="sm"
              audioLevel={lyon?.audioLevel}
              fever={lyon?.fever}
            />
          </div>
          <PartnerTrustMeter
            trust={partnerTrust}
            topic={topic}
            className="sq-mobile-aside-meter sq-desktop-hide-short w-full shrink-0 !shadow-sm"
          />
        </aside>

        <section className="flex min-h-0 flex-col overflow-hidden">
          <GameCard
            className="flex min-h-0 flex-1 flex-col overflow-hidden !p-2 text-left md:!p-2.5"
            glow="studio"
          >
            <div
              className={`flex shrink-0 flex-wrap items-center gap-1.5 ${listening ? "sq-listen-hide" : ""}`}
            >
              <span className="rounded-full bg-amber-300 px-2.5 py-0.5 font-display text-[10px] font-black uppercase tracking-wide text-amber-950">
                {typeLabel}
              </span>
              {([1, 2, 3] as const).map((n) => (
                <span
                  key={n}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                    step === n
                      ? "bg-brand text-white"
                      : step > n
                        ? "bg-correct text-white"
                        : "bg-slate-100 text-ink-muted"
                  }`}
                >
                  Bước {n}
                </span>
              ))}
              {freeHint ? (
                <span className="rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  Gợi ý: {freeHint}
                </span>
              ) : null}
            </div>

            <div
              className={`mt-1.5 grid min-h-0 flex-1 gap-1.5 overflow-hidden md:grid-cols-5 md:gap-2 ${
                listening ? "sq-listen-scroll" : ""
              }`}
            >
              <div className="flex min-h-0 flex-col gap-1.5 overflow-y-auto md:col-span-3">
                <div
                  className={`rounded-xl bg-gradient-to-br from-[#0B1220] via-[#123A7A] to-[#1E4FA3] p-2.5 text-white ${
                    listening ? "sq-listen-prompt" : ""
                  }`}
                >
                  <p className="font-display text-[10px] font-bold uppercase tracking-wide text-white/70">
                    Tình huống Studio
                  </p>
                  <p className="font-display mt-0.5 text-sm font-black leading-snug md:text-lg">
                    {ask}
                  </p>
                  {question.situationVi && !listening ? (
                    <p className="mt-1 text-xs text-white/65">
                      {question.situationVi}
                    </p>
                  ) : null}
                  <div className={`mt-2 ${listening ? "sq-listen-hide" : ""}`}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        void playSample(question.id, sampleTarget, {
                          rate: step === 3 && step3Attempt > 1 ? 0.7 : 0.9,
                          locale: practiceLocale,
                        }).catch(() =>
                          setStatus("Không phát được — thử lại."),
                        );
                      }}
                      className="btn-3d inline-flex min-h-8 items-center gap-1.5 rounded-lg border-white/30 bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur-sm disabled:opacity-45"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe mẫu
                    </button>
                  </div>
                </div>

                <div className={listening ? "sq-listen-hide" : ""}>
                  <p className="font-display text-[10px] font-bold uppercase tracking-wide text-brand">
                    Gợi ý từ khóa
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {hints.map((kw) => {
                      const hit = includesWord(liveText, kw);
                      return (
                        <span
                          key={kw}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold transition ${
                            hit
                              ? "bg-correct text-white shadow"
                              : "bg-brand-soft text-brand"
                          }`}
                        >
                          {hit ? <Check className="h-3 w-3" /> : null}
                          {kw}
                        </span>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className="mt-2 text-[11px] font-bold text-brand underline"
                    onClick={() => setShowFormula((v) => !v)}
                  >
                    {showFormula ? "Ẩn khung công thức" : "Khung công thức"}
                  </button>
                  {showFormula ? (
                    <div className="mt-1.5">
                      <FlipTipCard
                        frontTitle="Công thức cấu trúc"
                        frontBody={
                          <span className="text-sm">
                            {question.structureFormula || sample}
                          </span>
                        }
                        backTitle="Từ nâng cấp"
                        backBody={
                          <ul className="list-disc space-y-1 pl-4 text-sm">
                            {(question.upgradeVocab ?? []).map((u) => (
                              <li key={u}>{u}</li>
                            ))}
                          </ul>
                        }
                      />
                    </div>
                  ) : null}
                </div>

                {step === 1 && !listening ? (
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="sq-ui inline-flex items-center gap-1.5 text-sm font-extrabold text-brand">
                      <MessageCircle className="h-4 w-4" aria-hidden />
                      Bước 1 — Trả lời tự nhiên
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      Nói ≥ 6 từ. Hệ thống chấm sơ bộ rồi mở Expression Ladder.
                    </p>
                  </div>
                ) : null}

                {step === 2 && evaluation ? (
                  <div className="space-y-1.5">
                    <p className="sq-ui inline-flex items-center gap-1.5 text-sm font-extrabold text-brand">
                      <ListOrdered className="h-4 w-4" aria-hidden />
                      Expression Ladder · {evaluation.step1Score}/25
                    </p>
                    <div className="rounded-xl bg-white px-2.5 py-2 ring-1 ring-slate-100">
                      <p className="text-[10px] font-semibold uppercase text-ink/45">
                        1 · Bạn đã nói
                      </p>
                      <HighlightedTranscript
                        text={(
                          evaluation.userSaid || userTranscript
                        ).replace(/【|】/g, "")}
                        weakWords={evaluation.weakWords}
                        className="mt-1 text-sm font-semibold text-ink"
                      />
                    </div>
                    <div className="rounded-xl bg-brand-soft px-2.5 py-2">
                      <p className="text-[10px] font-semibold uppercase text-brand">
                        2 · Chuẩn ngữ pháp
                      </p>
                      <p className="mt-1 text-sm font-bold text-brand">
                        {evaluation.grammarFixed || evaluation.correctedSentence}
                      </p>
                    </div>
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-2">
                      <p className="text-[10px] font-semibold uppercase text-amber-800">
                        3 · Nâng tầm Công sở Pro
                      </p>
                      <p className="mt-1 text-sm font-bold text-ink">
                        {evaluation.nativeProVersion ||
                          evaluation.correctedSentence}
                      </p>
                    </div>
                    <Button
                      size="md"
                      onClick={() => void goToStep3()}
                      disabled={busy}
                    >
                      Bước 3 · Đọc lại →
                    </Button>
                  </div>
                ) : null}

                {step === 3 && evaluation ? (
                  <div className="rounded-xl bg-brand-soft p-2.5">
                    <p className="sq-ui inline-flex items-center gap-1.5 text-sm font-extrabold text-brand">
                      <Repeat className="h-4 w-4" aria-hidden />
                      Bước 3 — Đọc lại · Lần {step3Attempt}/3
                    </p>
                    <p className="font-display mt-1 text-base font-black text-ink md:text-lg">
                      {evaluation.correctedSentence}
                    </p>
                    {bestStep3 > 0 ? (
                      <p className="mt-1 text-xs font-semibold text-correct">
                        Điểm tốt nhất: {bestStep3}/15
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div
                className={`flex min-h-0 flex-col items-center justify-center gap-1 md:col-span-2 ${
                  listening ? "max-md:hidden" : ""
                }`}
              >
                <StudioCameraHud
                  ref={videoRef}
                  recording={step === 1 && listening}
                  listening={listening}
                  wpm={wpm}
                  size="md"
                />
                {cameraError ? (
                  <p className="text-center text-[10px] text-accent">
                    {cameraError}
                  </p>
                ) : (
                  <p className="text-center text-[10px] text-ink-muted">
                    {listening
                      ? "● Đang ghi · Studio"
                      : "Camera · tốc độ nói (WPM)"}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-auto shrink-0 space-y-1 pt-2 max-md:hidden">
              <HeardBanner
                text={speech.heardText}
                confidence={speech.finalTranscript ? speech.confidence : null}
                listening={listening}
              />
              {status && !listening ? (
                <p className="text-center text-xs font-semibold text-brand">
                  {status}
                </p>
              ) : null}
              {speech.error ? (
                <p className="text-center text-xs text-accent">{speech.error}</p>
              ) : null}
            </div>
            {speech.error ? (
              <p className="mt-1 text-center text-xs text-accent md:hidden">
                {speech.error}
              </p>
            ) : null}
          </GameCard>
        </section>
      </div>

      <PlayBottomDock
        listening={listening}
        micDisabled={busy || step === 2}
        onMic={() => void toggleMic()}
        heardText={speech.heardText}
        confidence={speech.finalTranscript ? speech.confidence : null}
        status={
          listening
            ? undefined
            : status
              ? status
              : (
                  <>
                    Bước {step}/3
                    {step === 3 ? ` · Lần ${step3Attempt}/3` : ""}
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
          void playText(sample || ask, {
            rate: 0.7,
            locale: practiceLocale,
          });
        }}
      />

      <ManualGradeBar
        emphasize={speech.forceManual}
        disabled={busy || finishingRef.current}
        onPass={() => {
          if (finishingRef.current) return;
          if (step === 3 && evaluation) {
            completeRound4(12, speech.heardText || userTranscript, "Bạn tự chấm Đạt.");
            return;
          }
          onComplete(
            manualPass({
              question,
              attempt: step1Attempt,
              heardText: speech.heardText || userTranscript,
            }),
          );
        }}
        onFail={() => {
          if (finishingRef.current) return;
          onComplete(
            manualFail({
              question,
              attempt: step1Attempt,
              heardText: speech.heardText || userTranscript,
            }),
          );
        }}
      />
    </div>
  );
}
