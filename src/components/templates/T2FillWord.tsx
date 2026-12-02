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
  AUTO_PASS_PERCENT,
  manualFail,
  manualPass,
  scoreFromPercent,
  scoreSpokenAttempt,
  type ScoreOutcome,
} from "@/lib/roundScoring";
import { getPracticeLocaleConfig } from "@/lib/practiceLocale";
import { playRetry } from "@/lib/sfx";
import { playSample, playText, stopSpeaking } from "@/lib/tts";
import type { BankQuestion } from "@/types/game";
import { ManualGradeBar } from "@/components/ManualGradeBar";

type Step = "word" | "sentence";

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
    practiceLocale,
    spendSlowMo,
    spendTip,
    spendSwap,
    boons,
    partnerTrust,
    topic,
    adjustPartnerTrust,
  } = useGame();
  const speechLang = getPracticeLocaleConfig(practiceLocale).speechLang;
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
  const wordPercentRef = useRef(0);
  const scoringLockRef = useRef(false);
  const finishingRef = useRef(false);

  const resetAttemptLocal = useCallback(() => {
    setStep("word");
    setWordPassed(false);
    setStatus(null);
    wordPercentRef.current = 0;
    scoringLockRef.current = false;
    finishingRef.current = false;
  }, []);

  const finishQuestion = useCallback(
    (outcome: ScoreOutcome, heard: string) => {
      if (finishingRef.current) return;
      finishingRef.current = true;
      adjustPartnerTrust(
        trustDeltaFromTranscript(heard, null, question.keywords) +
          (outcome.passed ? 10 : -4),
      );
      onComplete(outcome);
      void playText(fullSentence || answer, {
        rate: 1,
        locale: practiceLocale,
      }).catch(() => undefined);
    },
    [
      adjustPartnerTrust,
      answer,
      fullSentence,
      onComplete,
      practiceLocale,
      question.keywords,
    ],
  );

  const speech = useSpeechRecognition({
    lang: speechLang,
    act: 3,
    matchAgainst: step === "sentence" ? fullSentence || answer : answer,
    onFinal: (result) => {
      if (scoringLockRef.current) return;
      scoringLockRef.current = true;
      const sayingSentence = step === "sentence";
      const expected = sayingSentence ? fullSentence || answer : answer;
      const outcome = scoreSpokenAttempt({
        question,
        expected,
        transcript: result.transcript,
        attempt,
        confidence: result.confidence,
      });

      if (!sayingSentence) {
        if (!outcome.passed && attempt < 3) {
          playRetry();
          setExtraHint(true);
          setStatus(outcome.feedback);
          onAttemptChange((attempt + 1) as 1 | 2 | 3);
          void playText(answer, {
            rate: 0.85,
            locale: practiceLocale,
          }).catch(() => undefined);
          scoringLockRef.current = false;
          return;
        }
        wordPercentRef.current = outcome.matchPercent ?? 0;
        setWordPassed(outcome.passed);
        setStep("sentence");
        setStatus(
          outcome.passed
            ? `Từ khớp ${outcome.matchPercent}% — đọc cả câu cho Lyon nghe.`
            : `${outcome.matchPercent}% — Lyon mở từ rồi. Đọc cả câu nhé.`,
        );
        scoringLockRef.current = false;
        return;
      }

      const wordPct = wordPercentRef.current || 0;
      const sentencePct = outcome.matchPercent ?? 0;
      // Both parts must clear the bar for a genuine pass; blend for display.
      const blended = Math.round((wordPct + sentencePct) / 2);
      const bothOk =
        wordPct >= AUTO_PASS_PERCENT && sentencePct >= AUTO_PASS_PERCENT;
      const combined = scoreFromPercent({
        question,
        percent: bothOk ? Math.max(blended, AUTO_PASS_PERCENT) : blended,
        transcript: result.transcript,
        attempt,
        confidence: result.confidence,
      });
      if (!combined.passed && attempt < 3) {
        playRetry();
        setExtraHint(true);
        setStatus(combined.feedback);
        onAttemptChange((attempt + 1) as 1 | 2 | 3);
        void playText(fullSentence || answer, {
          rate: 0.9,
          locale: practiceLocale,
        }).catch(() => undefined);
        scoringLockRef.current = false;
        return;
      }
      finishQuestion(combined, result.transcript);
    },
  });

  useEffect(() => {
    onListeningChange(speech.listening);
  }, [speech.listening, onListeningChange]);

  useEffect(() => {
    resetAttemptLocal();
    setExtraHint(false);
    speech.reset();
    stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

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

  const showHint = extraHint || attempt > 1;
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
            void playText(fullSentence, {
              rate: 0.65,
              locale: practiceLocale,
            });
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
            className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-hidden !p-3 text-center md:!p-6 md:justify-center"
            glow={wordPassed ? "correct" : "none"}
          >
            <div
              className={`flex min-h-0 flex-1 flex-col overflow-hidden md:justify-center md:overflow-hidden ${
                listening ? "sq-listen-scroll" : "justify-center"
              }`}
            >
              {revealedHint && !listening ? (
                <p className="sq-ui mb-2 inline-flex items-center gap-1.5 self-center rounded-full bg-emerald-50 px-3 py-1 text-sm font-extrabold text-emerald-700 ring-1 ring-emerald-200">
                  <Lightbulb className="h-4 w-4" aria-hidden />
                  Boon Gợi ý: {revealedHint}
                </p>
              ) : null}
              <p
                className={`rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2 text-left text-sm italic text-[#475569] md:text-base ${
                  listening ? "sq-listen-hide" : ""
                }`}
              >
                “{question.clue}”
              </p>
              <SampleListenBar
                className={`mt-2 ${listening ? "sq-listen-hide" : ""}`}
                disabled={busy}
                onListenWord={() => {
                  setBusy(true);
                  void playSample(question.id, answer, {
                    rate: 1,
                    locale: practiceLocale,
                  })
                    .catch(() => setStatus("Không phát được — thử lại."))
                    .finally(() => setBusy(false));
                }}
                onListenSentence={
                  fullSentence
                    ? () => {
                        setBusy(true);
                        void playText(fullSentence, {
                          rate: 0.95,
                          locale: practiceLocale,
                        })
                          .catch(() =>
                            setStatus("Không phát được câu — thử lại."),
                          )
                          .finally(() => setBusy(false));
                      }
                    : undefined
                }
                wordLabel="Nghe từ"
                sentenceLabel="Nghe câu"
              />
              <div
                className={
                  listening ? "sq-listen-prompt sq-listen-prompt-fade" : ""
                }
              >
                <p className="font-display mt-3 text-xl font-extrabold leading-snug text-[#0B1220] md:mt-4 md:text-4xl">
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
              </div>
              <div
                className={`mt-3 flex flex-wrap justify-center gap-1.5 ${listening ? "sq-listen-hide" : ""}`}
              >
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
              {showHint && !listening ? (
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
                <p className="mt-3 text-center text-base font-bold leading-relaxed text-[#1E4FA3] md:text-2xl">
                  {fullSentence}
                </p>
              ) : null}
              {showTip && !listening ? (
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
              <ol
                className={`sq-ui mt-2 flex justify-center gap-3 text-sm font-bold text-[#64748B] ${listening ? "sq-listen-hide" : ""}`}
              >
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
                <p className="mt-1 text-xs font-semibold text-[#1E4FA3]">
                  {status}
                </p>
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
                    Lượt {attempt}/3 · {step === "word" ? "Từ" : "Câu"}
                  </>
                )
        }
      />

      <ManualGradeBar
        emphasize={speech.forceManual}
        disabled={busy}
        onPass={() =>
          finishQuestion(
            manualPass({
              question,
              attempt,
              heardText: speech.heardText,
            }),
            speech.heardText,
          )
        }
        onFail={() =>
          finishQuestion(
            manualFail({
              question,
              attempt,
              heardText: speech.heardText,
            }),
            speech.heardText,
          )
        }
      />
    </div>
  );
}
