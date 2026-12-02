import bankDataEn from "@/data/speak-quest-full-bank-v3.json";
import bankDataJa from "@/data/speak-quest-bank-ja.json";
import bankDataZh from "@/data/speak-quest-bank-zh.json";
import bankDataKo from "@/data/speak-quest-bank-ko.json";
import { emptyBoons, type ActiveBoons, type BoonId } from "@/lib/boons";
import {
  getPracticeLocale,
  isCjkLocale,
  type PracticeLocaleId,
} from "@/lib/practiceLocale";
import {
  classroomActSeed,
  normalizeClassroomSeed,
  seededShuffle,
} from "@/lib/seededRandom";
import { speechTokens } from "@/lib/speechMatcher";
import type {
  ActNumber,
  BankQuestion,
  LevelFilter,
  LevelId,
  SentenceMode,
  SessionLog,
  SkillAxis,
  SkillScores,
  TopicFilter,
} from "@/types/game";
import { ACT_META } from "@/types/game";

const STORAGE_KEY = "speak-quest-v40-session";
export const DRAW_PER_ACT = 4;

type BankFile = { questions: BankQuestion[] };

const BANKS: Record<PracticeLocaleId, BankFile> = {
  en: bankDataEn as BankFile,
  ja: bankDataJa as BankFile,
  zh: bankDataZh as BankFile,
  ko: bankDataKo as BankFile,
};

export type PersistedSession = {
  usedIds: string[];
  sessionLogs: SessionLog[];
  skillScores: SkillScores;
  consecutiveCorrect: number;
  consecutiveWrong: number;
  adaptiveLevel: LevelId;
  topic: TopicFilter;
  level: LevelFilter;
  mode: SentenceMode;
  totalScore: number;
  shields: number;
  powerUps: { slowMo: boolean; tip: boolean; swap: boolean };
  comboStreak: number;
  boons: ActiveBoons;
  partnerTrust: number;
  intonationSamples: number[];
  verificationId: string;
  classroomSeed: string;
  practiceLocale?: PracticeLocaleId;
};

export type { BoonId, ActiveBoons };

export function emptySkillScores(): SkillScores {
  return { ipa: 0, stress: 0, context: 0, communication: 0 };
}

export function createFreshSession(
  overrides?: Partial<
    Pick<
      PersistedSession,
      "topic" | "level" | "mode" | "verificationId" | "classroomSeed"
    >
  >,
): PersistedSession {
  return {
    usedIds: [],
    sessionLogs: [],
    skillScores: emptySkillScores(),
    consecutiveCorrect: 0,
    consecutiveWrong: 0,
    adaptiveLevel: "medium",
    topic: overrides?.topic ?? "all",
    level: overrides?.level ?? "adaptive",
    mode: overrides?.mode ?? "standard",
    totalScore: 0,
    shields: 3,
    powerUps: { slowMo: true, tip: true, swap: true },
    comboStreak: 0,
    boons: emptyBoons(),
    partnerTrust: 55,
    intonationSamples: [],
    verificationId: overrides?.verificationId ?? "",
    classroomSeed: normalizeClassroomSeed(overrides?.classroomSeed ?? ""),
  };
}

export function loadSession(): PersistedSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedSession;
  } catch {
    return null;
  }
}

export function saveSession(session: PersistedSession): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* quota / private mode */
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function allBankQuestions(
  locale: PracticeLocaleId = getPracticeLocale(),
): BankQuestion[] {
  return (BANKS[locale] ?? BANKS.en).questions;
}

export function skillForAct(act: ActNumber): SkillAxis {
  return ACT_META[act].skill;
}

function fisherYatesShuffle<T>(items: T[], seed?: number): T[] {
  if (seed != null && Number.isFinite(seed)) {
    return seededShuffle(items, seed >>> 0);
  }
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function wordCount(text: string | null | undefined): number {
  if (!text) return 0;
  const t = text.trim();
  if (!t) return 0;
  // CJK lines rarely use spaces — count characters so long-shadowing still works.
  if (isCjkLocale() || /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(t)) {
    return t.replace(/\s+/g, "").length;
  }
  return t.split(/\s+/).filter(Boolean).length;
}

function isComplexBlank(q: BankQuestion): boolean {
  const blank = q.blankSentence ?? "";
  return blank.includes(",") || blank.split(/\s+/).length >= 14;
}

function matchesMode(q: BankQuestion, mode: SentenceMode): boolean {
  if (mode === "standard") return true;
  if (q.act === 1 || q.act === 2) {
    const n = wordCount(q.longSentence);
    return n >= 12;
  }
  if (q.act === 3) return isComplexBlank(q) || q.level === "hard";
  if (q.act === 4) return q.level === "hard" || Boolean(q.structureFormula);
  return true;
}

function matchesLevel(
  q: BankQuestion,
  level: LevelFilter,
  adaptiveLevel: LevelId,
): boolean {
  if (level === "adaptive") return q.level === adaptiveLevel;
  return q.level === level;
}

export function filterCandidates(params: {
  act: ActNumber;
  topic: TopicFilter;
  level: LevelFilter;
  mode: SentenceMode;
  usedIds: string[];
  adaptiveLevel: LevelId;
  practiceLocale?: PracticeLocaleId;
}): BankQuestion[] {
  const used = new Set(params.usedIds);
  const locale = params.practiceLocale ?? getPracticeLocale();
  return allBankQuestions(locale).filter((q) => {
    if (q.act !== params.act) return false;
    if (used.has(q.id)) return false;
    if (params.topic !== "all" && q.topic !== params.topic) return false;
    if (!matchesLevel(q, params.level, params.adaptiveLevel)) return false;
    if (params.mode === "long-shadowing" && !matchesMode(q, params.mode)) {
      return false;
    }
    return true;
  });
}

/**
 * Smart picker: never repeats usedIds in-session.
 * Adaptive: raise after 2 correct in a row, ease after a miss.
 * long-shadowing prefers longSentence / complex blanks.
 */
export function pickQuestions(params: {
  act: ActNumber;
  topic: TopicFilter;
  level: LevelFilter;
  mode: SentenceMode;
  usedIds: string[];
  adaptiveLevel: LevelId;
  count?: number;
  /** 4-digit classroom seed — same code → same draw on every PC */
  classroomSeed?: string;
  practiceLocale?: PracticeLocaleId;
}): { questions: BankQuestion[]; adaptiveLevel: LevelId } {
  const count = params.count ?? DRAW_PER_ACT;
  const adaptiveLevel = params.adaptiveLevel;
  const seedCode = normalizeClassroomSeed(params.classroomSeed ?? "");
  const actSeed = seedCode
    ? classroomActSeed(
        seedCode,
        params.act,
        params.topic,
        params.level,
        params.mode,
      )
    : undefined;

  const locale = params.practiceLocale ?? getPracticeLocale();

  const pickFrom = (level: LevelFilter, softTopic: boolean, salt = 0) => {
    const poolSeed =
      actSeed != null ? (actSeed + salt * 9973) >>> 0 : undefined;
    const pool = fisherYatesShuffle(
      filterCandidates({
        ...params,
        practiceLocale: locale,
        level: level === "adaptive" ? "adaptive" : level,
        adaptiveLevel,
        topic: softTopic ? "all" : params.topic,
      }),
      poolSeed,
    );

    if (params.mode === "long-shadowing") {
      pool.sort((a, b) => {
        const aw =
          a.act <= 2
            ? wordCount(a.longSentence)
            : a.act === 3
              ? wordCount(a.blankSentence)
              : a.level === "hard"
                ? 20
                : 10;
        const bw =
          b.act <= 2
            ? wordCount(b.longSentence)
            : b.act === 3
              ? wordCount(b.blankSentence)
              : b.level === "hard"
                ? 20
                : 10;
        return bw - aw;
      });
    }
    return pool;
  };

  const selected: BankQuestion[] = [];
  const used = new Set(params.usedIds);

  /**
   * Ordered relaxation — never crash / never return empty if the act still
   * has unused cards. Prefer keeping topic, then level, then mode.
   */
  const tryPools: Array<() => BankQuestion[]> = [
    // 1) Strict filters
    () => pickFrom(params.level, false, 0),
    // 2) Same level+mode, any topic
    () => pickFrom(params.level, true, 1),
    // 3) Same topic, any difficulty, keep mode
    () =>
      fisherYatesShuffle(
        allBankQuestions(locale).filter((q) => {
          if (q.act !== params.act || used.has(q.id)) return false;
          if (params.topic !== "all" && q.topic !== params.topic) return false;
          if (params.mode === "long-shadowing" && !matchesMode(q, params.mode)) {
            return false;
          }
          return true;
        }),
        actSeed != null ? (actSeed + 3331) >>> 0 : undefined,
      ),
    // 4) Any topic, any difficulty, keep mode
    () =>
      fisherYatesShuffle(
        allBankQuestions(locale).filter((q) => {
          if (q.act !== params.act || used.has(q.id)) return false;
          if (params.mode === "long-shadowing" && !matchesMode(q, params.mode)) {
            return false;
          }
          return true;
        }),
        actSeed != null ? (actSeed + 5557) >>> 0 : undefined,
      ),
    // 5) Same topic, ignore mode & level
    () =>
      fisherYatesShuffle(
        allBankQuestions(locale).filter((q) => {
          if (q.act !== params.act || used.has(q.id)) return false;
          if (params.topic !== "all" && q.topic !== params.topic) return false;
          return true;
        }),
        actSeed != null ? (actSeed + 6661) >>> 0 : undefined,
      ),
    // 6) Act pool unused only
    () =>
      fisherYatesShuffle(
        allBankQuestions(locale).filter(
          (q) => q.act === params.act && !used.has(q.id),
        ),
        actSeed != null ? (actSeed + 7777) >>> 0 : undefined,
      ),
    // 7) Last resort — allow reuse within act (avoid white-screen / empty round)
    () =>
      fisherYatesShuffle(
        allBankQuestions(locale).filter((q) => q.act === params.act),
        actSeed != null ? (actSeed + 8888) >>> 0 : undefined,
      ),
  ];

  for (const getPool of tryPools) {
    for (const q of getPool()) {
      if (selected.length >= count) break;
      if (selected.some((s) => s.id === q.id)) continue;
      selected.push(q);
    }
    if (selected.length >= count) break;
  }

  return { questions: selected.slice(0, count), adaptiveLevel };
}

export function updateAdaptiveAfterAnswer(
  session: PersistedSession,
  passed: boolean,
): PersistedSession {
  const order: LevelId[] = ["easy", "medium", "hard"];
  let consecutiveCorrect = passed ? session.consecutiveCorrect + 1 : 0;
  let consecutiveWrong = passed ? 0 : session.consecutiveWrong + 1;
  let adaptiveLevel = session.adaptiveLevel;
  const idx = order.indexOf(adaptiveLevel);

  if (session.level === "adaptive") {
    if (consecutiveCorrect >= 2 && idx < order.length - 1) {
      adaptiveLevel = order[idx + 1];
      consecutiveCorrect = 0;
    } else if (!passed && consecutiveWrong >= 1 && idx > 0) {
      adaptiveLevel = order[idx - 1];
      consecutiveWrong = 0;
    }
  }

  return {
    ...session,
    consecutiveCorrect,
    consecutiveWrong,
    adaptiveLevel,
  };
}

export function applyLogToSession(
  session: PersistedSession,
  log: SessionLog,
): PersistedSession {
  const skill = skillForAct(log.act);
  const nextScores = {
    ...session.skillScores,
    [skill]: session.skillScores[skill] + log.score,
  };
  const comboStreak = log.passed ? session.comboStreak + 1 : 0;
  return updateAdaptiveAfterAnswer(
    {
      ...session,
      usedIds: [...session.usedIds, log.questionId],
      sessionLogs: [...session.sessionLogs, log],
      skillScores: nextScores,
      totalScore: session.totalScore + log.score,
      comboStreak,
    },
    log.passed,
  );
}

export function promptTextForQuestion(q: BankQuestion): string {
  if (q.act === 1 || q.act === 2) {
    return q.longSentence || q.word || q.id;
  }
  if (q.act === 3) {
    return q.blankSentence || q.sampleAnswer || q.id;
  }
  return q.situation || q.sampleAnswer || q.id;
}

export function extractWrongWords(
  expected: string,
  transcript: string,
  max = 6,
): string[] {
  // Use speechTokens so CJK scripts are kept (old ASCII-only strip wiped JA/ZH/KO).
  const expTokens = speechTokens(expected);
  const heardTokens = speechTokens(transcript);
  if (!expTokens.length) return [];

  if (isCjkLocale() || /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(expected)) {
    const heardSet = new Set(heardTokens);
    const missed: string[] = [];
    let run = "";
    for (const ch of expTokens) {
      if (!heardSet.has(ch)) {
        run += ch;
      } else if (run) {
        missed.push(run);
        run = "";
      }
    }
    if (run) missed.push(run);
    return missed.filter(Boolean).slice(0, max);
  }

  const exp = new Set(expTokens.filter((w) => w.length > 2));
  const heard = heardTokens.filter((w) => w.length > 2);
  const wrong = heard.filter((w) => !exp.has(w));
  const missed = [...exp].filter((w) => !heard.includes(w));
  return [...new Set([...wrong.slice(0, 3), ...missed.slice(0, 3)])].slice(
    0,
    max,
  );
}
