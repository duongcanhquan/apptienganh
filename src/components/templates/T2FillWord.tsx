"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FlipTipCard } from "@/components/FlipTipCard";
import { HeardBanner } from "@/components/HeardBanner";
import { ManualGradeBar } from "@/components/ManualGradeBar";
import { MicButton } from "@/components/MicButton";
import {
  PartnerTrustMeter,
  trustDeltaFromTranscript,
} from "@/components/PartnerTrustMeter";
import { PowerUpBar } from "@/components/PowerUpBar";
import { Button } from "@/components/ui/Button";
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
};

export function T2FillWord({
  question,
  attempt,
  onAttemptChange,
  onComplete,
  onListeningChange,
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
          setStatus("Good! Now read the full sentence.");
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
      return;
    }
    stopSpeaking();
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
    <div className="relative flex flex-col items-center gap-4 text-center">
      <PartnerTrustMeter
        trust={partnerTrust}
        topic={topic}
        className="w-full max-w-3xl"
      />
      <PowerUpBar
        slowMo={powerUps.slowMo}
        tip={powerUps.tip}
        swap={powerUps.swap}
        disabled={busy}
        onSlowMo={() => {
          if (!useSlowMo()) return;
          void playText(fullSentence, { rate: 0.65 });
        }}
        onTip={() => {
          if (!useTip()) return;
          setShowTip(true);
        }}
        onSwap={() => useSwap()}
      />
      {revealedHint ? (
        <p className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
          Boon Gợi ý: {revealedHint}
        </p>
      ) : null}

      <GameCard className="w-full max-w-3xl" glow={wordPassed ? "correct" : "none"}>
        <p className="font-display text-2xl font-bold leading-snug text-brand md:text-4xl">
          {blankParts.map((part, i) => {
            if (part === "____") {
              if (wordPassed) {
                return (
                  <motion.span
                    key={i}
                    initial={{ y: -24, opacity: 0, scale: 0.7 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    className="mx-1 inline-block rounded-xl bg-correct/15 px-2 text-correct"
                  >
                    {answer}
                  </motion.span>
                );
              }
              return (
                <span
                  key={i}
                  className="animate-sq-blink mx-1 inline-block min-w-[4.5rem] rounded-xl border-b-4 border-accent bg-accent/10 px-2 text-accent"
                >
                  ____
                </span>
              );
            }
            return <span key={i}>{part}</span>;
          })}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {keywords.map((k) => {
            const hit = hitKeywords.includes(k) || (wordPassed && k.toLowerCase() === answer.toLowerCase());
            return (
              <span
                key={k}
                className={`rounded-full px-3 py-1 text-xs font-bold transition md:text-sm ${
                  hit
                    ? "bg-correct text-white shadow"
                    : "bg-brand-soft text-brand"
                }`}
              >
                {k}
              </span>
            );
          })}
        </div>
        <p className="mt-5 rounded-2xl bg-white px-4 py-3 text-base text-ink/75 md:text-lg">
          Clue: {question.clue}
        </p>
        {showHint ? (
          <div className="mt-4 space-y-2 text-lg font-semibold text-accent">
            <p>
              Gợi ý thêm: bắt đầu bằng “
              {answer ? `${answer[0].toUpperCase()}…` : "?"}”
            </p>
            {ipa ? <p className="font-ipa text-2xl">{ipa}</p> : null}
          </div>
        ) : null}
        {step === "sentence" ? (
          <p className="mt-5 text-lg font-bold text-brand md:text-xl">
            Đọc cả câu: {fullSentence}
          </p>
        ) : null}
      </GameCard>

      {showTip ? (
        <div className="w-full max-w-3xl">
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

      <ol className="space-y-1 text-left text-sm text-ink/70 md:text-base">
        <li className={step === "word" ? "font-bold text-brand" : ""}>
          1. Nói từ còn thiếu {wordPassed ? "✓" : ""}
        </li>
        <li className={step === "sentence" ? "font-bold text-brand" : ""}>
          2. Đọc to cả câu hoàn chỉnh
        </li>
      </ol>

      <MicButton
        listening={speech.listening}
        disabled={busy}
        onClick={toggleMic}
      />
      <p className="text-sm text-ink/60">
        Lượt thử {attempt}/2 · Bước {step === "word" ? "1 – từ" : "2 – câu"}
      </p>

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

      <Button
        size="md"
        variant="ghost"
        disabled={busy}
        onClick={() => {
          void playSample(question.id, answer, { rate: 1 });
        }}
      >
        Nghe đáp án (mẫu)
      </Button>

      <ManualGradeBar
        disabled={busy}
        emphasize={speech.forceManual}
        onPass={() => {
          void finishAttempt(
            true,
            true,
            speech.heardText || "(tự chấm: Đạt)",
            "complete",
          );
        }}
        onFail={() => {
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
