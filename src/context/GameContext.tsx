"use client";

import confetti from "canvas-confetti";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  applyBoon,
  drawBoonOffer,
  emptyBoons,
  type BoonId,
} from "@/lib/boons";
import { generateVerificationId } from "@/lib/jobReadiness";
import {
  detectMicroBadges,
  type MicroBadgeId,
} from "@/lib/microBadges";
import {
  applyLogToSession,
  clearSession,
  extractWrongWords,
  loadSession,
  pickQuestions,
  promptTextForQuestion,
  saveSession,
  type PersistedSession,
} from "@/lib/sessionEngine";
import {
  normalizeClassroomSeed,
  randomClassroomSeed,
} from "@/lib/seededRandom";
import {
  ROUND_INTRO,
  ROUND_MAX,
  starsFromRatio,
  totalFromRounds,
} from "@/lib/scoring";
import {
  playCelebrate,
  playEncourage,
  playNearMiss,
  playRetry,
  playVictory,
  unlockAudio,
} from "@/lib/sfx";
import {
  AUTO_PASS_PERCENT,
  matchQuality as gradeMatchQuality,
  type MatchQuality,
} from "@/lib/roundScoring";
import {
  getPracticeLocaleConfig,
  isPracticeLocaleId,
  loadStoredPracticeLocale,
  setPracticeLocale as setPracticeLocaleModule,
  type PracticeLocaleId,
} from "@/lib/practiceLocale";
import { stopSpeaking } from "@/lib/tts";
import type {
  AiSessionReport,
  BankQuestion,
  GameState,
  LevelFilter,
  QuestionResult,
  RoundNumber,
  RoundResult,
  ScreenId,
  SentenceMode,
  SessionLog,
  TopicFilter,
} from "@/types/game";

type InternalState = GameState & {
  currentRoundResults: QuestionResult[];
  picking: boolean;
  adaptiveLevel: PersistedSession["adaptiveLevel"];
  consecutiveCorrect: number;
  consecutiveWrong: number;
};

const initialState: InternalState = {
  screen: "M0",
  playerLabel: "",
  practiceLocale: "en",
  topic: "all",
  level: "adaptive",
  mode: "standard",
  usedIds: [],
  sessionLogs: [],
  skillScores: { ipa: 0, stress: 0, context: 0, communication: 0 },
  shields: 3,
  powerUps: { slowMo: true, tip: true, swap: true },
  comboStreak: 0,
  feverMode: false,
  currentRound: 1,
  questionIndex: 0,
  roundQuestions: [],
  currentScore: 0,
  roundScore: 0,
  roundResults: [],
  currentRoundResults: [],
  lastQuestionResult: null,
  attempt: 1,
  showGuide: false,
  showHomeConfirm: false,
  micReady: false,
  cameraReady: false,
  lyonMood: "idle",
  lyonSpeech: "Chào bạn! Lyon đây — bờm đã chải, mic đã nóng. Vào Lyon Speak chứ?",
  aiReport: null,
  aiReportLoading: false,
  boons: emptyBoons(),
  showBoonSelect: false,
  boonOffer: [],
  partnerTrust: 55,
  intonationSamples: [],
  verificationId: "",
  classroomSeed: "",
  pendingBadge: null,
  earnedBadges: [],
  picking: false,
  adaptiveLevel: "medium",
  consecutiveCorrect: 0,
  consecutiveWrong: 0,
};

function persistFromState(s: InternalState): PersistedSession {
  return {
    usedIds: s.usedIds,
    sessionLogs: s.sessionLogs,
    skillScores: s.skillScores,
    practiceLocale: s.practiceLocale,
    consecutiveCorrect: s.consecutiveCorrect,
    consecutiveWrong: s.consecutiveWrong,
    adaptiveLevel: s.adaptiveLevel,
    topic: s.topic,
    level: s.level,
    mode: s.mode,
    totalScore: s.currentScore,
    shields: s.shields,
    powerUps: s.powerUps,
    comboStreak: s.comboStreak,
    boons: s.boons,
    partnerTrust: s.partnerTrust,
    intonationSamples: s.intonationSamples,
    verificationId: s.verificationId,
    classroomSeed: s.classroomSeed,
  };
}

function fireFever() {
  void confetti({
    particleCount: 110,
    spread: 78,
    origin: { y: 0.65 },
    colors: ["#fbbf24", "#f59e0b", "#1E4FA3", "#D32F2F", "#ffffff"],
  });
}

type GameContextValue = GameState & {
  picking: boolean;
  goTo: (screen: ScreenId) => void;
  setPracticeLocale: (locale: PracticeLocaleId) => void;
  setTopic: (topic: TopicFilter) => void;
  setLevel: (level: LevelFilter) => void;
  setMode: (mode: SentenceMode) => void;
  setClassroomSeed: (seed: string) => void;
  rollClassroomSeed: () => void;
  clearPendingBadge: () => void;
  enrichLastResult: (patch: Partial<QuestionResult>) => void;
  setDeviceReady: (mic: boolean, camera: boolean) => void;
  setAttempt: (attempt: 1 | 2 | 3) => void;
  setLyon: (mood: GameState["lyonMood"], speech?: string) => void;
  openGuide: () => void;
  closeGuide: () => void;
  requestHome: () => void;
  cancelHome: () => void;
  confirmHome: () => void;
  startGame: () => void;
  beginRound: () => void;
  submitQuestionResult: (result: Omit<QuestionResult, "questionId">) => void;
  continueAfterQuestion: () => void;
  continueAfterRound: () => void;
  stopAfterRound: () => void;
  playAgain: () => void;
  newSession: () => void;
  spendSlowMo: () => boolean;
  spendTip: () => boolean;
  spendSwap: () => BankQuestion | null;
  consumeShield: () => boolean;
  selectBoon: (id: BoonId) => void;
  adjustPartnerTrust: (delta: number) => void;
  pushIntonation: (score: number) => void;
  currentQuestion: BankQuestion | null;
  totals: ReturnType<typeof totalFromRounds>;
  fetchAiReport: () => Promise<void>;
};

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<InternalState>(initialState);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const storedLocale = loadStoredPracticeLocale();
    setPracticeLocaleModule(storedLocale);
    const saved = loadSession();
    queueMicrotask(() => {
      setState((prev) => {
        const fromSession =
          saved && isPracticeLocaleId(saved.practiceLocale)
            ? saved.practiceLocale
            : storedLocale;
        setPracticeLocaleModule(fromSession);
        if (!saved) {
          return { ...prev, practiceLocale: fromSession };
        }
        return {
          ...prev,
          practiceLocale: fromSession,
          usedIds: saved.usedIds,
          sessionLogs: saved.sessionLogs,
          skillScores: saved.skillScores,
          topic: saved.topic,
          level: saved.level,
          mode: saved.mode,
          currentScore: saved.totalScore,
          shields: saved.shields,
          powerUps: saved.powerUps,
          comboStreak: saved.comboStreak,
          adaptiveLevel: saved.adaptiveLevel,
          consecutiveCorrect: saved.consecutiveCorrect,
          consecutiveWrong: saved.consecutiveWrong,
          feverMode: saved.comboStreak >= 3,
          boons: saved.boons ?? emptyBoons(),
          partnerTrust: saved.partnerTrust ?? 55,
          intonationSamples: saved.intonationSamples ?? [],
          verificationId: saved.verificationId || "",
          classroomSeed: saved.classroomSeed || "",
        };
      });
    });
  }, []);

  useEffect(() => {
    if (state.screen === "M0" && state.usedIds.length === 0) return;
    saveSession(persistFromState(state));
  }, [state]);

  const goTo = useCallback((screen: ScreenId) => {
    setState((prev) => ({ ...prev, screen }));
  }, []);

  const setPracticeLocale = useCallback((locale: PracticeLocaleId) => {
    setPracticeLocaleModule(locale);
    const cfg = getPracticeLocaleConfig(locale);
    setState((prev) => {
      return {
        ...prev,
        practiceLocale: locale,
        // Full topic catalog is available for every locale (CJK parity).
        // Avoid EN question ids blocking CJK draws after a switch.
        usedIds: [],
        lyonSpeech: `Đã chuyển sang luyện ${cfg.nameVi}. Chọn lĩnh vực rồi vào trận nhé!`,
        lyonMood: "happy",
      };
    });
  }, []);

  const setTopic = useCallback((topic: TopicFilter) => {
    setState((prev) => ({ ...prev, topic }));
  }, []);

  const setLevel = useCallback((level: LevelFilter) => {
    setState((prev) => ({ ...prev, level }));
  }, []);

  const setMode = useCallback((mode: SentenceMode) => {
    setState((prev) => ({ ...prev, mode }));
  }, []);

  const setClassroomSeed = useCallback((seed: string) => {
    setState((prev) => ({
      ...prev,
      classroomSeed: normalizeClassroomSeed(seed),
    }));
  }, []);

  const rollClassroomSeed = useCallback(() => {
    setState((prev) => ({
      ...prev,
      classroomSeed: randomClassroomSeed(),
    }));
  }, []);

  const clearPendingBadge = useCallback(() => {
    setState((prev) => ({ ...prev, pendingBadge: null }));
  }, []);

  const enrichLastResult = useCallback((patch: Partial<QuestionResult>) => {
    setState((prev) => {
      if (!prev.lastQuestionResult) return prev;
      const merged = { ...prev.lastQuestionResult, ...patch, audioEnriching: false };
      const results = prev.currentRoundResults.map((r) =>
        r.questionId === merged.questionId ? { ...r, ...patch, audioEnriching: false } : r,
      );
      return {
        ...prev,
        lastQuestionResult: merged,
        currentRoundResults: results,
        lyonSpeech: patch.feedback || prev.lyonSpeech,
      };
    });
  }, []);

  const setDeviceReady = useCallback((mic: boolean, camera: boolean) => {
    setState((prev) => ({ ...prev, micReady: mic, cameraReady: camera }));
  }, []);

  const setAttempt = useCallback((attempt: 1 | 2 | 3) => {
    setState((prev) => ({ ...prev, attempt }));
  }, []);

  const setLyon = useCallback(
    (mood: GameState["lyonMood"], speech?: string) => {
      setState((prev) => ({
        ...prev,
        lyonMood: mood,
        ...(speech !== undefined ? { lyonSpeech: speech } : {}),
      }));
    },
    [],
  );

  const openGuide = useCallback(() => {
    setState((prev) => ({ ...prev, showGuide: true }));
  }, []);

  const closeGuide = useCallback(() => {
    setState((prev) => ({ ...prev, showGuide: false }));
  }, []);

  const requestHome = useCallback(() => {
    setState((prev) => {
      if (prev.screen === "M4" || prev.screen === "M5") {
        return { ...prev, showHomeConfirm: true };
      }
      return {
        ...initialState,
        practiceLocale: prev.practiceLocale,
        usedIds: prev.usedIds,
        sessionLogs: prev.sessionLogs,
        skillScores: prev.skillScores,
        currentScore: prev.currentScore,
        topic: prev.topic,
        level: prev.level,
        mode: prev.mode,
        adaptiveLevel: prev.adaptiveLevel,
        powerUps: prev.powerUps,
        shields: prev.shields,
        comboStreak: prev.comboStreak,
      };
    });
  }, []);

  const cancelHome = useCallback(() => {
    setState((prev) => ({ ...prev, showHomeConfirm: false }));
  }, []);

  const confirmHome = useCallback(() => {
    stopSpeaking();
    setState((prev) => ({
      ...initialState,
      practiceLocale: prev.practiceLocale,
      usedIds: prev.usedIds,
      sessionLogs: prev.sessionLogs,
      skillScores: prev.skillScores,
      currentScore: prev.currentScore,
      topic: prev.topic,
      level: prev.level,
      mode: prev.mode,
      adaptiveLevel: prev.adaptiveLevel,
      powerUps: prev.powerUps,
      shields: prev.shields,
      comboStreak: prev.comboStreak,
      feverMode: prev.comboStreak >= 3,
      lyonSpeech: "Thoát rồi à? Lyon ngồi vẫy đuôi ở sảnh, quay lại khi nào cũng được!",
    }));
  }, []);

  const beginRound = useCallback(() => {
    const prev = stateRef.current;
    setState((s) => ({
      ...s,
      picking: true,
      lyonMood: "thinking",
      lyonSpeech: "Lyon đang lục cặp tìm câu hay… đừng chớp mắt!",
    }));

    const picked = pickQuestions({
      act: prev.currentRound,
      topic: prev.topic,
      level: prev.level,
      mode: prev.mode,
      usedIds: prev.usedIds,
      adaptiveLevel: prev.adaptiveLevel,
      count: 4,
      classroomSeed: prev.classroomSeed,
      practiceLocale: prev.practiceLocale,
    });

    if (!picked.questions.length) {
      setState((s) => ({
        ...s,
        picking: false,
        screen: "M3",
        lyonMood: "encourage",
        lyonSpeech:
          "Ối, cặp của Lyon hết câu vừa ý. Đổi chuyên ngành hoặc độ khó rồi bấm Vào trận lại nhé!",
      }));
      return;
    }

    setState((s) => ({
      ...s,
      picking: false,
      adaptiveLevel: picked.adaptiveLevel,
      screen: "M4",
      questionIndex: 0,
      roundQuestions: picked.questions,
      roundScore: 0,
      currentRoundResults: [],
      attempt: 1,
      lastQuestionResult: null,
      lyonMood: s.feverMode ? "fever" : "idle",
      lyonSpeech:
        picked.questions.length < 4
          ? `Chương này Lyon gom được ${picked.questions.length}/4 câu. Ít mà chất, cố lên!`
          : ROUND_INTRO[s.currentRound],
    }));
  }, []);

  const startGame = useCallback(() => {
    unlockAudio();
    const vid = generateVerificationId();
    setState((prev) => {
      const seed =
        normalizeClassroomSeed(prev.classroomSeed) || randomClassroomSeed();
      return {
        ...prev,
        classroomSeed: seed,
        screen: "M3",
        currentRound: 1,
        roundResults: [],
        aiReport: null,
        boons: emptyBoons(),
        showBoonSelect: false,
        boonOffer: [],
        partnerTrust: 55,
        intonationSamples: [],
        verificationId: vid,
        shields: 3,
        powerUps: { slowMo: true, tip: true, swap: true },
        pendingBadge: null,
        earnedBadges: [],
        lyonMood: "happy",
        lyonSpeech: seed
          ? `${ROUND_INTRO[1]} · Mã đề lớp ${seed}`
          : ROUND_INTRO[1],
      };
    });
  }, []);

  const submitQuestionResult = useCallback(
    (result: Omit<QuestionResult, "questionId">) => {
      setState((prev) => {
        const question = prev.roundQuestions[prev.questionIndex];
        if (!question) return prev;

        let score = result.score;
        const boons = { ...prev.boons, history: [...prev.boons.history] };
        let ambitionUsed = false;
        if (
          boons.ambitionArmed &&
          result.attempt === 1 &&
          score > 0
        ) {
          score = Math.min(result.maxScore * 2, score * 2);
          boons.ambitionArmed = false;
          ambitionUsed = true;
        }

        const matchPercent =
          result.matchPercent ??
          (result.maxScore > 0
            ? Math.round((result.score / result.maxScore) * 100)
            : 0);
        const quality: MatchQuality =
          result.matchQuality ??
          gradeMatchQuality(matchPercent, result.asrConfidence ?? 0);
        const genuinePass =
          result.passed === true ||
          (result.passed !== false &&
            quality === "correct" &&
            matchPercent >= AUTO_PASS_PERCENT);

        let passed = genuinePass;
        let shields = prev.shields;
        let shieldSaved = false;
        let steelUsed = false;
        if (!passed && boons.steelImmunity > 0) {
          boons.steelImmunity -= 1;
          steelUsed = true;
          shieldSaved = true;
          passed = true;
        } else if (!passed && shields > 0) {
          shields -= 1;
          shieldSaved = true;
          passed = true;
        }
        // Combo only advances on a real pass — not pity/near-miss points.
        const nextCombo = genuinePass
          ? prev.comboStreak + 1
          : shieldSaved
            ? prev.comboStreak
            : 0;
        const feverMode = nextCombo >= 3;
        if (feverMode && prev.comboStreak < 3 && genuinePass) fireFever();

        const scoreMax = ambitionUsed ? result.maxScore * 2 : result.maxScore;
        const comboRoom = Math.max(0, scoreMax - Math.min(score, scoreMax));
        const comboBonus =
          nextCombo >= 3
            ? Math.min(comboRoom, Math.round(Math.min(score, scoreMax) * 0.1))
            : 0;
        const finalScore = Math.min(scoreMax, score + comboBonus);

        const prompt = promptTextForQuestion(question);
        const wrongWords =
          result.wrongWords ??
          result.weakWords ??
          extractWrongWords(prompt, result.heardText);

        const log: SessionLog = {
          questionId: question.id,
          act: question.act,
          prompt,
          transcript: result.heardText,
          score: finalScore,
          maxScore: scoreMax,
          wrongWords,
          passed: genuinePass || shieldSaved,
        };

        const sessionPatch = applyLogToSession(persistFromState(prev), log);

        let feedback = result.feedback;
        if (ambitionUsed) feedback = `${feedback} · Tham vọng ×2!`;
        if (steelUsed) feedback = `${feedback} · Lá Chắn Thép miễn nhiễm!`;
        else if (shieldSaved && result.score <= 0) {
          feedback = `${feedback} · Khiên Tự Tin đã cứu bạn!`;
        }
        if (comboBonus > 0) feedback = `${feedback} · Fever +${comboBonus}!`;

        const full: QuestionResult = {
          ...result,
          questionId: question.id,
          score: finalScore,
          maxScore: scoreMax,
          baseScore: result.score,
          comboBonus,
          comboCount: nextCombo,
          wrongWords,
          matchPercent,
          matchQuality: quality,
          passed: genuinePass,
          stars: genuinePass
            ? starsFromRatio(finalScore / Math.max(scoreMax, 1))
            : quality === "near_miss"
              ? 1
              : 0,
          feedback,
        };

        const withoutDup = prev.currentRoundResults.filter(
          (r) => r.questionId !== full.questionId,
        );

        if (genuinePass) playCelebrate();
        else if (quality === "near_miss") playNearMiss();
        else if (quality === "uncertain") playEncourage();
        else playRetry();

        const badgeIds = detectMicroBadges({
          answerDurationMs: result.answerDurationMs,
          attempt: result.attempt,
          score: finalScore,
          maxScore: scoreMax,
          comboAfter: nextCombo,
          prevAttemptFailed: result.attempt > 1,
        });
        const newBadges = badgeIds.filter((id) => !prev.earnedBadges.includes(id));
        const pendingBadge: MicroBadgeId | null = newBadges[0] ?? null;

        const lyonMood = feverMode
          ? "fever"
          : genuinePass
            ? "celebrate"
            : quality === "uncertain"
              ? "thinking"
              : "encourage";

        return {
          ...prev,
          screen: "M5",
          usedIds: sessionPatch.usedIds,
          sessionLogs: sessionPatch.sessionLogs,
          skillScores: sessionPatch.skillScores,
          adaptiveLevel: sessionPatch.adaptiveLevel,
          consecutiveCorrect: sessionPatch.consecutiveCorrect,
          consecutiveWrong: sessionPatch.consecutiveWrong,
          shields,
          boons,
          comboStreak: nextCombo,
          feverMode,
          lastQuestionResult: full,
          currentRoundResults: [...withoutDup, full],
          roundScore: withoutDup.reduce((s, r) => s + r.score, 0) + full.score,
          currentScore: sessionPatch.totalScore,
          earnedBadges: [...prev.earnedBadges, ...newBadges],
          pendingBadge,
          lyonMood,
          lyonSpeech: full.feedback,
        };
      });
    },
    [],
  );

  const continueAfterQuestion = useCallback(() => {
    setState((prev) => {
      const clip = prev.lastQuestionResult?.videoUrl;
      if (clip?.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(clip);
        } catch {
          /* ignore */
        }
      }

      const nextIndex = prev.questionIndex + 1;
      if (nextIndex >= prev.roundQuestions.length) {
        const pointsSum = prev.roundQuestions.reduce(
          (sum, q) => sum + (q.points || 0),
          0,
        );
        const answeredMax = prev.currentRoundResults.reduce(
          (sum, r) => sum + (r.maxScore || 0),
          0,
        );
        const roundMax = Math.max(
          pointsSum > 0 ? pointsSum : ROUND_MAX[prev.currentRound],
          answeredMax,
        );
        const roundResult: RoundResult = {
          round: prev.currentRound,
          score: prev.roundScore,
          maxScore: roundMax,
          stars: starsFromRatio(prev.roundScore / roundMax),
          questionResults: prev.currentRoundResults,
        };
        playVictory();
        return {
          ...prev,
          screen: "M6",
          roundResults: [
            ...prev.roundResults.filter((r) => r.round !== prev.currentRound),
            roundResult,
          ],
          lyonMood: "celebrate",
          lyonSpeech: "Hết chương! Lyon đang thở. Chơi tiếp hay xem Lyon khoe điểm?",
        };
      }

      return {
        ...prev,
        screen: "M4",
        questionIndex: nextIndex,
        attempt: 1,
        lastQuestionResult: null,
        lyonMood: prev.feverMode ? "fever" : "idle",
        lyonSpeech: ROUND_INTRO[prev.currentRound],
      };
    });
  }, []);

  const fetchAiReport = useCallback(async () => {
    const prev = stateRef.current;
    if (prev.aiReport || prev.aiReportLoading) return;
    setState((s) => ({
      ...s,
      aiReportLoading: true,
      lyonMood: "thinking",
      lyonSpeech: "Lyon đang cầm bút đỏ viết phiếu… đừng giật bút!",
    }));
    try {
      const totals = totalFromRounds(prev.roundResults);
      const res = await fetch("/api/evaluate-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionLogs: prev.sessionLogs,
          skillScores: prev.skillScores,
          totalScore: totals.score,
          maxScore: totals.maxScore || 400,
        }),
      });
      const data = (await res.json()) as AiSessionReport;
      setState((s) => ({
        ...s,
        aiReport: data,
        aiReportLoading: false,
        lyonMood: "celebrate",
        lyonSpeech: "Phiếu xong! Lyon đóng dấu móng vuốt rồi đấy.",
      }));
    } catch {
      setState((s) => ({
        ...s,
        aiReportLoading: false,
        aiReport: {
          overview: "Không tạo được báo cáo AI. Bạn vẫn có thể xem điểm số.",
          fixes: [
            "Luyện phát âm từ vựng hay sai.",
            "Chú ý trọng âm từ dài.",
            "Luyện nói câu hoàn chỉnh mỗi ngày.",
          ],
          roadmap: "Chơi lại Lyon Speak 3 lần/tuần, tăng dần chế độ Câu dài.",
          weakWords: [],
        },
        lyonMood: "encourage",
      }));
    }
  }, []);

  const goSummary = useCallback(
    (speech: string) => {
      playVictory();
      setState((prev) => ({
        ...prev,
        screen: "M7",
        lyonMood: "celebrate",
        lyonSpeech: speech,
      }));
      void fetchAiReport();
    },
    [fetchAiReport],
  );

  const continueAfterRound = useCallback(() => {
    const prev = stateRef.current;
    if (prev.currentRound >= 4) {
      goSummary("Tuyệt vời! Xem phiếu điểm và đánh giá AI nhé.");
      return;
    }
    // After chapters 1–3: pick a Roguelike boon before next act
    setState((s) => ({
      ...s,
      showBoonSelect: true,
      boonOffer: drawBoonOffer(Date.now() + s.currentRound * 97),
      lyonMood: "thinking",
      lyonSpeech: "Úi, ba thẻ lóe sáng! Chọn một siêu năng lực rồi Lyon mới cho qua.",
    }));
  }, [goSummary]);

  const selectBoon = useCallback((id: BoonId) => {
    setState((prev) => {
      if (prev.currentRound >= 4) return prev;
      const applied = applyBoon(prev.boons, id, prev.shields);
      const nextRound = (prev.currentRound + 1) as RoundNumber;
      return {
        ...prev,
        boons: applied.boons,
        shields: applied.shields,
        showBoonSelect: false,
        boonOffer: [],
        screen: "M3",
        currentRound: nextRound,
        questionIndex: 0,
        roundQuestions: [],
        currentRoundResults: [],
        roundScore: 0,
        attempt: 1,
        lastQuestionResult: null,
        partnerTrust: nextRound >= 3 ? prev.partnerTrust || 55 : prev.partnerTrust,
        lyonMood: "happy",
        lyonSpeech: ROUND_INTRO[nextRound],
      };
    });
  }, []);

  const adjustPartnerTrust = useCallback((delta: number) => {
    setState((prev) => ({
      ...prev,
      partnerTrust: Math.max(0, Math.min(100, prev.partnerTrust + delta)),
    }));
  }, []);

  const pushIntonation = useCallback((score: number) => {
    setState((prev) => ({
      ...prev,
      intonationSamples: [...prev.intonationSamples, score].slice(-24),
    }));
  }, []);

  const stopAfterRound = useCallback(() => {
    goSummary("Bạn đã dừng sau chương này — đây là tổng kết phiên!");
  }, [goSummary]);

  const playAgain = useCallback(() => {
    setState((prev) => ({
      ...initialState,
      practiceLocale: prev.practiceLocale,
      usedIds: prev.usedIds,
      sessionLogs: prev.sessionLogs,
      skillScores: prev.skillScores,
      currentScore: 0,
      topic: prev.topic,
      level: prev.level,
      mode: prev.mode,
      classroomSeed: prev.classroomSeed,
      adaptiveLevel: prev.adaptiveLevel,
      powerUps: { slowMo: true, tip: true, swap: true },
      shields: 3,
      boons: emptyBoons(),
      partnerTrust: 55,
      intonationSamples: [],
      verificationId: generateVerificationId(),
      earnedBadges: [],
      pendingBadge: null,
      screen: "M3",
      currentRound: 1,
      lyonSpeech: "Lượt mới! Lyon hứa không hỏi lại câu vừa rồi.",
    }));
  }, []);

  const newSession = useCallback(() => {
    clearSession();
    const locale = loadStoredPracticeLocale();
    setPracticeLocaleModule(locale);
    setState({
      ...initialState,
      practiceLocale: locale,
      lyonSpeech: "Phiên mới tinh! Lyon lắc cặp, câu cũ biến mất.",
    });
  }, []);

  const spendSlowMo = useCallback(() => {
    const prev = stateRef.current;
    if (!prev.powerUps.slowMo) return false;
    setState((s) => ({
      ...s,
      powerUps: { ...s.powerUps, slowMo: false },
    }));
    return true;
  }, []);

  const spendTip = useCallback(() => {
    const prev = stateRef.current;
    if (!prev.powerUps.tip) return false;
    setState((s) => ({
      ...s,
      powerUps: { ...s.powerUps, tip: false },
    }));
    return true;
  }, []);

  const spendSwap = useCallback((): BankQuestion | null => {
    const prev = stateRef.current;
    if (!prev.powerUps.swap) return null;
    const current = prev.roundQuestions[prev.questionIndex];
    if (!current) return null;

    const picked = pickQuestions({
      act: prev.currentRound,
      topic: prev.topic,
      level: prev.level,
      mode: prev.mode,
      usedIds: [...prev.usedIds, ...prev.roundQuestions.map((q) => q.id)],
      adaptiveLevel: prev.adaptiveLevel,
      count: 1,
      classroomSeed: prev.classroomSeed
        ? `${prev.classroomSeed}-swap`
        : undefined,
      practiceLocale: prev.practiceLocale,
    });
    const replacement = picked.questions[0];
    if (!replacement) return null;

    setState((s) => {
      const nextQs = [...s.roundQuestions];
      nextQs[s.questionIndex] = replacement;
      return {
        ...s,
        roundQuestions: nextQs,
        powerUps: { ...s.powerUps, swap: false },
        attempt: 1,
        lyonMood: "encourage",
        lyonSpeech: "Đổi câu rồi! Câu này Lyon thấy hợp tai hơn.",
      };
    });
    return replacement;
  }, []);

  const consumeShield = useCallback(() => {
    const prev = stateRef.current;
    if (prev.shields <= 0) return false;
    setState((s) => ({ ...s, shields: Math.max(0, s.shields - 1) }));
    return true;
  }, []);

  const currentQuestion = state.roundQuestions[state.questionIndex] ?? null;
  const totals = totalFromRounds(state.roundResults);

  const value = useMemo<GameContextValue>(() => {
    const {
      currentRoundResults: _omit,
      adaptiveLevel: _a,
      consecutiveCorrect: _c,
      consecutiveWrong: _w,
      ...publicState
    } = state;
    void _omit;
    void _a;
    void _c;
    void _w;
    return {
      ...publicState,
      picking: state.picking,
      goTo,
      setPracticeLocale,
      setTopic,
      setLevel,
      setMode,
      setClassroomSeed,
      rollClassroomSeed,
      clearPendingBadge,
      enrichLastResult,
      setDeviceReady,
      setAttempt,
      setLyon,
      openGuide,
      closeGuide,
      requestHome,
      cancelHome,
      confirmHome,
      startGame,
      beginRound,
      submitQuestionResult,
      continueAfterQuestion,
      continueAfterRound,
      stopAfterRound,
      playAgain,
      newSession,
      spendSlowMo,
      spendTip,
      spendSwap,
      consumeShield,
      selectBoon,
      adjustPartnerTrust,
      pushIntonation,
      currentQuestion,
      totals,
      fetchAiReport,
    };
  }, [
    state,
    goTo,
    setPracticeLocale,
    setTopic,
    setLevel,
    setMode,
    setClassroomSeed,
    rollClassroomSeed,
    clearPendingBadge,
    enrichLastResult,
    setDeviceReady,
    setAttempt,
    setLyon,
    openGuide,
    closeGuide,
    requestHome,
    cancelHome,
    confirmHome,
    startGame,
    beginRound,
    submitQuestionResult,
    continueAfterQuestion,
    continueAfterRound,
    stopAfterRound,
    playAgain,
    newSession,
    spendSlowMo,
    spendTip,
    spendSwap,
    consumeShield,
    selectBoon,
    adjustPartnerTrust,
    pushIntonation,
    currentQuestion,
    totals,
    fetchAiReport,
  ]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error("useGame must be used within GameProvider");
  }
  return ctx;
}
