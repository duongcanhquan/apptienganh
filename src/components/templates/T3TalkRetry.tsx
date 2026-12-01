"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HeardBanner } from "@/components/HeardBanner";
import { HighlightedTranscript } from "@/components/HighlightedTranscript";
import { ManualGradeBar } from "@/components/ManualGradeBar";
import { MicButton } from "@/components/MicButton";
import { Button } from "@/components/ui/Button";
import { GameCard } from "@/components/ui/GameCard";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { includesWord, sentenceMatchRatio } from "@/lib/pronunciation";
import {
  finalizeRound4,
  scoreRound4Step3,
  type ScoreOutcome,
} from "@/lib/roundScoring";
import { playRetry } from "@/lib/sfx";
import { playText, stopSpeaking } from "@/lib/tts";
import type { BankQuestion, LyonMood } from "@/types/game";
import { QUESTION_TYPE_LABELS } from "@/types/game";
import { FlipTipCard } from "@/components/FlipTipCard";
import { HoldItOverlay } from "@/components/HoldItOverlay";
import {
  PartnerTrustMeter,
  trustDeltaFromTranscript,
} from "@/components/PartnerTrustMeter";
import { PowerUpBar } from "@/components/PowerUpBar";
import { StudioCameraHud } from "@/components/StudioCameraHud";
import { useGame } from "@/context/GameContext";
import { MicRecorder } from "@/lib/micRecorder";
import { evaluateAudioClip } from "@/lib/recordAudio";

type Step = 1 | 2 | 3;

type EvaluatePayload = {
  step1Score: number;
  weakWords: string[];
  correctedSentence: string;
  lyonFeedback: string;
};

type Props = {
  question: BankQuestion;
  onComplete: (result: ScoreOutcome) => void;
  onListeningChange: (listening: boolean) => void;
  onLyonMessage?: (mood: LyonMood, message: string) => void;
};

function pickMimeType(): string {
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  for (const t of candidates) {
    if (
      typeof MediaRecorder !== "undefined" &&
      MediaRecorder.isTypeSupported(t)
    ) {
      return t;
    }
  }
  return "";
}

export function T3TalkRetry({
  question,
  onComplete,
  onListeningChange,
  onLyonMessage,
}: Props) {
  const {
    powerUps,
    useSlowMo,
    useTip,
    useSwap,
    boons,
    partnerTrust,
    topic,
    adjustPartnerTrust,
    pushIntonation,
  } = useGame();
  const [step, setStep] = useState<Step>(1);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [step3Attempt, setStep3Attempt] = useState<1 | 2>(1);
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

  const ask = question.situation || question.sampleAnswer || "";
  const hints =
    question.hintKeywords?.length
      ? question.hintKeywords
      : question.keywords ?? [];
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
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: { facingMode: "user" },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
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
          "Không mở được camera — vẫn có thể nói vào mic và tự chấm.",
        );
      }
    }

    void openCamera();
    onLyonMessage?.("idle", "Answer my question. Use the hint words!");

    return () => {
      cancelled = true;
      stopSpeaking();
      recorderRef.current?.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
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

  const runEvaluation = useCallback(
    async (transcript: string, clipUrl: string | null) => {
      setBusy(true);
      setStatus("Lyon đang chấm câu trả lời…");
      onLyonMessage?.("idle", "Let me check your answer…");

      try {
        const res = await fetch("/api/evaluate-r4", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: ask,
            hints,
            sampleAnswer: sample,
            userTranscript: transcript,
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as EvaluatePayload;
        setEvaluation(data);
        setUserTranscript(transcript);
        setStep(2);
        setStatus(null);
        onLyonMessage?.("encourage", data.lyonFeedback);

        // Read weak words then corrected sentence
        stopSpeaking();
        for (const w of data.weakWords.slice(0, 2)) {
          await playText(w, { rate: 0.85 }).catch(() => undefined);
        }
        await playText(data.correctedSentence, { rate: 0.95 }).catch(
          () => undefined,
        );
        void clipUrl;
      } catch (err) {
        console.error(err);
        setStatus("Không gọi được AI — dùng câu mẫu để luyện tiếp.");
        const fallback: EvaluatePayload = {
          step1Score: 10,
          weakWords: [],
          correctedSentence: sample || transcript,
          lyonFeedback: "Let’s practice this model sentence.",
        };
        setEvaluation(fallback);
        setUserTranscript(transcript);
        setStep(2);
        onLyonMessage?.("encourage", fallback.lyonFeedback);
        await playText(fallback.correctedSentence, { rate: 0.95 }).catch(
          () => undefined,
        );
      } finally {
        setBusy(false);
      }
    },
    [ask, hints, onLyonMessage, sample],
  );

  const completeRound4 = useCallback(
    (step3Score: number, heard: string, feedback: string) => {
      if (finishingRef.current || !evaluation) return;
      finishingRef.current = true;
      const outcome = finalizeRound4({
        step1Score: evaluation.step1Score,
        step3Score,
        heardText: heard,
        feedback,
        weakWords: evaluation.weakWords,
        correctedSentence: evaluation.correctedSentence,
        userTranscript,
        videoUrl,
      });
      onComplete(outcome);
    },
    [evaluation, onComplete, userTranscript, videoUrl],
  );

  const handleStep1Final = useCallback(
    async (transcript: string) => {
      const clip = await stopRecording();
      setUserTranscript(transcript);
      adjustPartnerTrust(
        trustDeltaFromTranscript(
          transcript,
          question.upgradeVocab,
          hints,
        ),
      );
      const audioClip = await audioRecRef.current.stop();
      if (audioClip) {
        const audio = await evaluateAudioClip({
          audioBase64: audioClip.base64,
          mimeType: audioClip.mimeType,
          expectedText: sample || ask,
          act: 4,
        });
        if (audio) {
          pushIntonation(audio.intonationScore);
          if (audio.criticalError) {
            setHoldIt({
              errors: audio.pronunciationErrors,
              feedbackVi: audio.feedbackVi,
              highlight: audio.improvedSentence,
            });
            adjustPartnerTrust(-8);
          }
        }
      }
      await runEvaluation(transcript, clip);
    },
    [
      adjustPartnerTrust,
      ask,
      hints,
      pushIntonation,
      question.upgradeVocab,
      runEvaluation,
      sample,
      stopRecording,
    ],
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
      if (good || step3Attempt === 2) {
        completeRound4(
          nextBest,
          transcript,
          good || nextBest >= 10
            ? "Much better! Your pronunciation improved."
            : "Keep practicing — here’s your score.",
        );
        return;
      }

      playRetry();
      setStep3Attempt(2);
      setStatus(
        `Khớp ${(ratio * 100).toFixed(0)}% · Thử đọc lại lần 2 (chậm hơn một chút).`,
      );
      onLyonMessage?.(
        "encourage",
        "Almost! Listen again, then repeat the whole sentence.",
      );
      void playText(evaluation.correctedSentence, { rate: 0.75 });
    },
    [
      bestStep3,
      completeRound4,
      evaluation,
      onLyonMessage,
      step3Attempt,
    ],
  );

  const speech = useSpeechRecognition({
    lang: "en-US",
    act: 4,
    onFinal: (result) => {
      if (step === 1) {
        void handleStep1Final(result.transcript);
      } else if (step === 3) {
        handleStep3Final(result.transcript);
      }
    },
  });

  useEffect(() => {
    onListeningChange(speech.listening);
  }, [speech.listening, onListeningChange]);

  const toggleMic = async () => {
    if (busy || step === 2) return;
    if (speech.listening) {
      speech.stop();
      if (step === 1) await stopRecording();
      return;
    }
    stopSpeaking();
    setHoldIt(null);
    if (step === 1) startRecording();
    if (step === 1 || step === 3) void audioRecRef.current.start();
    onLyonMessage?.("listening", "I’m listening…");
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
      "Now read the corrected sentence out loud. This step is required!",
    );
    await playText(evaluation.correctedSentence, { rate: 0.9 }).catch(
      () => undefined,
    );
  };

  const liveText = speech.heardText || userTranscript;

  return (
    <div className="relative flex flex-col items-center gap-4 text-center">
      <PartnerTrustMeter
        trust={partnerTrust}
        topic={topic}
        className="w-full max-w-4xl !bg-white/95"
      />
      <PowerUpBar
        slowMo={powerUps.slowMo}
        tip={powerUps.tip}
        swap={powerUps.swap}
        disabled={busy}
        onSlowMo={() => {
          if (!useSlowMo()) return;
          void playText(evaluation?.correctedSentence || sample || ask, {
            rate: 0.65,
          });
        }}
        onTip={() => {
          if (!useTip()) return;
          setShowFormula(true);
        }}
        onSwap={() => useSwap()}
      />

      <span className="rounded-full bg-amber-300 px-3 py-1 font-display text-xs font-black uppercase tracking-wide text-amber-950">
        {typeLabel}
      </span>
      {freeHint ? (
        <p className="rounded-full bg-emerald-500/90 px-3 py-1 text-xs font-bold text-white">
          Boon Gợi ý: {freeHint}
        </p>
      ) : null}

      <div className="grid w-full max-w-4xl gap-3 md:grid-cols-2">
        <GameCard
          className="!bg-gradient-to-br !from-[#0B1226] !to-brand text-left text-white"
          glow="studio"
        >
          <p className="font-display text-xs font-bold uppercase tracking-wide text-white/70">
            Tình huống Studio
          </p>
          <p className="font-display mt-2 text-xl font-black leading-snug md:text-2xl">
            {ask}
          </p>
          {question.situationVi ? (
            <p className="mt-2 text-sm text-white/65">{question.situationVi}</p>
          ) : null}
        </GameCard>
        <GameCard className="text-left">
          <p className="font-display text-xs font-bold uppercase tracking-wide text-brand">
            Keywords gợi ý
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {hints.map((kw) => {
              const hit = includesWord(liveText, kw);
              return (
                <span
                  key={kw}
                  className={`rounded-full px-3 py-1 text-sm font-bold transition ${
                    hit
                      ? "bg-correct text-white shadow"
                      : "bg-brand-soft text-brand"
                  }`}
                >
                  {hit ? "✓ " : ""}
                  {kw}
                </span>
              );
            })}
          </div>
          <button
            type="button"
            className="mt-4 text-xs font-bold text-brand underline"
            onClick={() => setShowFormula((v) => !v)}
          >
            {showFormula ? "Ẩn công thức" : "Mở structureFormula"}
          </button>
        </GameCard>
      </div>

      {showFormula ? (
        <div className="w-full max-w-4xl">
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

      <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold md:text-sm">
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={`rounded-full px-3 py-1 ${
              step === n
                ? "bg-brand text-white"
                : step > n
                  ? "bg-correct/20 text-correct"
                  : "bg-white/70 text-brand/60"
            }`}
          >
            Bước {n}
          </span>
        ))}
      </div>

      <StudioCameraHud
        ref={videoRef}
        recording={step === 1 && speech.listening}
        listening={speech.listening}
        wpm={
          speech.heardText
            ? Math.round(
                (speech.heardText.split(/\s+/).filter(Boolean).length /
                  Math.max(2, 4)) *
                  60,
              )
            : 0
        }
        className="mb-2"
      />
      {cameraError ? (
        <p className="text-sm text-accent">{cameraError}</p>
      ) : (
        <p className="text-sm text-white/80 drop-shadow">
          {step === 1 ? "Studio HUD · REC khi bấm mic" : "Gương khẩu hình Studio"}
        </p>
      )}

      {step === 1 ? (
        <>
          <MicButton
            listening={speech.listening}
            disabled={busy}
            onClick={() => void toggleMic()}
            label="Bấm mic để trả lời"
          />
          <p className="text-sm text-white/85">
            Bước 1 · Trả lời bằng một câu hoàn chỉnh (≥ 6 từ)
          </p>
        </>
      ) : null}

      {/* STEP 2 */}
      {step === 2 && evaluation ? (
        <div className="flex w-full max-w-3xl flex-col gap-4 text-left">
          <div className="rounded-3xl bg-white px-5 py-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand">
              Câu bạn vừa nói · Điểm bước 1: {evaluation.step1Score}/25
            </p>
            <HighlightedTranscript
              text={userTranscript}
              weakWords={evaluation.weakWords}
              className="mt-2 text-xl font-semibold text-ink"
            />
          </div>
          <div className="rounded-3xl bg-brand-soft px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand">
              Câu chỉnh sửa
            </p>
            <p className="mt-2 text-xl font-bold text-brand">
              {evaluation.correctedSentence}
            </p>
            {evaluation.weakWords.length > 0 ? (
              <p className="mt-2 text-sm text-accent">
                Từ cần chú ý: {evaluation.weakWords.join(", ")}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button
              size="md"
              variant="secondary"
              disabled={busy}
              onClick={() => {
                void (async () => {
                  for (const w of evaluation.weakWords) {
                    await playText(w, { rate: 0.85 }).catch(() => undefined);
                  }
                  await playText(evaluation.correctedSentence, {
                    rate: 0.95,
                  }).catch(() => undefined);
                })();
              }}
            >
              Nghe lại mẫu
            </Button>
            <Button onClick={() => void goToStep3()} disabled={busy}>
              Bước 3 · Đọc lại
            </Button>
          </div>
        </div>
      ) : null}

      {/* STEP 3 */}
      {step === 3 && evaluation ? (
        <>
          <div className="w-full max-w-3xl rounded-3xl bg-brand-soft px-5 py-4">
            <p className="text-sm font-semibold text-brand">Đọc lại câu này</p>
            <p className="mt-2 text-2xl font-bold text-ink">
              {evaluation.correctedSentence}
            </p>
          </div>
          <MicButton
            listening={speech.listening}
            disabled={busy}
            onClick={() => void toggleMic()}
            label="Bấm mic để đọc lại"
          />
          <p className="text-sm text-white/85">
            Bước 3 bắt buộc · Lần đọc {step3Attempt}/2 · ≥80%=15đ · 60–79%=10đ ·
            &lt;60%=5đ
          </p>
          <Button
            size="md"
            variant="ghost"
            onClick={() =>
              void playText(evaluation.correctedSentence, {
                rate: step3Attempt === 2 ? 0.7 : 0.9,
              })
            }
          >
            Nghe mẫu
          </Button>
        </>
      ) : null}

      <HeardBanner
        text={speech.heardText}
        confidence={speech.finalTranscript ? speech.confidence : null}
        listening={speech.listening}
      />
      {status ? (
        <p className="text-lg font-semibold text-brand">{status}</p>
      ) : null}
      {speech.error ? (
        <p className="text-sm text-accent">{speech.error}</p>
      ) : null}

      <ManualGradeBar
        disabled={busy}
        emphasize={speech.forceManual}
        onPass={() => {
          if (step === 1) {
            const fake =
              sample ||
              `I usually practice English with friends at weekends.`;
            void handleStep1Final(fake);
            return;
          }
          if (step === 2) {
            void goToStep3();
            return;
          }
          completeRound4(
            15,
            evaluation?.correctedSentence ?? "(tự chấm)",
            "Much better! Your pronunciation improved.",
          );
        }}
        onFail={() => {
          if (step === 1) {
            playRetry();
            void handleStep1Final("I like it.");
            return;
          }
          if (step === 3) {
            if (step3Attempt === 1) {
              playRetry();
              setStep3Attempt(2);
              setStatus("Thử đọc lại lần 2.");
              return;
            }
            completeRound4(
              Math.max(bestStep3, 5),
              speech.heardText || "(tự chấm)",
              "Keep practicing — here’s your score.",
            );
          }
        }}
      />

      <HoldItOverlay
        open={Boolean(holdIt)}
        errors={holdIt?.errors ?? []}
        feedbackVi={holdIt?.feedbackVi}
        highlight={holdIt?.highlight}
        onRetry={() => {
          setHoldIt(null);
          void playText(sample || ask, { rate: 0.7 });
        }}
      />
    </div>
  );
}
