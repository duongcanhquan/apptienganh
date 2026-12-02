"use client";

import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  AudioLines,
  Briefcase,
  BadgeDollarSign,
  Building2,
  Check,
  Coffee,
  Cpu,
  Flame,
  Gauge,
  Globe,
  GraduationCap,
  Hash,
  HeartPulse,
  HelpCircle,
  Layers,
  MessageSquare,
  Mic,
  Plane,
  RefreshCw,
  Search,
  Signal,
  Sparkles,
  Sprout,
  Truck,
  Users,
  Utensils,
  Video,
  Wrench,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { HomeBrandHeader } from "@/components/BrandLogos";
import { LyonMascot } from "@/components/LyonMascot";
import { ScreenShell } from "@/components/ScreenShell";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useGame } from "@/context/GameContext";
import {
  assessHardwareGate,
  copyTextToClipboard,
} from "@/lib/mediaHardware";
import { unlockAllMediaPlayback } from "@/lib/mobileMedia";
import {
  PRACTICE_LOCALE_OPTIONS,
  PRACTICE_LOCALES,
  topicAllowedForLocale,
  type PracticeLocaleId,
} from "@/lib/practiceLocale";
import { unlockAudio } from "@/lib/sfx";
import {
  LEVEL_OPTIONS,
  MODE_OPTIONS,
  TOPIC_OPTIONS,
  type LevelFilter,
  type SentenceMode,
  type TopicFilter,
} from "@/types/game";

const LEVEL_ICONS: Record<LevelFilter, LucideIcon> = {
  easy: Sprout,
  medium: Gauge,
  hard: Flame,
  adaptive: Zap,
};

const MODE_ICONS: Record<SentenceMode, LucideIcon> = {
  standard: MessageSquare,
  "long-shadowing": AudioLines,
};

const TOPIC_ICONS: Record<TopicFilter, LucideIcon> = {
  all: Sparkles,
  general: Coffee,
  family: Users,
  campus: GraduationCap,
  interview: Briefcase,
  office: Building2,
  hospitality: Utensils,
  tourism: Plane,
  tech: Cpu,
  engineering: Wrench,
  health: HeartPulse,
  business: BadgeDollarSign,
  logistics: Truck,
};

const TOPIC_TONE: Record<TopicFilter, { idle: string; on: string; plate: string }> = {
  all: {
    idle: "bg-[#E8F1FF] text-[#1E3A8A] ring-[#BFDBFE]",
    on: "bg-gradient-to-br from-[#1E4FA3] to-[#2563EB] text-white ring-[#1E4FA3] shadow-lg shadow-blue-700/25",
    plate: "bg-[#1E4FA3] text-white",
  },
  general: {
    idle: "bg-[#FEF3C7] text-[#92400E] ring-[#FCD34D]",
    on: "bg-gradient-to-br from-[#D97706] to-[#F59E0B] text-white ring-[#D97706] shadow-lg shadow-amber-600/25",
    plate: "bg-[#D97706] text-white",
  },
  campus: {
    idle: "bg-[#D1FAE5] text-[#065F46] ring-[#6EE7B7]",
    on: "bg-gradient-to-br from-[#059669] to-[#10B981] text-white ring-[#059669] shadow-lg shadow-emerald-600/25",
    plate: "bg-[#059669] text-white",
  },
  interview: {
    idle: "bg-[#EDE9FE] text-[#5B21B6] ring-[#C4B5FD]",
    on: "bg-gradient-to-br from-[#6D28D9] to-[#8B5CF6] text-white ring-[#6D28D9] shadow-lg shadow-violet-600/25",
    plate: "bg-[#6D28D9] text-white",
  },
  office: {
    idle: "bg-[#E0F2FE] text-[#075985] ring-[#7DD3FC]",
    on: "bg-gradient-to-br from-[#0369A1] to-[#0EA5E9] text-white ring-[#0369A1] shadow-lg shadow-sky-600/25",
    plate: "bg-[#0369A1] text-white",
  },
  hospitality: {
    idle: "bg-[#FFE4E6] text-[#9F1239] ring-[#FDA4AF]",
    on: "bg-gradient-to-br from-[#E11D48] to-[#FB7185] text-white ring-[#E11D48] shadow-lg shadow-rose-600/25",
    plate: "bg-[#E11D48] text-white",
  },
  tech: {
    idle: "bg-[#CCFBF1] text-[#115E59] ring-[#5EEAD4]",
    on: "bg-gradient-to-br from-[#0F766E] to-[#14B8A6] text-white ring-[#0F766E] shadow-lg shadow-teal-700/25",
    plate: "bg-[#0F766E] text-white",
  },
  family: {
    idle: "bg-[#FCE7F3] text-[#9D174D] ring-[#F9A8D4]",
    on: "bg-gradient-to-br from-[#BE185D] to-[#EC4899] text-white ring-[#BE185D] shadow-lg shadow-pink-700/25",
    plate: "bg-[#BE185D] text-white",
  },
  tourism: {
    idle: "bg-[#CFFAFE] text-[#155E75] ring-[#67E8F9]",
    on: "bg-gradient-to-br from-[#0E7490] to-[#06B6D4] text-white ring-[#0E7490] shadow-lg shadow-cyan-700/25",
    plate: "bg-[#0E7490] text-white",
  },
  engineering: {
    idle: "bg-[#FFEDD5] text-[#7C2D12] ring-[#FDBA74]",
    on: "bg-gradient-to-br from-[#9A3412] to-[#EA580C] text-white ring-[#9A3412] shadow-lg shadow-orange-800/25",
    plate: "bg-[#9A3412] text-white",
  },
  health: {
    idle: "bg-[#FEE2E2] text-[#9F1239] ring-[#FECDD3]",
    on: "bg-gradient-to-br from-[#9F1239] to-[#E11D48] text-white ring-[#9F1239] shadow-lg shadow-rose-800/25",
    plate: "bg-[#9F1239] text-white",
  },
  business: {
    idle: "bg-[#FEF9C3] text-[#854D0E] ring-[#FDE047]",
    on: "bg-gradient-to-br from-[#A16207] to-[#EAB308] text-white ring-[#A16207] shadow-lg shadow-yellow-700/25",
    plate: "bg-[#A16207] text-white",
  },
  logistics: {
    idle: "bg-[#E0E7FF] text-[#312E81] ring-[#A5B4FC]",
    on: "bg-gradient-to-br from-[#3730A3] to-[#4F46E5] text-white ring-[#3730A3] shadow-lg shadow-indigo-800/25",
    plate: "bg-[#3730A3] text-white",
  },
};

const LEVEL_TONE: Record<LevelFilter, { idle: string; on: string; plate: string }> = {
  easy: {
    idle: "bg-[#DCFCE7] text-[#166534] ring-[#86EFAC]",
    on: "bg-gradient-to-br from-[#15803D] to-[#22C55E] text-white ring-[#15803D] shadow-lg shadow-green-700/25",
    plate: "bg-[#15803D] text-white",
  },
  medium: {
    idle: "bg-[#FFEDD5] text-[#9A3412] ring-[#FDBA74]",
    on: "bg-gradient-to-br from-[#C2410C] to-[#FB923C] text-white ring-[#C2410C] shadow-lg shadow-orange-600/25",
    plate: "bg-[#C2410C] text-white",
  },
  hard: {
    idle: "bg-[#FEE2E2] text-[#991B1B] ring-[#FCA5A5]",
    on: "bg-gradient-to-br from-[#B91C1C] to-[#EF4444] text-white ring-[#B91C1C] shadow-lg shadow-red-700/25",
    plate: "bg-[#B91C1C] text-white",
  },
  adaptive: {
    idle: "bg-[#FEF3C7] text-[#854D0E] ring-[#FCD34D]",
    on: "bg-gradient-to-br from-[#1E4FA3] via-[#7C3AED] to-[#F59E0B] text-white ring-[#7C3AED] shadow-lg shadow-violet-600/25",
    plate: "bg-[#7C3AED] text-white",
  },
};

export function M0Home() {
  const {
    startGame,
    openGuide,
    closeGuide,
    showGuide,
    lyonMood,
    lyonSpeech,
    practiceLocale,
    topic,
    level,
    mode,
    setPracticeLocale,
    setTopic,
    setLevel,
    setMode,
    setClassroomSeed,
    rollClassroomSeed,
    classroomSeed,
    setDeviceReady,
    micReady,
    cameraReady,
    newSession,
    usedIds,
    setLyon,
  } = useGame();

  const [checking, setChecking] = useState(false);
  const [deviceMsg, setDeviceMsg] = useState<string | null>(null);
  const [showWebViewHelp, setShowWebViewHelp] = useState(false);
  const [webViewMsg, setWebViewMsg] = useState("");
  const [showLookup, setShowLookup] = useState(false);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResult, setLookupResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const gate = assessHardwareGate();
    if (!gate.ok) {
      queueMicrotask(() => {
        setWebViewMsg(gate.messageVi);
        setShowWebViewHelp(true);
        setLyon("encourage", gate.messageVi);
      });
    }
  }, [setLyon]);

  const checkDevices = async () => {
    setChecking(true);
    setDeviceMsg(null);
    let mic = false;
    let cam = false;
    // Unlock playback in the same tap that grants mic (needed for iPhone TTS later)
    await unlockAllMediaPlayback().catch(() => undefined);
    unlockAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
      });
      mic = stream.getAudioTracks().length > 0;
      cam = stream.getVideoTracks().length > 0;
      // Release immediately so Web Speech can own the mic in-game
      stream.getTracks().forEach((t) => t.stop());
      const gate = assessHardwareGate();
      const speechNote = gate.speechOk
        ? ""
        : " · Nhận dạng giọng nói hạn chế — hãy nói gần mic, chậm và rõ.";
      setDeviceMsg(
        (mic && cam
          ? "Mic & Camera sẵn sàng!"
          : mic
            ? "Mic OK — Camera chưa có."
            : "Chưa truy cập được thiết bị.") + speechNote,
      );
    } catch {
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        mic = audioOnly.getAudioTracks().length > 0;
        audioOnly.getTracks().forEach((t) => t.stop());
        setDeviceMsg(
          "Mic OK — Camera bị từ chối (Round 4 vẫn có thể thử sau).",
        );
      } catch {
        setDeviceMsg("Không mở được Mic. Hãy cho phép quyền trình duyệt.");
        const gate = assessHardwareGate();
        if (gate.inAppBrowser) {
          setWebViewMsg(gate.messageVi);
          setShowWebViewHelp(true);
        }
      }
    }
    setDeviceReady(mic, cam);
    setChecking(false);
  };

  const runLookup = async () => {
    setLookupBusy(true);
    setLookupResult(null);
    try {
      const code = lookupCode.trim().toUpperCase();
      const res = await fetch("/api/verify-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = (await res.json()) as {
        error?: string;
        found?: boolean;
        record?: {
          verification_id: string;
          grade: string;
          total_score: number;
          max_score: number;
          cefr?: string;
          job_ready_label?: string;
          student_label?: string;
        };
      };
      if (!res.ok) {
        setLookupResult(data.error || "Không tra cứu được.");
      } else if (data.record) {
        const r = data.record;
        setLookupResult(
          `${r.verification_id} · Hạng ${r.grade} · ${r.total_score}/${r.max_score}` +
            (r.cefr ? ` · CEFR ${r.cefr}` : "") +
            (r.student_label ? ` · ${r.student_label}` : "") +
            (r.job_ready_label ? `\n${r.job_ready_label}` : ""),
        );
      } else {
        setLookupResult("Không tìm thấy phiếu.");
      }
    } catch {
      setLookupResult("Lỗi mạng khi tra cứu.");
    } finally {
      setLookupBusy(false);
    }
  };

  const pillBtn =
    "sq-ui inline-flex min-h-10 items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-sm font-extrabold text-[#1E4FA3] shadow-sm transition hover:bg-[#EFF6FF]";

  return (
    <ScreenShell>
      <HomeBrandHeader
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowLookup(true)}
              className={pillBtn}
            >
              <Search className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden sm:inline">Tra cứu Mã Phiếu</span>
              <span className="sm:hidden">Tra cứu</span>
            </button>
            <button type="button" onClick={newSession} className={pillBtn}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden sm:inline">Phiên mới</span>
            </button>
            <button
              type="button"
              onClick={openGuide}
              className="btn-3d flex h-9 w-9 items-center justify-center rounded-full border-[#163D80] bg-gradient-to-b from-[#2563EB] to-[#1E4FA3] text-white shadow-md md:h-10 md:w-10"
              aria-label="Hướng dẫn"
            >
              <HelpCircle className="h-5 w-5" />
            </button>
          </>
        }
      />

      <div className="sq-desktop-fit mt-1 grid min-h-0 flex-1 grid-cols-1 grid-rows-[7rem_minmax(0,1fr)] gap-1.5 overflow-hidden lg:grid-cols-12 lg:grid-rows-none lg:gap-2">
        {/* Left — Lyon stage */}
        <section className="relative flex h-[7rem] max-h-[7rem] min-h-0 flex-row items-center overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-[#E8F1FF] via-white to-[#FEF3C7]/45 shadow-xl shadow-blue-900/10 max-lg:[&_[data-lyon-bubble]]:hidden lg:col-span-5 lg:h-auto lg:min-h-[18rem] lg:max-h-none lg:flex-col">
          <div className="pointer-events-none absolute left-1/2 top-6 h-28 w-28 -translate-x-1/2 rounded-full bg-[#FBBF24]/30 blur-2xl md:h-36 md:w-36 lg:h-48 lg:w-48" />
          <div className="relative flex min-h-0 w-[5.4rem] flex-none flex-col items-center justify-center px-0.5 py-0.5 lg:w-auto lg:flex-1 lg:px-4 lg:py-3">
            <LyonMascot
              state={lyonMood}
              message={lyonSpeech}
              size="md"
              className="max-lg:origin-center lg:!hidden"
            />
            <LyonMascot
              state={lyonMood}
              message={lyonSpeech}
              size="xl"
              className="hidden lg:flex"
            />
          </div>

          <div className="mx-1 my-1.5 min-w-0 flex-1 rounded-xl border border-slate-200/80 bg-white/90 p-1.5 shadow-sm backdrop-blur md:mx-3 md:mb-3 md:p-2.5 lg:mx-2 lg:my-0 lg:mb-2 lg:flex-none">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="sq-ui flex flex-wrap items-center gap-3 text-sm font-extrabold">
                <span className="inline-flex items-center gap-1.5 text-[#0F172A]">
                  <Mic className="h-4 w-4 text-[#1E4FA3]" aria-hidden />
                  Mic
                  <span
                    className={`ml-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-extrabold ${
                      micReady
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                        : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        micReady ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    {micReady ? "Sẵn sàng" : "Chưa bật"}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#0F172A]">
                  <Video className="h-4 w-4 text-[#1E4FA3]" aria-hidden />
                  Camera
                  <span
                    className={`ml-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-extrabold ${
                      cameraReady
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                        : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        cameraReady ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    {cameraReady ? "Sẵn sàng" : "Chưa bật"}
                  </span>
                </span>
              </div>
              <button
                type="button"
                disabled={checking}
                onClick={() => void checkDevices()}
                className="btn-3d sq-ui inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border-slate-300 bg-white px-3 py-1.5 text-sm font-extrabold text-[#1E4FA3] shadow-sm disabled:opacity-50"
              >
                <Mic className="h-4 w-4" aria-hidden />
                {checking ? "Đang kiểm tra…" : "Test Mic & Gương soi"}
              </button>
            </div>
            {deviceMsg ? (
              <p className="sq-ui mt-1.5 text-sm font-bold text-emerald-800">
                {deviceMsg}
              </p>
            ) : null}
            {usedIds.length > 0 ? (
              <p className="sq-ui mt-1 text-xs font-bold text-[#334155]">
                Đã hỏi {usedIds.length} câu trong phiên này
              </p>
            ) : null}
          </div>
        </section>

        {/* Right — challenge config */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-sky-100 bg-white/95 p-2.5 shadow-xl shadow-blue-900/10 backdrop-blur-md md:p-4 lg:col-span-7">
          <div className="sq-scroll min-h-0 flex-1 space-y-1.5 overflow-y-auto md:space-y-3">
            <div>
              <p className="sq-ui mb-1.5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E3A8A]">
                <Globe className="h-4 w-4" aria-hidden />
                0 · Ngôn ngữ luyện nói
              </p>
              <div className="grid grid-cols-4 gap-2">
                {PRACTICE_LOCALE_OPTIONS.map((id) => {
                  const cfg = PRACTICE_LOCALES[id];
                  const active = practiceLocale === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPracticeLocale(id as PracticeLocaleId)}
                      className={`sq-ui relative flex min-h-11 flex-col items-center justify-center rounded-2xl px-1.5 py-1.5 text-center ring-1 transition active:scale-[0.98] ${
                        active
                          ? "bg-gradient-to-br from-[#1E4FA3] to-[#2563EB] text-white ring-[#1E4FA3] shadow-lg shadow-blue-700/25"
                          : "bg-[#EFF6FF] text-[#1E3A8A] ring-[#BFDBFE]"
                      }`}
                    >
                      <span className="text-sm font-black tracking-wide">
                        {cfg.label}
                      </span>
                      <span
                        className={`text-[10px] font-bold leading-tight ${
                          active ? "text-white/85" : "text-[#64748B]"
                        }`}
                      >
                        {cfg.nameVi.replace("Tiếng ", "")}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="sq-ui mt-1 text-[11px] font-semibold text-[#64748B]">
                Đang luyện: {PRACTICE_LOCALES[practiceLocale].nameVi}
                {practiceLocale !== "en"
                  ? " · Mẫu câu/từ theo ngôn ngữ đích (không dùng bank Anh)."
                  : ""}
              </p>
            </div>

            <div>
              <p className="sq-ui mb-1.5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E3A8A]">
                <Layers className="h-4 w-4" aria-hidden />
                1 · Lĩnh vực chuyên ngành
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {TOPIC_OPTIONS.filter((t) =>
                  topicAllowedForLocale(practiceLocale, t.id),
                ).map((t) => {
                  const id = t.id as TopicFilter;
                  const Icon = TOPIC_ICONS[id] ?? Sparkles;
                  const tone = TOPIC_TONE[id];
                  const active = topic === id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTopic(id)}
                      className={`sq-ui relative flex min-h-11 items-center gap-2 rounded-2xl px-2.5 py-1.5 text-left ring-1 transition active:scale-[0.98] sm:min-h-12 ${active ? tone.on : tone.idle}`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          active ? "bg-white/20 text-white" : tone.plate
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1 text-sm font-extrabold leading-tight">
                        {t.label}
                      </span>
                      {active ? (
                        <Check className="h-4 w-4 shrink-0" strokeWidth={3} aria-hidden />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
              <div>
                <p className="sq-ui mb-1.5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E3A8A]">
                  <Signal className="h-4 w-4" aria-hidden />
                  2a · Cấp độ
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {LEVEL_OPTIONS.map((t) => {
                    const id = t.id as LevelFilter;
                    const tone = LEVEL_TONE[id];
                    const LevelIcon = LEVEL_ICONS[id];
                    const active = level === id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setLevel(id)}
                        className={`sq-ui flex min-h-[4.25rem] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2.5 text-center ring-1 transition active:scale-[0.98] ${
                          active ? tone.on : tone.idle
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-full ${
                            active ? "bg-white/20 text-white" : tone.plate
                          }`}
                        >
                          <LevelIcon className="h-5 w-5" aria-hidden />
                        </span>
                        <span className="text-sm font-extrabold leading-tight">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="sq-ui mb-1.5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E3A8A]">
                  <AudioLines className="h-4 w-4" aria-hidden />
                  2b · Chế độ câu
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {MODE_OPTIONS.map((m) => {
                    const active = mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                      onClick={() => setMode(m.id as SentenceMode)}
                      aria-pressed={active}
                      className={`relative rounded-xl border-2 px-2 py-1.5 text-left transition md:px-2.5 ${
                          active
                            ? "border-[#1E4FA3] bg-blue-50/70 shadow-sm"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        {active ? (
                          <span className="absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#1E4FA3] text-white">
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          </span>
                        ) : null}
                        <span className="sq-ui inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0B1220]">
                          {(() => {
                            const ModeIcon = MODE_ICONS[m.id as SentenceMode];
                            return <ModeIcon className="h-4 w-4 text-[#1E4FA3]" aria-hidden />;
                          })()}
                          {m.label}
                        </span>
                        <span className="sq-ui mt-0.5 hidden text-xs font-semibold leading-snug text-[#334155] sm:block">
                          {m.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2 flex flex-row items-end gap-2 border-t border-slate-100 bg-white pt-2">
            <div className="w-[38%] min-w-0 shrink-0 sm:w-[36%]">
              <p className="sq-ui mb-1 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E3A8A]">
                <Hash className="h-4 w-4" aria-hidden />
                Mã đề lớp
              </p>
              <div className="flex items-center gap-1.5">
                <input
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="4821"
                  value={classroomSeed}
                  onChange={(e) => setClassroomSeed(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-center text-base font-bold tracking-[0.18em] text-[#0B1220] outline-none ring-[#1E4FA3] focus:bg-white focus:ring-2"
                  aria-label="Mã đề lớp học"
                />
                <button
                  type="button"
                  onClick={rollClassroomSeed}
                  className="btn-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-slate-300 bg-white text-[#1E4FA3] shadow-sm"
                  title="Sinh mã ngẫu nhiên"
                  aria-label="Sinh mã ngẫu nhiên"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
            </div>

            <Button
              onClick={() => {
                unlockAudio();
                void unlockAllMediaPlayback();
                const gate = assessHardwareGate();
                if (!gate.ok) {
                  setWebViewMsg(gate.messageVi);
                  setShowWebViewHelp(true);
                  return;
                }
                if (gate.messageVi && !gate.speechOk) {
                  setDeviceMsg(gate.messageVi);
                }
                startGame();
              }}
              className="btn-shimmer min-h-[3.25rem] flex-1 border-b-4 border-[#123A7A] bg-gradient-to-r from-[#123A7A] via-[#1E4FA3] to-[#2B6CB0] text-base font-extrabold shadow-xl shadow-blue-900/25 hover:scale-[1.01] md:text-lg"
            >
              BẮT ĐẦU BÀI TEST
              <ArrowRight className="h-5 w-5" aria-hidden />
            </Button>
          </div>
        </section>
      </div>

      <Modal
        open={showGuide}
        title="Hướng dẫn Lyon Speak"
        onClose={closeGuide}
        actions={
          <Button onClick={closeGuide} className="w-full sm:w-auto">
            Đã hiểu
          </Button>
        }
      >
        <ul className="list-disc space-y-2 pl-5 text-left text-sm text-[#475569]">
          <li>Không đăng nhập — tiến trình lưu sessionStorage (mất khi đóng tab).</li>
          <li>Mã đề lớp 4 số: cùng mã → cùng 16 câu trên mọi máy trong lớp.</li>
          <li>Nói vào mic là Lyon chấm % ngay. Từ khoảng 78% khớp rõ thì qua câu (có confetti). Gần đúng thì Lyon động viên, chưa tung hoa. Tối đa 3 lần nói lại.</li>
          <li>Điểm câu = % khớp × điểm tối đa. Lần nói lại chỉ còn một nửa số điểm đó.</li>
          <li>Giảng viên tra cứu mã SQ-VMH-XXXX ở nút “Tra cứu Mã Phiếu”.</li>
        </ul>
      </Modal>

      <Modal
        open={showWebViewHelp}
        title="Mở bằng Chrome / Safari"
        onClose={() => setShowWebViewHelp(false)}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={async () => {
                const ok = await copyTextToClipboard(window.location.href);
                setCopied(ok);
              }}
            >
              {copied ? "Đã sao chép!" : "Sao chép đường dẫn"}
            </Button>
            <Button onClick={() => setShowWebViewHelp(false)}>Đã hiểu</Button>
          </>
        }
      >
        <p className="text-left text-sm leading-relaxed text-[#475569]">
          {webViewMsg}
        </p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-left text-sm text-[#64748B]">
          <li>Chạm menu ⋯ trong Zalo/Facebook/TikTok.</li>
          <li>Chọn “Mở bằng trình duyệt” (Chrome/Safari).</li>
          <li>Cho phép Micro & Camera, rồi bắt đầu lại bài test.</li>
        </ol>
      </Modal>

      <Modal
        open={showLookup}
        title="Tra cứu Mã Phiếu Điểm"
        onClose={() => setShowLookup(false)}
        actions={
          <Button
            disabled={lookupBusy || !lookupCode.trim()}
            onClick={() => void runLookup()}
          >
            {lookupBusy ? "Đang tra…" : "Kiểm tra"}
          </Button>
        }
      >
        <p className="mb-3 text-left text-sm text-[#475569]">
          Nhập mã dạng <strong>SQ-VMH-XXXX</strong> in trên phiếu PNG / email.
        </p>
        <input
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm uppercase outline-none ring-[#1E4FA3] focus:ring-2"
          placeholder="SQ-VMH-XXXX"
          value={lookupCode}
          onChange={(e) => setLookupCode(e.target.value)}
        />
        {lookupResult ? (
          <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-[#EFF6FF] p-3 text-left text-sm text-[#0F172A]">
            {lookupResult}
          </pre>
        ) : null}
      </Modal>
    </ScreenShell>
  );
}
