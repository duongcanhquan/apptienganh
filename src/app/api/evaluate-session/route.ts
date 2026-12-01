import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import type { SessionLog, SkillScores } from "@/types/game";

export type EvaluateSessionRequest = {
  sessionLogs: SessionLog[];
  skillScores: SkillScores;
  totalScore: number;
  maxScore: number;
};

export type EvaluateSessionResponse = {
  overview: string;
  fixes: string[];
  roadmap: string;
  weakWords: string[];
};

function heuristic(body: EvaluateSessionRequest): EvaluateSessionResponse {
  const wrong = body.sessionLogs.flatMap((l) => l.wrongWords).filter(Boolean);
  const unique = [...new Set(wrong)].slice(0, 8);
  const pct =
    body.maxScore > 0
      ? Math.round((body.totalScore / body.maxScore) * 100)
      : 0;

  const weakAxis = (
    Object.entries(body.skillScores) as [keyof SkillScores, number][]
  ).sort((a, b) => a[1] - b[1])[0]?.[0];

  const axisLabel: Record<keyof SkillScores, string> = {
    ipa: "phát âm IPA",
    stress: "trọng âm",
    context: "ngữ cảnh & điền từ",
    communication: "phản xạ giao tiếp",
  };

  return {
    overview: `Bạn hoàn thành bài test với ${body.totalScore}/${body.maxScore} điểm (${pct}%). Trục cần chú ý nhất hiện tại là ${axisLabel[weakAxis ?? "ipa"]}. Lyon thấy bạn đã cố gắng tốt — hãy ôn các từ hay vấp để lên hạng nhanh hơn.`,
    fixes: [
      unique[0]
        ? `Ôn phát âm từ “${unique[0]}” — tách âm tiết và đọc chậm 3 lần.`
        : "Luyện đọc to 5 từ mới mỗi ngày, ghi âm và so với mẫu TTS.",
      "Chú ý trọng âm từ nhiều âm tiết: phóng to âm tiết nhấn, hạ giọng các âm còn lại.",
      "Khi nói câu dài, ngắt nhịp theo cụm nghĩa (chunking) thay vì đọc từng từ rời.",
    ],
    roadmap: `Tuần 1: 10 phút/ngày shadowing câu dài Chương 1–2. Tuần 2: luyện điền từ ngữ cảnh + đọc cả câu. Tuần 3: nhập vai 4 tình huống Studio và tự quay video. Tập trung đặc biệt vào ${axisLabel[weakAxis ?? "communication"]}.`,
    weakWords: unique,
  };
}

export async function POST(req: Request) {
  let body: EvaluateSessionRequest;
  try {
    body = (await req.json()) as EvaluateSessionRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const sessionLogs = Array.isArray(body.sessionLogs) ? body.sessionLogs : [];
  const skillScores = body.skillScores ?? {
    ipa: 0,
    stress: 0,
    context: 0,
    communication: 0,
  };
  const totalScore = Number(body.totalScore) || 0;
  const maxScore = Number(body.maxScore) || 400;

  const payload: EvaluateSessionRequest = {
    sessionLogs,
    skillScores,
    totalScore,
    maxScore,
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(heuristic(payload));
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const compactLogs = sessionLogs.slice(-24).map((l) => ({
      id: l.questionId,
      act: l.act,
      prompt: l.prompt.slice(0, 120),
      transcript: l.transcript.slice(0, 120),
      score: `${l.score}/${l.maxScore}`,
      wrong: l.wrongWords.slice(0, 4),
      passed: l.passed,
    }));

    const prompt = `Bạn là Lyon — huấn luyện viên Speak Quest cho sinh viên Việt Nam.
Phân tích phiên làm bài và trả về báo cáo TIẾNG VIỆT.

Điểm tổng: ${totalScore}/${maxScore}
Điểm 4 trục: IPA=${skillScores.ipa}, Stress=${skillScores.stress}, Context=${skillScores.context}, Communication=${skillScores.communication}
Nhật ký (tóm tắt): ${JSON.stringify(compactLogs)}

Yêu cầu JSON:
- overview: 2–3 câu nhận xét tổng quan (tiếng Việt, thân thiện).
- fixes: đúng 3 điểm cần khắc phục ngay về phát âm/ngữ pháp (mảng 3 chuỗi tiếng Việt).
- roadmap: 1 đoạn gợi ý lộ trình luyện tập (tiếng Việt).
- weakWords: tối đa 8 từ tiếng Anh cần ôn (lấy từ wrongWords nếu có).

Chỉ trả JSON với các khóa: overview, fixes, roadmap, weakWords.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });

    const text = response.text?.trim() || "";
    const fallback = heuristic(payload);
    let parsed: Partial<EvaluateSessionResponse> = {};
    try {
      parsed = JSON.parse(text) as Partial<EvaluateSessionResponse>;
    } catch {
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]) as Partial<EvaluateSessionResponse>;
        } catch {
          return NextResponse.json(fallback);
        }
      } else {
        return NextResponse.json(fallback);
      }
    }

    const fixes = Array.isArray(parsed.fixes)
      ? parsed.fixes.map((f) => String(f).trim()).filter(Boolean).slice(0, 3)
      : [];

    while (fixes.length < 3) {
      fixes.push(fallback.fixes[fixes.length] ?? "Luyện nói to 10 phút mỗi ngày.");
    }

    return NextResponse.json({
      overview: String(parsed.overview ?? "").trim() || fallback.overview,
      fixes,
      roadmap: String(parsed.roadmap ?? "").trim() || fallback.roadmap,
      weakWords: Array.isArray(parsed.weakWords)
        ? parsed.weakWords.map((w) => String(w).trim()).filter(Boolean).slice(0, 8)
        : fallback.weakWords,
    } satisfies EvaluateSessionResponse);
  } catch (err) {
    console.error("[evaluate-session]", err);
    return NextResponse.json(heuristic(payload), { status: 200 });
  }
}
