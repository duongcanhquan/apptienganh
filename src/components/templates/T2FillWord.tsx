"use client";

import { CaseSensitive, Lightbulb, TextQuote } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FlipTipCard } from "@/components/FlipTipCard";
import { HeardBanner } from "@/components/HeardBanner";
import { LyonMascot, type LyonState } from "@/components/LyonMascot";
import {
  PartnerTrustMeter,
  trustDeltaFromTranscript,
} from "@/components/PartnerTrustMeter";
import { PlayBottomDock } from "@/components/PlayBottomDock";
import { PowerUpBar } from "@/components/PowerUpBar";
import { SampleListenBar } from "@/components/SampleListenBar";
import { GameCard } from "@/components/ui/GameCard";
import { useGame } from "@/context/GameContext";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import {
  fillBlankSentence,
  getAnswerIpa,
} from "@/lib/pronunciation";
import {
  finalizeRound3,
  manualFail,
  scoreRound3Sentence,
  scoreRound3Word,
  type ScoreOutcome,
} from "@/lib/roundScoring";
import { playRetry } from "@/lib/sfx";
import { playSample, playText, stopSpeaking } from "@/lib/tts";
import type { BankQuestion } from "@/types/game";

type Step = "word" | "sentence";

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

export function T2FillWord({
  question,
  attempt,
  onAttemptChange,
  onComplete,
  onListeningChange,
  lyon,
}: Props) {
  const {
    powerUps,
    spendSlowMo,
    spendTip,
    spendSwap,
    boons,
    partnerTrust,
    topic,
    adjustPartnerTrust,
  } = useGame();
  const [showTip, setShowTip] = useState(false);
  const [revealedHint] = useState(() => {
    const kws = question.keywords?.length
      ? question.keywords
      : question.answer
        ? [question.answer]
        : [];
    return boons.keywordHint ? kws[0] ?? null : null;
  });
  const answer = question.answer ?? "";
  const blank = question.blankSentence ?? "";
  const fullSentence = fillBlankSentence(blank, answer);
  const ipa = getAnswerIpa(answer, question.ipa);

  const [step, setStep] = useState<Step>("word");
  const [wordPassed, setWordPassed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [extraHint, setExtraHint] = useState(false);
  const heardParts = useRef<{ word: string; sentence: string }>({
    word: "",
    sentence: "",
  });
  const finishingRef = useRef(false);

  const resetAttemptLocal = useCallback(() => {
    setStep("word");
    setWordPassed(false);
    setStatus(null);
    heardParts.current = { word: "", sentence: "" };
  }, []);

  const finishAttempt = useCallback(
    async (
      wordOk: boolean,
      sentenceOk: boolean,
      heardText: string,
      next: "complete" | "retry",
    ) => {
      if (finishingRef.current) return;
      finishingRef.current = true;
      setBusy(true);

      const outcome = finalizeRound3({
        question,
        attempt,
        wordPassed: wordOk,
        sentencePassed: sentenceOk,
        heardText,
      });

      if (next === "retry") {
        playRetry();
        setExtraHint(true);
        setStatus(outcome.feedback);
        onAttemptChange(2);
        resetAttemptLocal();
        // Script: show first letter + IPA on attempt 2; keep clue.
        finishingRef.current = false;
        setBusy(false);
        return;
      }

      if (!outcome.passed) {
        await playText(`The word is ${answer}. ${fullSentence}`, {
          rate: 1,
        }).catch(() => undefined);
      } else {
        await playText(`Yes! The word is ${answer}. ${fullSentence}`, {
          rate: 1,
        }).catch(() => undefined);
      }

      adjustPartnerTrust(
        trustDeltaFromTranscript(heardText, null, question.keywords) +
          (wordOk && sentenceOk ? 10 : wordOk ? 3 : -12),
      );
      onComplete(outcome);
      finishingRef.current = false;
      setBusy(false);
    },
    [
      adjustPartnerTrust,
      answer,
      attempt,
      fullSentence,
      onAttemptChange,
      onComplete,
      question,
      resetAttemptLocal,
    ],
  );

  const speech = useSpeechRecognition({
    lang: "en-US",
    act: 3,
    onFinal: (result) => {
      if (step === "word") {
        const { passed, heardText } = scoreRound3Word({
          question,
          transcript: result.transcript,
        });
        heardParts.current.word = heardText;
        if (passed) {
          setWordPassed(true);
          setStep("sentence");
          setStatus("Đọc cả câu.");
        } else if (attempt === 1) {
          void finishAttempt(false, false, heardText, "retry");
        } else {
          void finishAttempt(false, false, heardText, "complete");
        }
        return;
      }

      const sentence = scoreRound3Sentence({
        question,
        transcript: result.transcript,
      });
      heardParts.current.sentence = sentence.heardText;
      const heard = [heardParts.current.word, sentence.heardText]
        .filter(Boolean)
        .join(" | ");

      const raw = (wordPassed ? 15 : 0) + (sentence.passed ? 15 : 0);
      // Full fail on attempt 1 → retry; otherwise finalize (partial or full).
      if (raw === 0 && attempt === 1) {
        void finishAttempt(false, false, heard, "retry");
        return;
      }
      void finishAttempt(wordPassed, sentence.passed, heard, "complete");
    },
  });

  useEffect(() => {
    onListeningChange(speech.listening);
  }, [speech.listening, onListeningChange]);

  useEffect(() => {
    finishingRef.current = false;
    resetAttemptLocal();
    setExtraHint(attempt === 2);
    speech.reset();
    stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id, attempt]);

  const toggleMic = () => {
    if (busy) return;
    if (speech.listening) {
      speech.stop();
      setStatus(null);
      return;
    }
    stopSpeaking();
    setStatus("Đang nghe…");
    speech.start();
  };

  const showHint = extraHint || attempt === 2;
  const blankParts = (question.blankSentence ?? "").split(/(____)/);
  const keywords = question.keywords?.length
    ? question.keywords
    : answer
      ? [answer]
      : [];
  const heardLower = (speech.heardText || "").toLowerCase();
  const hitKeywords = keywords.filter((k) =>
    heardLower.includes(k.toLowerCase()),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="shrink-0 px-2.5 pt-2 md:px-3 md:pt-2.5">
        <PowerUpBar
          slowMo={powerUps.slowMo}
          tip={powerUps.tip}
          swap={powerUps.swap}
          disabled={busy}
          onSlowMo={() => {
            if (!spendSlowMo()) return;
            void playText(fullSentence, { rate: 0.65 });
          }}
          onTip={() => {
            if (!spendTip()) return;
            setShowTip(true);
          }}
          onSwap={() => spendSwap()}
        />
      </div>

      <div className="sq-play-stage sq-desktop-fit">
        <aside className="sq-mobile-aside sq-desktop-aside flex min-h-0 flex-col gap-1 overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-[#E8F1FF] via-white to-[#FEF3C7]/40 p-2 shadow-sm">
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
            <LyonMascot
              state={lyon?.state ?? "idle"}
              message={lyon?.message}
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
            className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col justify-center overflow-hidden !p-4 text-center md:!p-6"
            glow={wordPassed ? "correct" : "none"}
          >
            {revealedHint ? (
              <p className="sq-ui mb-2 inline-flex items-center gap-1.5 self-center rounded-full bg-emerald-50 px-3 py-1 text-sm font-extrabold text-emerald-700 ring-1 ring-emerald-200">
                <Lightbulb className="h-4 w-4" aria-hidden />
                Boon Gợi ý: {revealedHint}
              </p>
            ) : null}
            <p className="rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2 text-left text-sm italic text-[#475569] md:text-base">
              “{question.clue}”
            </p>
            <SampleListenBar
              className="mt-2"
              disabled={busy}
              onListenWord={() => {
                void playSample(question.id, answer, { rate: 1 }).catch(() =>
                  setStatus("Không phát được — thử lại."),
                );
              }}
              onListenSentence={
                fullSentence
                  ? () => {
                      void playText(fullSentence, { rate: 0.95 }).catch(() =>
                        setStatus("Không phát được câu — thử lại."),
                      );
                    }
                  : undefined
              }
              wordLabel="Nghe từ"
              sentenceLabel="Nghe câu"
            />
            <p className="font-display mt-4 text-2xl font-extrabold leading-snug text-[#0B1220] md:text-4xl">
              {blankParts.map((part, i) => {
                if (part === "____") {
                  if (wordPassed) {
                    return (
                      <motion.span
                        key={i}
                        initial={{ y: -24, opacity: 0, scale: 0.7 }}
                        animate={{ y: 0, opacity: 1, scale: 1 }}
                        className="mx-1 inline-block rounded-xl bg-emerald-50 px-2 text-[#10B981]"
                      >
                        {answer}
                      </motion.span>
                    );
                  }
                  return (
                    <span
                      key={i}
                      className="animate-sq-blink mx-1 inline-block min-w-[4.5rem] rounded-xl border border-dashed border-[#1E4FA3] bg-[#EFF6FF] px-2 text-[#1E4FA3]"
                    >
                      ____
                    </span>
                  );
                }
                return <span key={i}>{part}</span>;
              })}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {keywords.map((k) => {
                const hit =
                  hitKeywords.includes(k) ||
                  (wordPassed && k.toLowerCase() === answer.toLowerCase());
                return (
                  <span
                    key={k}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition md:text-xs ${
                      hit
                        ? "bg-[#10B981] text-white shadow"
                        : "bg-[#EFF6FF] text-[#1E4FA3]"
                    }`}
                  >
                    {hit ? "✓ " : ""}
                    {k}
                  </span>
                );
              })}
            </div>
            {showHint ? (
              <div className="mt-2 space-y-1 text-sm font-semibold text-[#D32F2F]">
                <p className="sq-ui inline-flex items-center gap-1.5">
                  <Lightbulb className="h-4 w-4" aria-hidden />
                  Gợi ý: “{answer ? `${answer[0].toUpperCase()}…` : "?"}”
                </p>
                {ipa ? (
                  <p className="font-ipa text-center text-2xl font-semibold text-[#1E4FA3]">
                    {ipa}
                  </p>
                ) : null}
              </div>
            ) : null}
            {step === "sentence" ? (
              <p className="mt-3 text-center text-lg font-bold leading-relaxed text-[#1E4FA3] md:text-2xl">
                {fullSentence}
              </p>
            ) : null}
            {showTip ? (
              <div className="mt-2">
                <FlipTipCard
                  frontTitle="Câu điền từ"
                  frontBody={<span>{question.blankSentence}</span>}
                  backTitle="Ngữ pháp / mẹo"
                  backBody={
                    question.grammarNote ||
                    `Đáp án: ${answer}. Đọc cả câu sau khi điền.`
                  }
                  flipped
                />
              </div>
            ) : null}
            <ol className="sq-ui mt-2 flex justify-center gap-3 text-sm font-bold text-[#64748B]">
              <li
                className={`inline-flex items-center gap-1 ${step === "word" ? "text-[#1E4FA3]" : ""}`}
              >
                <CaseSensitive className="h-4 w-4" aria-hidden />
                1. Từ {wordPassed ? "✓" : ""}
              </li>
              <li
                className={`inline-flex items-center gap-1 ${step === "sentence" ? "text-[#1E4FA3]" : ""}`}
              >
                <TextQuote className="h-4 w-4" aria-hidden />
                2. Câu đầy đủ
              </li>
            </ol>
            <HeardBanner
              text={speech.heardText}
              confidence={speech.finalTranscript ? speech.confidence : null}
              listening={speech.listening}
            />
            {status ? (
              <p className="mt-1 text-xs font-semibold text-[#1E4FA3]">{status}</p>
            ) : null}
            {speech.error ? (
              <p className="mt-1 text-xs text-[#D32F2F]">{speech.error}</p>
            ) : null}
          </GameCard>
        </section>
      </div>

      <PlayBottomDock
        listening={speech.listening}
        micDisabled={busy}
        onMic={toggleMic}
        status={
          status ? (
            status
          ) : (
            <>
              Lượt {attempt}/2 · {step === "word" ? "Từ" : "Câu"}
            </>
          )
        }
        manualEmphasize={speech.forceManual}
        manualDisabled={busy}
        onManualPass={() => {
          void finishAttempt(
            true,
            true,
            speech.heardText || "(tự chấm: Đạt)",
            "complete",
          );
        }}
        onManualFail={() => {
          const outcome = manualFail({
            question,
            attempt,
            heardText: speech.heardText,
          });
          if (attempt === 1) {
            playRetry();
            setExtraHint(true);
            setStatus(outcome.feedback);
            onAttemptChange(2);
            resetAttemptLocal();
            return;
          }
          void (async () => {
            await playText(`The word is ${answer}. ${fullSentence}`, {
              rate: 1,
            }).catch(() => undefined);
            onComplete(outcome);
          })();
        }}
      />
    </div>
  );
}
