import type { MicroBadgeId } from "@/lib/microBadges";
import type { PracticeLocaleId } from "@/lib/practiceLocale";

export type { PracticeLocaleId };

export type ScreenId = "M0" | "M3" | "M4" | "M5" | "M6" | "M7";

export type RoundNumber = 1 | 2 | 3 | 4;
export type ActNumber = RoundNumber;

export type TopicId =
  | "general"
  | "family"
  | "campus"
  | "interview"
  | "office"
  | "hospitality"
  | "tourism"
  | "tech"
  | "engineering"
  | "health"
  | "business"
  | "logistics";

export type TopicFilter = TopicId | "all";

export type LevelId = "easy" | "medium" | "hard";
export type LevelFilter = LevelId | "adaptive";

/** @deprecated Use LevelId */
export type DifficultyId = LevelId;
/** @deprecated Use LevelFilter */
export type DifficultyFilter = LevelId | "all";

export type SentenceMode = "standard" | "long-shadowing";

export type Grade = "S" | "A+" | "A" | "B" | "C";

export type TemplateId = "T1" | "T2" | "T3";
export type LevelName = "Easy" | "Medium" | "Hard" | "Super Hard";

export type LyonMood =
  | "idle"
  | "listening"
  | "happy"
  | "encourage"
  | "celebrate"
  | "thinking"
  | "fever";

export type SkillAxis = "ipa" | "stress" | "context" | "communication";

export interface BankQuestion {
  id: string;
  act: ActNumber;
  round: RoundNumber;
  topic: TopicId;
  level: LevelId;
  points: number;
  keywords: string[];
  word: string | null;
  ipa: string | null;
  meaning: string | null;
  syllableBreakdown: string[] | null;
  stressIndex: number | null;
  longSentence: string | null;
  longSentenceVi: string | null;
  pronunciationTip: string | null;
  blankSentence: string | null;
  clue: string | null;
  answer: string | null;
  grammarNote: string | null;
  questionType: string | null;
  situation: string | null;
  situationVi: string | null;
  structureFormula: string | null;
  sampleAnswer: string | null;
  upgradeVocab: string[] | null;
  hintKeywords: string[] | null;
}

/** @deprecated Alias kept for older template imports */
export type Question = BankQuestion;

export interface SessionLog {
  questionId: string;
  act: ActNumber;
  prompt: string;
  transcript: string;
  score: number;
  maxScore: number;
  wrongWords: string[];
  passed: boolean;
  keywordsHit?: string[];
}

export interface SkillScores {
  ipa: number;
  stress: number;
  context: number;
  communication: number;
}

export interface PowerUpState {
  slowMo: boolean;
  tip: boolean;
  swap: boolean;
}

export interface ExpressionLadder {
  userSaid: string;
  grammarFixed: string;
  nativeProVersion: string;
  nativeWhy?: string;
}

export interface QuestionResult {
  questionId: string;
  score: number;
  maxScore: number;
  stars: 0 | 1 | 2 | 3;
  attempt: 1 | 2 | 3;
  heardText: string;
  feedback: string;
  wrongWords?: string[];
  step1Score?: number;
  step3Score?: number;
  weakWords?: string[];
  correctedSentence?: string;
  userTranscript?: string;
  videoUrl?: string | null;
  baseScore?: number;
  comboBonus?: number;
  comboCount?: number;
  /** Ms from mic start → final (for Lightning badge) */
  answerDurationMs?: number;
  /** Optimistic scoring — Gemini still enriching */
  audioEnriching?: boolean;
  pronunciationErrors?: string[];
  intonationScore?: number;
  fluencyWpm?: number;
  /** 0–100, độ khớp lời nói với câu mẫu. */
  matchPercent?: number;
  /** ASR confidence 0–1 when the browser reports it. */
  asrConfidence?: number;
  /** Chất lượng khớp — điều khiển confetti / Lyon / SFX. */
  matchQuality?: "correct" | "near_miss" | "uncertain" | "wrong";
  /** Genuine pass (not just score > 0). */
  passed?: boolean;
  expressionLadder?: ExpressionLadder;
}

export interface RoundResult {
  round: RoundNumber;
  score: number;
  maxScore: number;
  stars: number;
  questionResults: QuestionResult[];
}

export interface AiSessionReport {
  overview: string;
  fixes: string[];
  roadmap: string;
  weakWords: string[];
}

export type BoonId =
  | "stress-lens"
  | "steel-shield"
  | "ambition-x2"
  | "keyword-hint";

export interface ActiveBoonsState {
  stressLens: boolean;
  steelImmunity: number;
  ambitionArmed: boolean;
  keywordHint: boolean;
  history: BoonId[];
}

export interface GameState {
  screen: ScreenId;
  playerLabel: string;
  /** Practice-target language (EN / JA / ZH / KO). */
  practiceLocale: PracticeLocaleId;
  topic: TopicFilter;
  level: LevelFilter;
  mode: SentenceMode;
  usedIds: string[];
  sessionLogs: SessionLog[];
  skillScores: SkillScores;
  shields: number;
  powerUps: PowerUpState;
  comboStreak: number;
  feverMode: boolean;
  currentRound: RoundNumber;
  questionIndex: number;
  roundQuestions: BankQuestion[];
  currentScore: number;
  roundScore: number;
  roundResults: RoundResult[];
  lastQuestionResult: QuestionResult | null;
  attempt: 1 | 2 | 3;
  showGuide: boolean;
  showHomeConfirm: boolean;
  micReady: boolean;
  cameraReady: boolean;
  lyonMood: LyonMood;
  lyonSpeech: string;
  aiReport: AiSessionReport | null;
  aiReportLoading: boolean;
  /** Roguelike boons */
  boons: ActiveBoonsState;
  showBoonSelect: boolean;
  boonOffer: BoonId[];
  /** Partner trust 0–100 (acts 3–4) */
  partnerTrust: number;
  /** Avg intonation samples from multimodal audio */
  intonationSamples: number[];
  verificationId: string;
  /** 4-digit classroom seed for identical draws */
  classroomSeed: string;
  /** Last unlocked micro-badge toast */
  pendingBadge: MicroBadgeId | null;
  /** Earned badge ids this session */
  earnedBadges: MicroBadgeId[];
}

export const TOPIC_OPTIONS: { id: TopicFilter; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "general", label: "Đời sống" },
  { id: "family", label: "Gia đình" },
  { id: "campus", label: "Campus" },
  { id: "interview", label: "Phỏng vấn" },
  { id: "office", label: "Công sở" },
  { id: "hospitality", label: "Nhà hàng" },
  { id: "tourism", label: "Du lịch" },
  { id: "tech", label: "Công nghệ" },
  { id: "engineering", label: "Kỹ thuật" },
  { id: "health", label: "Y tế" },
  { id: "business", label: "Kinh doanh" },
  { id: "logistics", label: "Logistics" },
];

export const LEVEL_OPTIONS: { id: LevelFilter; label: string }[] = [
  { id: "easy", label: "Cơ bản" },
  { id: "medium", label: "Trung cấp" },
  { id: "hard", label: "Nâng cao" },
  { id: "adaptive", label: "Thích ứng AI" },
];

/** @deprecated Use LEVEL_OPTIONS */
export const DIFFICULTY_OPTIONS: { id: DifficultyFilter; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "easy", label: "Cơ bản" },
  { id: "medium", label: "Trung cấp" },
  { id: "hard", label: "Nâng cao" },
];

export interface PlayerMemory {
  playerKey: string;
  name: string;
  mastered_ids: string[];
  review_ids: string[];
  updatedAt: string;
}

export const MODE_OPTIONS: { id: SentenceMode; label: string; hint: string }[] =
  [
    {
      id: "standard",
      label: "Câu ngắn",
      hint: "Từ & câu chuẩn",
    },
    {
      id: "long-shadowing",
      label: "Câu dài",
      hint: "Shadowing 15–25 từ",
    },
  ];

export const ACT_META: Record<
  ActNumber,
  { name: string; skill: SkillAxis; points: number; max: number }
> = {
  1: { name: "Cổng Khởi Động", skill: "ipa", points: 10, max: 40 },
  2: { name: "Tháp Nhịp Điệu", skill: "stress", points: 20, max: 80 },
  3: { name: "Phòng Giải Mã", skill: "context", points: 30, max: 120 },
  4: { name: "Đấu Trường Studio", skill: "communication", points: 40, max: 160 },
};

export const QUESTION_TYPE_LABELS: Record<string, string> = {
  roleplay_crisis_response: "Xử lý khủng hoảng",
  interview_persuasion: "Thuyết phục phỏng vấn",
  startup_pitch: "Startup Pitch",
  customer_service: "Chăm sóc khách hàng",
  teamwork_conflict: "Xử lý xung đột nhóm",
  networking_intro: "Networking",
  presentation_qa: "Hỏi đáp thuyết trình",
  hospitality_complaint: "Khiếu nại dịch vụ",
};
