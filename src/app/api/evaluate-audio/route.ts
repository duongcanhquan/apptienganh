import { NextResponse } from "next/server";
import { generateGeminiText, safeParseGeminiJson } from "@/lib/gemini";

export type EvaluateAudioRequest = {
  audioBase64: string;
  mimeType?: string;
  expectedText: string;
  act?: number;
  word?: string | null;
  locale?: string;
};

export type EvaluateAudioResponse = {
  /** False when no model listened — callers must keep the speech transcript. */
  listened: boolean;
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

function heuristic(): EvaluateAudioResponse {
  return {
    listened: false,
    actualHeard: "",
    pronunciationErrors: [],
    intonationScore: 0,
    fluencyWpm: 0,
    improvedSentence: "",
    feedbackVi: "",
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
  // Chrome → audio/webm; iOS Safari → audio/mp4 (sometimes audio/aac)
  const rawMime = String(body.mimeType ?? "audio/webm").split(";")[0].trim();
  const mimeType =
    rawMime === "audio/aac" || rawMime === "audio/x-m4a"
      ? "audio/mp4"
      : rawMime || "audio/webm";

  if (!audioBase64 || !expectedText) {
    return NextResponse.json(
      { error: "audioBase64 and expectedText are required" },
      { status: 400 },
    );
  }

  const locale = String(body.locale ?? "en").toLowerCase();
  const langName =
    locale === "ja"
      ? "Japanese"
      : locale === "zh"
        ? "Chinese (Mandarin)"
        : locale === "ko"
          ? "Korean"
          : "English";

  const payload: EvaluateAudioRequest = {
    audioBase64,
    mimeType,
    expectedText,
    act: body.act,
    word: body.word ?? null,
    locale,
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(heuristic());
  }

  try {
    const prompt = `You are Lyon, a strict but fair ${langName} pronunciation coach for Vietnamese college students (Speak Quest Real-world Assessment).
Listen to the student's audio clip. Compare with the expected text in ${langName}.

Expected text: ${expectedText}
Focus word (if any): ${body.word || "(sentence)"}
Act/chapter: ${body.act ?? "?"}
Locale: ${locale}

Return ONLY JSON with:
- actualHeard: what you actually heard (in the practice language)
- pronunciationErrors: array of specific errors in Vietnamese (or bilingual), concrete about sounds/tones/stress
- intonationScore: 0-100
- fluencyWpm: estimated speaking rate (words/min for EN, or characters/min estimate for CJK)
- improvedSentence: improved natural version of what they should say (same language)
- feedbackVi: sharp practical coaching note in Vietnamese (1-2 sentences)
- criticalError: true if a major pronunciation issue requires HOLD IT / retry before continuing

Be concrete. Prefer 0-3 pronunciationErrors.`;

    const text = await generateGeminiText(
      apiKey,
      [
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
      { responseMimeType: "application/json" },
    );
    const parsed =
      safeParseGeminiJson<Partial<EvaluateAudioResponse>>(text) ?? null;
    if (!parsed) {
      return NextResponse.json(heuristic());
    }
    const errors = Array.isArray(parsed.pronunciationErrors)
      ? parsed.pronunciationErrors
          .map((e) => String(e).trim())
          .filter(Boolean)
          .slice(0, 5)
      : [];

    const result: EvaluateAudioResponse = {
      listened: true,
      actualHeard: String(parsed.actualHeard ?? "").trim(),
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
    return NextResponse.json(heuristic(), { status: 200 });
  }
}
