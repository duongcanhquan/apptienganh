import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export type EvaluateR4Request = {
  question: string;
  hints: string[];
  sampleAnswer: string;
  userTranscript: string;
};

export type EvaluateR4Response = {
  step1Score: number;
  weakWords: string[];
  correctedSentence: string;
  lyonFeedback: string;
};

function clampScore(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(25, Math.round(v)));
}

function asStringArray(value: unknown, max = 2): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => String(v ?? "").trim())
    .filter(Boolean)
    .slice(0, max);
}

/** Offline heuristic when GEMINI_API_KEY is missing or the model fails. */
function heuristicEvaluate(body: EvaluateR4Request): EvaluateR4Response {
  const words = body.userTranscript
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const hints = body.hints.map((h) => h.toLowerCase());
  const usedHint = hints.some((h) =>
    words.some((w) => w.includes(h) || h.includes(w)),
  );
  const longEnough = words.length >= 6;

  let step1Score = 0;
  if (longEnough) step1Score += 10;
  if (usedHint) step1Score += 10;
  if (longEnough && usedHint) step1Score += 5;

  const sampleTokens = body.sampleAnswer
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const weakWords = words
    .filter((w) => w.length > 3 && !sampleTokens.includes(w))
    .slice(0, 2);

  return {
    step1Score,
    weakWords:
      weakWords.length > 0
        ? weakWords
        : words.slice(-2).filter((w) => w.length > 2),
    correctedSentence: body.sampleAnswer || body.userTranscript,
    lyonFeedback: longEnough && usedHint
      ? "Nice try! Let’s polish a couple of words."
      : "Good effort — use a hint word and make a full sentence.",
  };
}

export async function POST(req: Request) {
  let body: EvaluateR4Request;
  try {
    body = (await req.json()) as EvaluateR4Request;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const question = String(body.question ?? "").trim();
  const userTranscript = String(body.userTranscript ?? "").trim();
  const sampleAnswer = String(body.sampleAnswer ?? "").trim();
  const hints = Array.isArray(body.hints)
    ? body.hints.map((h) => String(h).trim()).filter(Boolean)
    : [];

  if (!question || !userTranscript) {
    return NextResponse.json(
      { error: "question and userTranscript are required" },
      { status: 400 },
    );
  }

  const payload: EvaluateR4Request = {
    question,
    hints,
    sampleAnswer,
    userTranscript,
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(heuristicEvaluate(payload));
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are Lyon, a friendly English speaking coach for Vietnamese college students.
Score the student's spoken answer for Round 4 of Speak Quest.

Question: ${question}
Hint keywords (student should use at least one): ${hints.join(", ") || "(none)"}
Sample answer (for reference only): ${sampleAnswer}
Student transcript: ${userTranscript}

Rubric for step1Score (integer 0–25):
- Award points for: sentence length >= 6 words, using at least 1 hint keyword, staying on topic.
- Be fair to ESL learners; minor grammar mistakes are OK if meaning is clear.

Also return:
- weakWords: up to 2 words from the student's transcript that are weak (grammar/pronunciation/awkward). Prefer words that appear in the transcript.
- correctedSentence: one natural complete English sentence preserving the student's idea (fix grammar, keep meaning). Prefer using hint keywords when natural.
- lyonFeedback: one short friendly English coaching sentence.

Return ONLY JSON with keys: step1Score, weakWords, correctedSentence, lyonFeedback.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text?.trim() || "";
    let parsed: Partial<EvaluateR4Response> = {};
    try {
      parsed = JSON.parse(text) as Partial<EvaluateR4Response>;
    } catch {
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]) as Partial<EvaluateR4Response>;
        } catch {
          return NextResponse.json(heuristicEvaluate(payload));
        }
      } else {
        return NextResponse.json(heuristicEvaluate(payload));
      }
    }

    const result: EvaluateR4Response = {
      step1Score: clampScore(parsed.step1Score),
      weakWords: asStringArray(parsed.weakWords, 2),
      correctedSentence:
        String(parsed.correctedSentence ?? "").trim() ||
        sampleAnswer ||
        userTranscript,
      lyonFeedback:
        String(parsed.lyonFeedback ?? "").trim() ||
        "Let’s practice the corrected sentence together.",
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error("[evaluate-r4]", err);
    return NextResponse.json(heuristicEvaluate(payload), { status: 200 });
  }
}
