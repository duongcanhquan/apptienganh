"use client";

import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  AudioLines,
  Briefcase,
  Building2,
  Check,
  Coffee,
  Cpu,
  Flame,
  Gauge,
  GraduationCap,
  Hash,
  HelpCircle,
  Layers,
  MessageSquare,
  Mic,
  RefreshCw,
  Search,
  Signal,
  Sparkles,
  Sprout,
  Utensils,
  Video,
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
  campus: GraduationCap,
  interview: Briefcase,
  office: Building2,
  hospitality: Utensils,
  tech: Cpu,
};

export function M0Home() {
  const {
    startGame,
    openGuide,
    closeGuide,
    showGuide,
    lyonMood,
    lyonSpeech,
    topic,
    level,
    mode,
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
        : " · Nhận dạng giọng nói hạn chế — dùng Tự chấm nếu cần.";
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

      <div className="sq-desktop-fit mt-1 grid min-h-0 flex-1 grid-cols-1 gap-1.5 overflow-hidden lg:grid-cols-12 lg:gap-2">
        {/* Left — Lyon stage */}
        <section className="sq-mobile-home-lyon relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-[#E8F1FF] via-white to-[#FEF3C7]/45 shadow-xl shadow-blue-900/10 lg:col-span-5">
          <div className="pointer-events-none absolute left-1/2 top-6 h-28 w-28 -translate-x-1/2 rounded-full bg-[#FBBF24]/30 blur-2xl md:h-36 md:w-36" />
          <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center px-2 py-1.5 md:px-4 md:py-2">
            <LyonMascot
              state={lyonMood}
              message={lyonSpeech}
              size="md"
              className="animate-sq-breathe"
            />
          </div>

          <div className="mx-2 mb-2 rounded-xl border border-slate-200/80 bg-white/90 p-2 shadow-sm backdrop-blur md:mx-3 md:mb-3 md:p-2.5">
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
          <div className="sq-scroll min-h-0 flex-1 space-y-2 overflow-y-auto md:space-y-3">
            <div>
              <p className="sq-ui mb-1.5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E3A8A]">
                <Layers className="h-4 w-4" aria-hidden />
                1 · Lĩnh vực chuyên ngành
              </p>
              <div className="flex flex-wrap gap-1.5">
                {TOPIC_OPTIONS.map((t) => {
                  const Icon = TOPIC_ICONS[t.id as TopicFilter] ?? Sparkles;
                  const active = topic === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTopic(t.id as TopicFilter)}
                      className={`sq-ui inline-flex min-h-9 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-extrabold transition ${
                        active
                          ? "bg-gradient-to-r from-[#1E4FA3] to-[#2B6CB0] text-white shadow-md shadow-blue-600/25"
                          : "border border-slate-200 bg-white text-[#475569] hover:border-[#93C5FD] hover:bg-[#E8F1FF]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
              <div>
                <p className="sq-ui mb-1.5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E3A8A]">
                  <Signal className="h-4 w-4" aria-hidden />
                  2a · Cấp độ
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {LEVEL_OPTIONS.map((t) => {
                    const active = level === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setLevel(t.id as LevelFilter)}
                        className={`sq-ui inline-flex min-h-9 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-extrabold transition ${
                          active
                            ? "bg-gradient-to-r from-[#1E4FA3] to-[#2B6CB0] text-white shadow-md shadow-blue-600/25"
                            : "border border-slate-200 bg-white text-[#475569] hover:bg-[#E8F1FF]"
                        }`}
                      >
                        {(() => {
                          const LevelIcon = LEVEL_ICONS[t.id as LevelFilter];
                          return (
                            <LevelIcon
                              className={`h-3.5 w-3.5 ${active ? "text-white" : "text-[#1E4FA3]"}`}
                              aria-hidden
                            />
                          );
                        })()}
                        {t.label}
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
                        <span className="sq-ui mt-0.5 block text-xs font-semibold leading-snug text-[#334155]">
                          {m.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-2 sm:flex-row sm:items-end sm:gap-3">
            <div className="min-w-0 sm:w-[36%]">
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
        title="Hướng dẫn Speak Quest V4.0"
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
          <li>Chấm điểm lai: điểm cục bộ tức thì + Gemini bổ sung âm vị/ngữ điệu.</li>
          <li>Mic lỗi ×2 sẽ nổi bật nút Tự chấm dự phòng.</li>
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
