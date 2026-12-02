"use client";

import { toPng } from "html-to-image";
import {
  AudioWaveform,
  BookOpen,
  Download,
  Mail,
  MessagesSquare,
  Mic2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BRAND_ASSETS } from "@/components/BrandLogos";
import { LyonMascot } from "@/components/LyonMascot";
import { ScreenShell } from "@/components/ScreenShell";
import { Button } from "@/components/ui/Button";
import { useGame } from "@/context/GameContext";
import { buildJobReadiness } from "@/lib/jobReadiness";
import { ROUND_LEVEL, ROUND_MAX } from "@/lib/scoring";
import { saveTestVerification } from "@/lib/testVerifications";
import type { RoundNumber } from "@/types/game";

const SKILL_COLORS: Record<string, string> = {
  ipa: "from-sky-400 to-[#1E4FA3]",
  stress: "from-amber-300 to-[#F59E0B]",
  context: "from-teal-400 to-[#0F766E]",
  communication: "from-rose-400 to-[#D32F2F]",
};

const SKILL_LABELS: Record<string, string> = {
  ipa: "Độ rõ âm",
  stress: "Trọng âm",
  context: "Ngữ cảnh",
  communication: "Phản xạ",
};

const SKILL_ICONS: Record<string, LucideIcon> = {
  ipa: Mic2,
  stress: AudioWaveform,
  context: BookOpen,
  communication: MessagesSquare,
};

export function M7Summary() {
  const {
    playerLabel,
    roundResults,
    totals,
    playAgain,
    newSession,
    lyonMood,
    lyonSpeech,
    skillScores,
    sessionLogs,
    aiReport,
    aiReportLoading,
    fetchAiReport,
    verificationId,
    intonationSamples,
    partnerTrust,
    boons,
  } = useGame();

  const cardRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState("");
  const [cc, setCc] = useState("");
  const [studentName, setStudentName] = useState(playerLabel || "");
  const [studentId, setStudentId] = useState("");
  const [mailStatus, setMailStatus] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!aiReport && !aiReportLoading) void fetchAiReport();
  }, [aiReport, aiReportLoading, fetchAiReport]);

  const maxTotal = Math.max(
    totals.maxScore,
    Object.values(ROUND_MAX).reduce((a, b) => a + b, 0),
  );

  const avgIntonation =
    intonationSamples.length > 0
      ? intonationSamples.reduce((a, b) => a + b, 0) / intonationSamples.length
      : undefined;

  const job = useMemo(
    () =>
      buildJobReadiness(skillScores, {
        avgIntonation,
        verificationId: verificationId || undefined,
      }),
    [avgIntonation, skillScores, verificationId],
  );

  useEffect(() => {
    if (!job.verificationId) return;
    void saveTestVerification({
      verification_id: job.verificationId,
      grade: totals.grade,
      total_score: totals.score,
      max_score: totals.maxScore || maxTotal || 400,
      cefr: job.cefr,
      job_ready_label: job.jobReadyLabel,
      skill_scores: skillScores,
      job_axes: job.axes,
      partner_trust: partnerTrust,
      student_label: studentName.trim() || playerLabel || null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.verificationId]);

  const saveCard = async () => {
    if (!cardRef.current) return;
    setSaving(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#ffffff",
      });
      const a = document.createElement("a");
      a.download = `speak-quest-${studentName || "player"}-${totals.grade}.png`;
      a.href = dataUrl;
      a.click();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const sendEmail = async () => {
    if (!aiReport) {
      setMailStatus("Đợi báo cáo AI xong rồi gửi.");
      return;
    }
    setSending(true);
    setMailStatus(null);
    try {
      const res = await fetch("/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: email.trim(),
          cc: cc.trim() || undefined,
          studentName: studentName.trim(),
          studentId: studentId.trim(),
          grade: totals.grade,
          totalScore: totals.score,
          maxScore: totals.maxScore || maxTotal,
          skillScores,
          weakWords: aiReport.weakWords,
          report: aiReport,
          verificationId: job.verificationId,
          cefr: job.cefr,
          jobReadyLabel: job.jobReadyLabel,
          jobAxes: job.axes,
          partnerTrust,
        }),
      });
      const data = (await res.json()) as { error?: string; ok?: boolean };
      if (!res.ok) {
        setMailStatus(data.error || "Gửi email thất bại.");
      } else {
        setMailStatus("Đã gửi phiếu điểm & đánh giá AI!");
      }
    } catch {
      setMailStatus("Không kết nối được máy chủ gửi mail.");
    } finally {
      setSending(false);
    }
  };

  const skillBars: { key: keyof typeof skillScores; label: string; max: number }[] =
    [
      { key: "ipa", label: SKILL_LABELS.ipa, max: 40 },
      { key: "stress", label: SKILL_LABELS.stress, max: 80 },
      { key: "context", label: SKILL_LABELS.context, max: 120 },
      { key: "communication", label: SKILL_LABELS.communication, max: 160 },
    ];

  const reviewWords = [
    ...new Set(sessionLogs.flatMap((l) => l.wrongWords).filter(Boolean)),
  ].slice(0, 12);

  const weakTags =
    aiReport?.weakWords?.length ? aiReport.weakWords : reviewWords;

  return (
    <ScreenShell className="!gap-0">
      <div className="sq-desktop-fit grid min-h-0 flex-1 auto-rows-max content-start grid-cols-1 gap-1.5 overflow-y-auto overscroll-contain lg:grid-cols-12 lg:grid-rows-1 lg:gap-2 lg:overflow-hidden">
        {/* Left — PNG export certificate */}
        <div
          ref={cardRef}
          className="relative flex h-auto min-h-0 flex-col overflow-visible rounded-2xl border border-sky-100 bg-white p-2.5 shadow-xl shadow-blue-900/10 lg:col-span-5 lg:overflow-hidden md:p-3"
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#E8F1FF] via-transparent to-[#FEF3C7]/40" />
          <div className="relative flex min-h-0 flex-1 flex-col text-center">
            <div className="mb-1 inline-flex self-center items-center gap-1 rounded-full bg-[#E8F1FF] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#1E4FA3] ring-1 ring-[#BFDBFE]">
              <Sparkles className="h-3 w-3" />
              Digital Skill Certificate
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <img
                src={BRAND_ASSETS.vietmyBlue}
                alt="Cao đẳng Việt Mỹ"
                crossOrigin="anonymous"
                className="h-14 w-auto rounded-lg border border-slate-200/70 bg-white object-contain p-0.5 shadow-sm"
              />
              <img
                src={BRAND_ASSETS.equest}
                alt="EQuest"
                crossOrigin="anonymous"
                className="h-14 w-auto rounded-lg border border-slate-200/70 bg-white object-contain p-0.5 shadow-sm"
              />
            </div>

            <p className="mt-1 text-[11px] text-[#475569]">
              {studentName.trim() || "Người chơi ẩn danh"}
              {studentId.trim() ? ` · ${studentId.trim()}` : ""}
            </p>
            <p className="font-mono text-[10px] font-bold tracking-wider text-[#1E4FA3]">
              {job.verificationId || "SQ-VMH-XXXX"}
            </p>

            <div className="relative mx-auto mt-1.5 flex h-14 w-14 items-center justify-center md:h-16 md:w-16">
              <div className="absolute inset-0 animate-spin rounded-full bg-gradient-to-r from-amber-300 via-yellow-100 to-amber-500 opacity-70 [animation-duration:8s]" />
              <div className="relative flex h-[88%] w-[88%] items-center justify-center rounded-full bg-gradient-to-b from-[#FBBF24] to-[#F59E0B] shadow-lg ring-2 ring-white">
                <span className="badge-foil font-display text-2xl font-black md:text-3xl">
                  {totals.grade}
                </span>
              </div>
            </div>

            <p className="font-display mt-1 text-2xl font-black text-[#0B1220] md:text-3xl">
              {totals.score}
              <span className="text-sm font-bold text-[#94A3B8]">
                {" "}
                / {totals.maxScore || maxTotal || 400}
              </span>
            </p>
            <p className="text-[11px] font-semibold text-[#475569]">
              CEFR: <span className="text-[#1E4FA3]">{job.cefr}</span>
              {partnerTrust > 0 ? ` · Trust ${Math.round(partnerTrust)}%` : ""}
            </p>

            <div className="mt-1.5 space-y-1 text-left lg:min-h-0 lg:flex-1">
              {skillBars.map((s) => {
                const score = skillScores[s.key];
                const max = Math.max(s.max, score);
                const pct = Math.min(100, Math.round((score / max) * 100));
                return (
                  <div key={s.key}>
                    <div className="sq-ui mb-0.5 flex justify-between text-xs font-bold text-[#334155]">
                      <span className="inline-flex items-center gap-1.5">
                        {(() => {
                          const SkillIcon = SKILL_ICONS[s.key];
                          return SkillIcon ? (
                            <SkillIcon className="h-3.5 w-3.5 text-[#1E4FA3]" aria-hidden />
                          ) : null;
                        })()}
                        {s.label}
                      </span>
                      <span>
                        {score}/{max}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${SKILL_COLORS[s.key]}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-1.5 grid shrink-0 grid-cols-2 gap-1 text-left">
              {([1, 2, 3, 4] as RoundNumber[]).map((r) => {
                const found = roundResults.find((x) => x.round === r);
                const max = ROUND_MAX[r];
                const score = found?.score ?? 0;
                return (
                  <p
                    key={r}
                    className="rounded-md bg-slate-50 px-1.5 py-0.5 text-[10px] text-[#64748B]"
                  >
                    Ch.{r} {ROUND_LEVEL[r]}:{" "}
                    <span className="font-semibold text-[#0B1220]">
                      {found ? `${score}/${max}` : "—"}
                    </span>
                  </p>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right — AI notes + actions */}
        <div className="flex min-h-0 flex-col gap-2 overflow-visible lg:col-span-7 lg:overflow-hidden">
          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-sky-100 bg-gradient-to-r from-[#E8F1FF] to-white px-2.5 py-1.5 shadow-sm">
            <LyonMascot state={lyonMood} message={undefined} size="sm" />
            <p className="text-[11px] font-semibold text-[#475569] md:text-xs">
              {lyonSpeech ||
                "Phiếu đánh giá sẵn sàng — ôn lại điểm yếu rồi chơi lượt mới!"}
            </p>
          </div>

          <div className="flex max-h-40 min-h-0 flex-col overflow-hidden rounded-2xl border border-sky-100 bg-white/95 p-2.5 shadow-lg md:p-3 lg:max-h-none lg:flex-1">
            <p className="font-display shrink-0 text-xs font-bold text-[#1E4FA3] md:text-sm">
              Nhận xét chi tiết từ AI &amp; Lyon
            </p>
            <div className="mt-1.5 min-h-16 flex-1 overflow-y-auto pr-1 text-left">
              {aiReportLoading ? (
                <p className="text-sm text-[#94A3B8]">Đang phân tích session…</p>
              ) : aiReport ? (
                <>
                  <p className="text-xs leading-relaxed text-[#334155] md:text-sm">
                    {aiReport.overview}
                  </p>
                  <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wide text-[#D32F2F]">
                    3 điểm khắc phục
                  </p>
                  <ol className="mt-0.5 list-decimal space-y-0.5 pl-4 text-xs text-[#475569] md:text-sm">
                    {aiReport.fixes.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ol>
                  <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wide text-[#1E4FA3]">
                    Lộ trình
                  </p>
                  <p className="mt-0.5 text-xs text-[#475569] md:text-sm">
                    {aiReport.roadmap}
                  </p>
                </>
              ) : (
                <p className="text-sm text-[#94A3B8]">Chưa có báo cáo.</p>
              )}
            </div>

            {weakTags.length > 0 ? (
              <div className="mt-1.5 flex shrink-0 flex-wrap gap-1">
                {weakTags.slice(0, 8).map((w) => (
                  <span
                    key={w}
                    className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900 ring-1 ring-amber-100"
                  >
                    {w}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <div className="shrink-0 rounded-2xl border border-sky-100 bg-white/95 p-2.5 shadow-lg">
            <p className="sq-ui inline-flex items-center gap-1.5 text-sm font-extrabold text-[#1E4FA3]">
              <Mail className="h-4 w-4" aria-hidden />
              Email nhận báo cáo
            </p>
            <div className="mt-1.5 grid gap-1 sm:grid-cols-2">
              <label className="block">
                <span className="sq-ui text-[11px] font-bold text-[#334155]">Họ tên *</span>
                <input
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none ring-[#1E4FA3] focus:ring-2"
                  placeholder="Nguyễn Văn A"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="sq-ui text-[11px] font-bold text-[#334155]">MSV</span>
                <input
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none ring-[#1E4FA3] focus:ring-2"
                  placeholder="VMH2026001"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="sq-ui text-[11px] font-bold text-[#334155]">Email người nhận *</span>
                <input
                  type="email"
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none ring-[#1E4FA3] focus:ring-2"
                  placeholder="ten@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="sq-ui text-[11px] font-bold text-[#334155]">CC giảng viên</span>
                <input
                  type="email"
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none ring-[#1E4FA3] focus:ring-2"
                  placeholder="giangvien@gmail.com"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                />
              </label>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              <Button
                size="md"
                disabled={
                  sending ||
                  !studentName.trim() ||
                  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
                }
                onClick={() => void sendEmail()}
              >
                <Mail className="h-3.5 w-3.5" />
                {sending ? "Đang gửi…" : "Gửi báo cáo"}
              </Button>
              <Button
                size="md"
                variant="gold"
                onClick={() => void saveCard()}
                disabled={saving}
              >
                <Download className="h-3.5 w-3.5" />
                {saving ? "Đang xuất…" : "Tải ảnh Phiếu"}
              </Button>
              <Button size="md" onClick={playAgain}>
                <RotateCcw className="h-3.5 w-3.5" />
                Chơi lại
              </Button>
              <Button size="md" variant="ghost" onClick={newSession}>
                Phiên mới
              </Button>
            </div>
            {mailStatus ? (
              <p className="mt-1 text-center text-[11px] font-semibold text-[#1E4FA3]">
                {mailStatus}
              </p>
            ) : null}
            {boons.history.length ? (
              <p className="mt-0.5 text-center text-[10px] text-[#94A3B8]">
                Boons đã chọn: {boons.history.length}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </ScreenShell>
  );
}
