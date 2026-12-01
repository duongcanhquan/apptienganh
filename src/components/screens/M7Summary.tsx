"use client";

import { toPng } from "html-to-image";
import { useEffect, useMemo, useRef, useState } from "react";
import { LyonMascot } from "@/components/LyonMascot";
import { ScreenShell } from "@/components/ScreenShell";
import { Button } from "@/components/ui/Button";
import { useGame } from "@/context/GameContext";
import { buildJobReadiness } from "@/lib/jobReadiness";
import { ROUND_LEVEL, ROUND_MAX } from "@/lib/scoring";
import { saveTestVerification } from "@/lib/testVerifications";
import type { RoundNumber } from "@/types/game";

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
    // Soft-save once when scorecard mounts / job id ready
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
      { key: "ipa", label: "IPA", max: 40 },
      { key: "stress", label: "Trọng âm", max: 80 },
      { key: "context", label: "Ngữ cảnh", max: 120 },
      { key: "communication", label: "Phản xạ", max: 160 },
    ];

  const reviewWords = [
    ...new Set(sessionLogs.flatMap((l) => l.wrongWords).filter(Boolean)),
  ].slice(0, 12);

  return (
    <ScreenShell>
      <div className="sq-scroll flex min-h-0 flex-1 flex-col items-center gap-4 py-1">
        <LyonMascot state={lyonMood} message={lyonSpeech} size="sm" />

        <div
          ref={cardRef}
          className="relative w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/80 bg-white/95 p-5 shadow-2xl shadow-amber-900/15 backdrop-blur-md md:p-7"
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-amber-100/50 via-transparent to-sky-100/40" />
          <div className="relative text-center">
            <p className="font-display text-xs font-bold uppercase tracking-[0.25em] text-brand">
              Speak Quest · Real-world Assessment
            </p>
            <p className="mt-2 text-sm text-ink/60">
              {studentName.trim() || "Người chơi ẩn danh"}
              {studentId.trim() ? ` · ${studentId.trim()}` : ""}
            </p>
            <p className="mt-1 font-mono text-[11px] font-bold tracking-wider text-brand">
              Verification ID: {job.verificationId}
            </p>

            <div className="mx-auto mt-4 flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-b from-gold-bright to-gold shadow-lg shadow-amber-700/30 ring-4 ring-white">
              <span className="badge-foil font-display text-5xl font-black">
                {totals.grade}
              </span>
            </div>

            <p className="font-display mt-4 text-4xl font-black text-brand md:text-5xl">
              {totals.score}
              <span className="text-xl font-bold text-ink/40">
                {" "}
                / {totals.maxScore || maxTotal || 400}
              </span>
            </p>
            <p className="mt-2 text-sm font-semibold text-ink/70">
              CEFR ước lượng:{" "}
              <span className="text-brand">{job.cefr}</span>
            </p>
            <p className="mt-1 text-xs text-ink/55">{job.jobReadyLabel}</p>
            {partnerTrust > 0 ? (
              <p className="mt-1 text-xs text-ink/45">
                Uy tín đối tác cuối: {Math.round(partnerTrust)}%
                {boons.history.length
                  ? ` · Boons: ${boons.history.length}`
                  : ""}
              </p>
            ) : null}

            <div className="mt-5 space-y-2 text-left">
              {(
                [
                  ["Độ rõ âm (Intelligibility)", job.axes.intelligibility],
                  ["Ngữ điệu & Trọng âm (Prosody)", job.axes.prosody],
                  ["Xử lý ngữ cảnh (Context)", job.axes.context],
                  ["Phản xạ & Tác phong (Professional Tone)", job.axes.professionalTone],
                ] as const
              ).map(([label, score]) => (
                <div key={label}>
                  <div className="mb-1 flex justify-between text-xs font-semibold text-ink/70">
                    <span>{label}</span>
                    <span>{score}/100</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-brand-soft">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand to-brand-bright"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 text-left">
              {skillBars.map((s) => {
                const score = skillScores[s.key];
                return (
                  <p key={s.key} className="text-[11px] text-ink/45">
                    Act {s.label}: {score}/{s.max}
                  </p>
                );
              })}
            </div>

            <div className="mt-4 space-y-2 text-left">
              {([1, 2, 3, 4] as RoundNumber[]).map((r) => {
                const found = roundResults.find((x) => x.round === r);
                const max = ROUND_MAX[r];
                const score = found?.score ?? 0;
                return (
                  <p key={r} className="text-xs text-ink/55">
                    Chương {r} · {ROUND_LEVEL[r]}:{" "}
                    {found ? `${score}/${max}` : "—"}
                  </p>
                );
              })}
            </div>
          </div>
        </div>

        <div className="w-full max-w-lg rounded-3xl border border-white/70 bg-white/90 p-4 text-left shadow-lg md:p-5">
          <p className="font-display text-sm font-bold text-brand">
            Nhận xét AI (Lyon)
          </p>
          {aiReportLoading ? (
            <p className="mt-2 text-sm text-ink/50">Đang phân tích sessionLogs…</p>
          ) : aiReport ? (
            <>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">
                {aiReport.overview}
              </p>
              <p className="mt-3 text-xs font-bold uppercase tracking-wide text-accent">
                3 điểm khắc phục ngay
              </p>
              <ol className="mt-1 list-decimal space-y-1 pl-4 text-sm text-ink/75">
                {aiReport.fixes.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ol>
              <p className="mt-3 text-xs font-bold uppercase tracking-wide text-brand">
                Lộ trình
              </p>
              <p className="mt-1 text-sm text-ink/75">{aiReport.roadmap}</p>
              {(aiReport.weakWords.length > 0 || reviewWords.length > 0) && (
                <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Từ cần ôn:{" "}
                  {(aiReport.weakWords.length
                    ? aiReport.weakWords
                    : reviewWords
                  ).join(", ")}
                </p>
              )}
            </>
          ) : (
            <p className="mt-2 text-sm text-ink/50">Chưa có báo cáo.</p>
          )}
        </div>

        <div className="w-full max-w-lg rounded-3xl border border-brand/15 bg-white/90 p-4 text-left shadow-lg md:p-5">
          <p className="font-display text-sm font-bold text-brand">
            Gửi kết quả & đánh giá về Email
          </p>
          <p className="mt-1 text-xs text-ink/45">
            Họ tên/MSV chỉ in trên phiếu gửi mail — không lưu database.
          </p>
          <div className="mt-3 grid gap-2">
            <input
              className="rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm outline-none ring-brand focus:ring-2"
              placeholder="Email người nhận *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              className="rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm outline-none ring-brand focus:ring-2"
              placeholder="Email giảng viên CC (tuỳ chọn)"
              value={cc}
              onChange={(e) => setCc(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                className="rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm outline-none ring-brand focus:ring-2"
                placeholder="Họ tên"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
              />
              <input
                className="rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm outline-none ring-brand focus:ring-2"
                placeholder="MSV"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
              />
            </div>
          </div>
          <Button
            className="mt-3 w-full"
            disabled={sending || !email.trim()}
            onClick={() => void sendEmail()}
          >
            {sending ? "Đang gửi…" : "Gửi phiếu điểm qua Email"}
          </Button>
          {mailStatus ? (
            <p className="mt-2 text-center text-xs font-semibold text-brand">
              {mailStatus}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap justify-center gap-3 pb-3">
          <Button
            size="md"
            variant="gold"
            onClick={() => void saveCard()}
            disabled={saving}
          >
            {saving ? "Đang xuất…" : "Tải ảnh Phiếu điểm (PNG)"}
          </Button>
          <Button onClick={playAgain}>Chơi tiếp lượt mới (Không trùng câu)</Button>
          <Button variant="ghost" onClick={newSession}>
            Phiên mới
          </Button>
        </div>
      </div>
    </ScreenShell>
  );
}
