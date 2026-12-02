import { NextResponse } from "next/server";
import type { AiSessionReport, SkillScores } from "@/types/game";

export type SendReportRequest = {
  to: string;
  cc?: string;
  studentName?: string;
  studentId?: string;
  grade: string;
  totalScore: number;
  maxScore: number;
  skillScores: SkillScores;
  weakWords: string[];
  report: AiSessionReport;
  verificationId?: string;
  cefr?: string;
  jobReadyLabel?: string;
  jobAxes?: {
    intelligibility: number;
    prosody: number;
    context: number;
    professionalTone: number;
  };
  partnerTrust?: number;
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildHtml(body: SendReportRequest): string {
  const name = body.studentName?.trim() || "Người chơi";
  const msv = body.studentId?.trim() || "—";
  const skills = [
    ["IPA (Chương 1)", body.skillScores.ipa, 40],
    ["Trọng âm (Chương 2)", body.skillScores.stress, 80],
    ["Ngữ cảnh (Chương 3)", body.skillScores.context, 120],
    ["Phản xạ (Chương 4)", body.skillScores.communication, 160],
  ] as const;

  const skillRows = skills
    .map(
      ([label, score, designed]) => {
        const max = Math.max(designed, score);
        return `<tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e8eef8;">${escapeHtml(label)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e8eef8;text-align:right;font-weight:700;color:#1E4FA3;">${score} / ${max}</td>
        </tr>`;
      },
    )
    .join("");

  const fixes = body.report.fixes
    .map((f, i) => `<li style="margin:0 0 8px;">${i + 1}. ${escapeHtml(f)}</li>`)
    .join("");

  const weak =
    body.weakWords.length > 0
      ? body.weakWords.map((w) => escapeHtml(w)).join(", ")
      : "—";

  return `<!DOCTYPE html>
<html lang="vi">
<body style="margin:0;padding:0;background:#eaf0fa;font-family:'Segoe UI',Arial,sans-serif;color:#1a2433;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
    <tr><td align="center">
      <table width="640" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 12px 40px rgba(30,79,163,0.15);">
        <tr>
          <td style="background:linear-gradient(135deg,#1E4FA3,#3b82f6);padding:28px 32px;color:#fff;">
            <div style="font-size:12px;letter-spacing:0.2em;text-transform:uppercase;opacity:0.85;">Cao đẳng Việt Mỹ Hà Nội · EQuest</div>
            <div style="font-size:28px;font-weight:800;margin-top:6px;">Speak Quest V4.0</div>
            <div style="margin-top:8px;opacity:0.9;">Phiếu đánh giá năng lực giao tiếp tiếng Anh</div>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px;">
            <table width="100%" style="margin-bottom:20px;">
              <tr>
                <td>
                  <div style="font-size:13px;color:#64748b;">Họ tên / MSV</div>
                  <div style="font-size:18px;font-weight:700;">${escapeHtml(name)} · ${escapeHtml(msv)}</div>
                </td>
                <td align="right">
                  <div style="display:inline-block;background:linear-gradient(180deg,#fbbf24,#f59e0b);color:#1a2433;font-size:32px;font-weight:900;width:72px;height:72px;line-height:72px;border-radius:999px;text-align:center;">${escapeHtml(body.grade)}</div>
                </td>
              </tr>
            </table>

            <div style="background:#eaf0fa;border-radius:14px;padding:16px 18px;margin-bottom:22px;">
              <div style="font-size:13px;color:#64748b;">Tổng điểm · CEFR ${escapeHtml(body.cefr || "—")}</div>
              <div style="font-size:30px;font-weight:800;color:#1E4FA3;">${body.totalScore} <span style="font-size:16px;color:#94a3b8;">/ ${body.maxScore}</span></div>
              <div style="margin-top:8px;font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;color:#1E4FA3;">Verification ID: ${escapeHtml(body.verificationId || "—")}</div>
              <div style="margin-top:6px;font-size:13px;color:#475569;">${escapeHtml(body.jobReadyLabel || "")}</div>
            </div>

            <h3 style="margin:0 0 10px;font-size:16px;color:#1E4FA3;">Hồ sơ năng lực thực chiến (0–100)</h3>
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e8eef8;border-radius:12px;overflow:hidden;margin-bottom:18px;">
              <tr><td style="padding:10px 12px;border-bottom:1px solid #e8eef8;">Độ rõ âm (Intelligibility)</td><td style="padding:10px 12px;border-bottom:1px solid #e8eef8;text-align:right;font-weight:700;color:#1E4FA3;">${body.jobAxes?.intelligibility ?? "—"}</td></tr>
              <tr><td style="padding:10px 12px;border-bottom:1px solid #e8eef8;">Ngữ điệu &amp; Trọng âm (Prosody)</td><td style="padding:10px 12px;border-bottom:1px solid #e8eef8;text-align:right;font-weight:700;color:#1E4FA3;">${body.jobAxes?.prosody ?? "—"}</td></tr>
              <tr><td style="padding:10px 12px;border-bottom:1px solid #e8eef8;">Xử lý ngữ cảnh (Context)</td><td style="padding:10px 12px;border-bottom:1px solid #e8eef8;text-align:right;font-weight:700;color:#1E4FA3;">${body.jobAxes?.context ?? "—"}</td></tr>
              <tr><td style="padding:10px 12px;">Phản xạ &amp; Tác phong (Professional Tone)</td><td style="padding:10px 12px;text-align:right;font-weight:700;color:#1E4FA3;">${body.jobAxes?.professionalTone ?? "—"}</td></tr>
            </table>

            <h3 style="margin:0 0 10px;font-size:16px;color:#1E4FA3;">Bảng điểm 4 kỹ năng (điểm game)</h3>
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e8eef8;border-radius:12px;overflow:hidden;margin-bottom:22px;">
              ${skillRows}
            </table>

            <h3 style="margin:0 0 10px;font-size:16px;color:#1E4FA3;">Nhận xét AI (Lyon)</h3>
            <p style="margin:0 0 14px;line-height:1.55;">${escapeHtml(body.report.overview)}</p>

            <h3 style="margin:0 0 10px;font-size:16px;color:#D32F2F;">3 điểm cần khắc phục ngay</h3>
            <ul style="margin:0 0 18px;padding-left:18px;line-height:1.5;">${fixes}</ul>

            <h3 style="margin:0 0 10px;font-size:16px;color:#1E4FA3;">Lộ trình luyện tập</h3>
            <p style="margin:0 0 18px;line-height:1.55;">${escapeHtml(body.report.roadmap)}</p>

            <h3 style="margin:0 0 10px;font-size:16px;color:#1E4FA3;">Từ cần ôn tập</h3>
            <p style="margin:0;line-height:1.55;background:#fff7ed;border-radius:10px;padding:12px 14px;">${weak}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 32px 24px;font-size:12px;color:#94a3b8;border-top:1px solid #eef2f7;">
            Verification ID ${escapeHtml(body.verificationId || "—")} · Uy tín đối tác ${body.partnerTrust != null ? Math.round(body.partnerTrust) + "%" : "—"} · Gửi qua n8n.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function validEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

export async function POST(req: Request) {
  let body: SendReportRequest;
  try {
    body = (await req.json()) as SendReportRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const to = String(body.to ?? "").trim();
  const cc = String(body.cc ?? "").trim();
  const studentName = String(body.studentName ?? "").trim();
  if (!studentName) {
    return NextResponse.json({ error: "Chưa nhập họ tên" }, { status: 400 });
  }
  if (!validEmail(to)) {
    return NextResponse.json({ error: "Email người nhận không hợp lệ" }, { status: 400 });
  }
  if (cc && !validEmail(cc)) {
    return NextResponse.json({ error: "Email CC không hợp lệ" }, { status: 400 });
  }

  const webhookUrl = process.env.N8N_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return NextResponse.json(
      {
        error:
          "N8N_WEBHOOK_URL chưa được cấu hình trên Vercel. Dán URL Production webhook của n8n.",
      },
      { status: 503 },
    );
  }

  const asStringList = (v: unknown): string[] =>
    Array.isArray(v)
      ? v.map((x) => String(x ?? "").trim()).filter(Boolean)
      : [];
  const asNum = (v: unknown, fallback = 0) => {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : fallback;
  };

  const reportRaw = body.report ?? {
    overview: "",
    fixes: [],
    roadmap: "",
    weakWords: [],
  };
  const report = {
    overview: String(reportRaw.overview ?? "").trim(),
    fixes: asStringList(reportRaw.fixes),
    roadmap: String(reportRaw.roadmap ?? "").trim(),
    weakWords: asStringList(reportRaw.weakWords),
  };
  const skillScores = {
    ipa: asNum(body.skillScores?.ipa),
    stress: asNum(body.skillScores?.stress),
    context: asNum(body.skillScores?.context),
    communication: asNum(body.skillScores?.communication),
  };
  const weakWords = asStringList(body.weakWords ?? report.weakWords);
  const grade = String(body.grade ?? "C").trim() || "C";
  const totalScore = asNum(body.totalScore);
  const maxScore = asNum(body.maxScore, 400);
  const normalized: SendReportRequest = {
    to,
    cc,
    studentName,
    studentId: String(body.studentId ?? "").trim(),
    grade,
    totalScore,
    maxScore,
    skillScores,
    weakWords,
    report,
    verificationId: String(body.verificationId ?? "").trim(),
    cefr: String(body.cefr ?? "").trim(),
    jobReadyLabel: String(body.jobReadyLabel ?? "").trim(),
    jobAxes: body.jobAxes
      ? {
          intelligibility: asNum(body.jobAxes.intelligibility),
          prosody: asNum(body.jobAxes.prosody),
          context: asNum(body.jobAxes.context),
          professionalTone: asNum(body.jobAxes.professionalTone),
        }
      : undefined,
    partnerTrust:
      body.partnerTrust == null ? undefined : asNum(body.partnerTrust),
  };
  const subject = `Speak Quest — Phiếu điểm ${grade} (${totalScore}/${maxScore})`;
  const html = buildHtml(normalized);

  const payload = {
    event: "speak_quest.report",
    source: "speak-quest-vercel",
    sentAt: new Date().toISOString(),
    to,
    cc: cc || null,
    subject,
    html,
    studentName: normalized.studentName || "",
    studentId: normalized.studentId || "",
    grade,
    totalScore,
    maxScore,
    verificationId: normalized.verificationId || "",
    cefr: normalized.cefr || "",
    jobReadyLabel: normalized.jobReadyLabel || "",
    jobAxes: normalized.jobAxes ?? null,
    partnerTrust: normalized.partnerTrust ?? null,
    skillScores,
    weakWords,
    report,
  };

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const secret = process.env.N8N_WEBHOOK_SECRET?.trim();
  if (secret) {
    headers["X-Speak-Quest-Secret"] = secret;
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20_000);
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    clearTimeout(timer);

    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { raw: text.slice(0, 500) };
    }

    if (!res.ok) {
      console.error("[send-report] n8n", res.status, data);
      return NextResponse.json(
        {
          error: `n8n webhook lỗi HTTP ${res.status}. Kiểm tra workflow Active + URL Production.`,
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ ok: true, provider: "n8n", data });
  } catch (err) {
    console.error("[send-report] n8n", err);
    return NextResponse.json(
      {
        error:
          "Không gọi được n8n webhook (timeout/mạng). Kiểm tra URL public và firewall.",
      },
      { status: 500 },
    );
  }
}
