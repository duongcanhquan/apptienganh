/**
 * Practice-target language (what the learner speaks).
 * UI copy stays Vietnamese; only mic / TTS / bank switch.
 */

export type PracticeLocaleId = "en" | "ja" | "zh" | "ko";

export type PracticeLocaleConfig = {
  id: PracticeLocaleId;
  /** Short chip label on M0 */
  label: string;
  /** Full name for status lines */
  nameVi: string;
  /** Web Speech Recognition BCP-47 */
  speechLang: string;
  /** speechSynthesis utterance.lang */
  ttsLang: string;
  /** Match voices whose lang starts with this prefix */
  voiceLangPrefix: RegExp;
  /** R2 folder under /audio/ — empty = legacy root for English */
  audioPrefix: string;
  /** Native script hint for Lyon / empty bank states */
  scriptHint: string;
};

export const PRACTICE_LOCALES: Record<PracticeLocaleId, PracticeLocaleConfig> = {
  en: {
    id: "en",
    label: "EN",
    nameVi: "Tiếng Anh",
    speechLang: "en-US",
    ttsLang: "en-US",
    voiceLangPrefix: /^en/i,
    audioPrefix: "",
    scriptHint: "English",
  },
  ja: {
    id: "ja",
    label: "JA",
    nameVi: "Tiếng Nhật",
    speechLang: "ja-JP",
    ttsLang: "ja-JP",
    voiceLangPrefix: /^ja/i,
    audioPrefix: "ja",
    scriptHint: "日本語",
  },
  zh: {
    id: "zh",
    label: "ZH",
    nameVi: "Tiếng Trung",
    speechLang: "zh-CN",
    ttsLang: "zh-CN",
    voiceLangPrefix: /^zh/i,
    audioPrefix: "zh",
    scriptHint: "中文",
  },
  ko: {
    id: "ko",
    label: "KO",
    nameVi: "Tiếng Hàn",
    speechLang: "ko-KR",
    ttsLang: "ko-KR",
    voiceLangPrefix: /^ko/i,
    audioPrefix: "ko",
    scriptHint: "한국어",
  },
};

export const PRACTICE_LOCALE_OPTIONS: PracticeLocaleId[] = [
  "en",
  "ja",
  "zh",
  "ko",
];

const STORAGE_KEY = "speak-quest-practice-locale";

let activeLocale: PracticeLocaleId = "en";

export function isPracticeLocaleId(value: unknown): value is PracticeLocaleId {
  return (
    value === "en" || value === "ja" || value === "zh" || value === "ko"
  );
}

export function getPracticeLocale(): PracticeLocaleId {
  return activeLocale;
}

export function getPracticeLocaleConfig(
  id: PracticeLocaleId = activeLocale,
): PracticeLocaleConfig {
  return PRACTICE_LOCALES[id];
}

/** Module-level active locale (TTS / bank / speech helpers). */
export function setPracticeLocale(id: PracticeLocaleId): void {
  activeLocale = id;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* ignore */
  }
}

export function loadStoredPracticeLocale(): PracticeLocaleId {
  if (typeof window === "undefined") return "en";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (isPracticeLocaleId(raw)) {
      activeLocale = raw;
      return raw;
    }
  } catch {
    /* ignore */
  }
  return "en";
}

export function isCjkLocale(id: PracticeLocaleId = activeLocale): boolean {
  return id === "ja" || id === "zh" || id === "ko";
}

/** CJK banks mirror the full EN topic set (parity build). */
export const CJK_TOPIC_IDS = [
  "all",
  "general",
  "campus",
  "hospitality",
  "office",
  "tech",
  "business",
  "engineering",
  "family",
  "health",
  "interview",
  "logistics",
  "tourism",
] as const;

export function topicsForLocale(id: PracticeLocaleId): readonly string[] {
  if (id === "en") return ["*"];
  return CJK_TOPIC_IDS;
}

export function topicAllowedForLocale(
  _locale: PracticeLocaleId,
  _topic: string,
): boolean {
  // JA/ZH/KO banks now mirror the full EN topic catalog.
  void _locale;
  void _topic;
  return true;
}
