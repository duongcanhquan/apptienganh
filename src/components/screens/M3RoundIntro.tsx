"use client";

import {
  BookOpen,
  Flag,
  LogOut,
  Mic2,
  Play,
  Radio,
  TowerControl,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { VietMyLogo } from "@/components/BrandLogos";
import { LyonMascot } from "@/components/LyonMascot";
import { ScreenShell } from "@/components/ScreenShell";
import { Button } from "@/components/ui/Button";
import { useGame } from "@/context/GameContext";
import { PRACTICE_LOCALES } from "@/lib/practiceLocale";
import {
  ACT_META,
  LEVEL_OPTIONS,
  MODE_OPTIONS,
  TOPIC_OPTIONS,
  type RoundNumber,
} from "@/types/game";

const ICONS: Record<RoundNumber, LucideIcon> = {
  1: Mic2,
  2: TowerControl,
  3: BookOpen,
  4: Radio,
};

const SKILL_VI: Record<string, string> = {
  ipa: "Độ rõ âm",
  stress: "Trọng âm",
  context: "Ngữ cảnh",
  communication: "Phản xạ",
};

const ACCENTS: Record<RoundNumber, string> = {
  1: "from-sky-500 to-[#1E4FA3]",
  2: "from-teal-500 to-[#0F766E]",
  3: "from-orange-400 to-[#D97706]",
  4: "from-amber-400 to-[#D32F2F]",
};

export function M3RoundIntro() {
  const {
    currentRound,
    beginRound,
    picking,
    lyonMood,
    lyonSpeech,
    requestHome,
    mode,
    level,
    topic,
    practiceLocale,
  } = useGame();

  const meta = ACT_META[currentRound];
  const Icon = ICONS[currentRound];

  return (
    <ScreenShell>
      <div className="mb-1.5 flex h-14 shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <VietMyLogo size="sm" className="!h-12 shadow-sm" />
          <p className="sq-ui inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E4FA3]">
            <Flag className="h-4 w-4" aria-hidden />
            Chương {currentRound}/4
          </p>
        </div>
        <button
          type="button"
          onClick={requestHome}
          className="sq-ui inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-extrabold text-[#1E4FA3] shadow-sm hover:bg-red-50 hover:text-[#D32F2F]"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Thoát
        </button>
      </div>

      <div className="sq-bento-card sq-desktop-fit flex min-h-0 flex-1 flex-col overflow-hidden p-2.5 md:flex-row md:items-center md:gap-5 md:p-4">
        <div className="flex shrink-0 flex-col items-center gap-1.5 md:w-[38%]">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg md:h-12 md:w-12 ${ACCENTS[currentRound]}`}
          >
            <Icon className="h-5 w-5 md:h-6 md:w-6" />
          </div>
          <LyonMascot state={lyonMood} message={lyonSpeech} size="md" />
        </div>

        <div className="mt-1.5 flex min-h-0 flex-1 flex-col items-center justify-center text-center md:mt-0 md:items-start md:text-left">
          <p className="sq-ui inline-flex items-center gap-1.5 text-sm font-extrabold text-[#B45309]">
            <Play className="h-4 w-4" aria-hidden />
            Sẵn sàng vào trận
          </p>
          <h2 className="font-display mt-0.5 text-xl font-extrabold leading-tight text-[#0B1220] md:text-3xl">
            {meta.name}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[#52627A]">
            4 câu · tối đa {meta.max} điểm · trục{" "}
            <strong className="text-[#1E4FA3]">
              {SKILL_VI[meta.skill] ?? meta.skill}
            </strong>
          </p>
          <p className="mt-0.5 text-[11px] text-[#94A3B8]">
            {PRACTICE_LOCALES[practiceLocale].label}
            {" · "}
            {TOPIC_OPTIONS.find((t) => t.id === topic)?.label ?? topic}
            {" · "}
            {LEVEL_OPTIONS.find((t) => t.id === level)?.label ?? level}
            {" · "}
            {MODE_OPTIONS.find((t) => t.id === mode)?.label ?? mode}
          </p>
          <Button
            onClick={beginRound}
            disabled={picking}
            className="mt-3 min-w-44"
          >
            <Play className="h-4 w-4" aria-hidden />
            {picking ? "Đang chọn đề…" : "Vào trận"}
          </Button>
        </div>
      </div>
    </ScreenShell>
  );
}
