import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export type EvaluateAudioRequest = {
  audioBase64: string;
  mimeType?: string;
  expectedText: string;
  act?: number;
  word?: string | null;
};

export type EvaluateAudioResponse = {
  actualHeard: string;
  pronunciationErrors: string[];
  intonationScore: number;
  fluencyWpm: number;
  improvedSentence: string;
  feedbackVi: string;
  criticalError: boolean;
};

function clamp(n: unknown, min: number, max: number): number {
  const v = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, Math.round(v)));
}

function heuristic(body: EvaluateAudioRequest): EvaluateAudioResponse {
  const expected = body.expectedText.trim();
  const words = expected.split(/\s+/).filter(Boolean).length || 1;
  return {
    actualHeard: expected || "(không nghe rõ)",
    pronunciationErrors: body.word
      ? [`Kiểm tra lại trọng âm / âm cuối của “${body.word}”.`]
      : ["Ngữ điệu hơi đều — hãy nhấn rõ từ khóa quan trọng."],
    intonationScore: 62,
    fluencyWpm: Math.min(140, Math.max(70, words * 18)),
    improvedSentence: expected,
    feedbackVi:
      "Gemini multimodal chưa khả dụng — dùng đánh giá heuristic. Hãy đọc chậm, nhấn âm tiết vàng, và giữ nhịp câu.",
    criticalError: false,
  };
}

export async function POST(req: Request) {
  let body: EvaluateAudioRequest;
  try {
    body = (await req.json()) as EvaluateAudioRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const audioBase64 = String(body.audioBase64 ?? "").trim();
  const expectedText = String(body.expectedText ?? "").trim();
  const mimeType = String(body.mimeType ?? "audio/webm").split(";")[0];

  if (!audioBase64 || !expectedText) {
    return NextResponse.json(
      { error: "audioBase64 and expectedText are required" },
      { status: 400 },
    );
  }

  const payload: EvaluateAudioRequest = {
    audioBase64,
    mimeType,
    expectedText,
    act: body.act,
    word: body.word ?? null,
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(heuristic(payload));
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are Lyon, a strict but fair English pronunciation coach for Vietnamese college students (Speak Quest Real-world Assessment).
Listen to the student's audio clip. Compare with the expected text.

Expected text: ${expectedText}
Focus word (if any): ${body.word || "(sentence)"}
Act/chapter: ${body.act ?? "?"}

Return ONLY JSON with:
- actualHeard: what you actually heard (English)
- pronunciationErrors: array of specific errors in Vietnamese or bilingual, e.g. "Nuốt âm cuối /t/ ở từ 'report'", "Nhấn sai trọng âm 'environment'"
- intonationScore: 0-100
- fluencyWpm: estimated words per minute
- improvedSentence: improved natural version of what they should say
- feedbackVi: sharp practical coaching note in Vietnamese (1-2 sentences)
- criticalError: true if a major pronunciation issue requires HOLD IT / retry before continuing

Be concrete. Prefer 0-3 pronunciationErrors.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: mimeType || "audio/webm",
                data: audioBase64,
              },
            },
          ],
        },
      ],
      config: { responseMimeType: "application/json" },
    });

    const text = response.text?.trim() || "";
    let parsed: Partial<EvaluateAudioResponse> = {};
    try {
      parsed = JSON.parse(text) as Partial<EvaluateAudioResponse>;
    } catch {
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]) as Partial<EvaluateAudioResponse>;
        } catch {
          return NextResponse.json(heuristic(payload));
        }
      } else {
        return NextResponse.json(heuristic(payload));
      }
    }
    const errors = Array.isArray(parsed.pronunciationErrors)
      ? parsed.pronunciationErrors
          .map((e) => String(e).trim())
          .filter(Boolean)
          .slice(0, 5)
      : [];

    const result: EvaluateAudioResponse = {
      actualHeard:
        String(parsed.actualHeard ?? "").trim() || expectedText,
      pronunciationErrors: errors,
      intonationScore: clamp(parsed.intonationScore, 0, 100),
      fluencyWpm: clamp(parsed.fluencyWpm, 40, 220),
      improvedSentence:
        String(parsed.improvedSentence ?? "").trim() || expectedText,
      feedbackVi:
        String(parsed.feedbackVi ?? "").trim() ||
        "Hãy nhấn rõ trọng âm và không nuốt âm cuối.",
      criticalError: Boolean(
        parsed.criticalError ??
          (errors.length >= 2 || clamp(parsed.intonationScore, 0, 100) < 45),
      ),
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error("[evaluate-audio]", err);
    return NextResponse.json(heuristic(payload), { status: 200 });
  }
}
