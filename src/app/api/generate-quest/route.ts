import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import type { ActNumber, BankQuestion, LevelId, TopicId } from "@/types/game";

type Body = {
  round: ActNumber;
  topic: TopicId;
  difficulty: LevelId;
  count?: number;
  existingIds?: string[];
};

function stubQuestions(body: Body): BankQuestion[] {
  const count = Math.min(4, Math.max(1, body.count ?? 1));
  const act = body.round;
  const points = act === 1 ? 10 : act === 2 ? 20 : act === 3 ? 30 : 40;
  return Array.from({ length: count }, (_, i) => {
    const id = `GEN-R${act}-${Date.now()}-${i}`;
    if (act <= 2) {
      return {
        id,
        act,
        round: act,
        topic: body.topic,
        level: body.difficulty,
        points,
        keywords: ["practice"],
        word: "practice",
        ipa: "/ˈpræktɪs/",
        meaning: "luyện tập",
        syllableBreakdown: ["prac", "tice"],
        stressIndex: 0,
        longSentence:
          "Students should practice speaking English every day to build confidence.",
        longSentenceVi: "Sinh viên nên luyện nói tiếng Anh mỗi ngày để tự tin hơn.",
        pronunciationTip: "Nhấn âm tiết đầu: PRAC-tice.",
        blankSentence: null,
        clue: null,
        answer: null,
        grammarNote: null,
        questionType: null,
        situation: null,
        situationVi: null,
        structureFormula: null,
        sampleAnswer: null,
        upgradeVocab: null,
        hintKeywords: null,
      };
    }
    if (act === 3) {
      return {
        id,
        act,
        round: act,
        topic: body.topic,
        level: body.difficulty,
        points,
        keywords: ["deadline"],
        word: "deadline",
        ipa: "/ˈdedlaɪn/",
        meaning: null,
        syllableBreakdown: null,
        stressIndex: null,
        longSentence: null,
        longSentenceVi: null,
        pronunciationTip: null,
        blankSentence: "Please submit the report before the ____ tomorrow morning.",
        clue: "the latest time you can finish something",
        answer: "deadline",
        grammarNote: "Noun — thời hạn nộp.",
        questionType: null,
        situation: null,
        situationVi: null,
        structureFormula: null,
        sampleAnswer:
          "Please submit the report before the deadline tomorrow morning.",
        upgradeVocab: null,
        hintKeywords: null,
      };
    }
    return {
      id,
      act,
      round: act,
      topic: body.topic,
      level: body.difficulty,
      points,
      keywords: ["teamwork", "solution", "deadline"],
      word: null,
      ipa: null,
      meaning: null,
      syllableBreakdown: null,
      stressIndex: null,
      longSentence: null,
      longSentenceVi: null,
      pronunciationTip: null,
      blankSentence: null,
      clue: null,
      answer: null,
      grammarNote: null,
      questionType: "startup_pitch",
      situation:
        "Your teammate missed a deadline. How do you respond professionally?",
      situationVi: "Đồng đội bỏ lỡ deadline. Bạn phản hồi thế nào?",
      structureFormula:
        "I understand the delay. Let's prioritize X and finish by Y.",
      sampleAnswer:
        "I understand the delay, so let's prioritize the core tasks and finish by Friday.",
      upgradeVocab: ["prioritize (ưu tiên)", "align (thống nhất)"],
      hintKeywords: ["teamwork", "solution", "deadline"],
    };
  });
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const payload: Body = {
    round: (Number(body.round) || 1) as ActNumber,
    topic: body.topic || "general",
    difficulty: body.difficulty || "medium",
    count: body.count ?? 1,
    existingIds: body.existingIds ?? [],
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ questions: stubQuestions(payload) });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Generate ${payload.count} Speak Quest V3 questions for act ${payload.round}, topic ${payload.topic}, level ${payload.difficulty}.
Return JSON { "questions": BankQuestion[] } matching fields: id, act, round, topic, level, points, keywords, word, ipa, meaning, syllableBreakdown, stressIndex, longSentence, blankSentence, clue, answer, grammarNote, questionType, situation, structureFormula, sampleAnswer, upgradeVocab, hintKeywords.
Avoid ids: ${(payload.existingIds ?? []).join(", ")}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });
    const parsed = JSON.parse(response.text?.trim() || "{}") as {
      questions?: BankQuestion[];
    };
    const questions = (parsed.questions ?? []).slice(0, payload.count ?? 1);
    if (!questions.length) {
      return NextResponse.json({ questions: stubQuestions(payload) });
    }
    return NextResponse.json({ questions });
  } catch (err) {
    console.error("[generate-quest]", err);
    return NextResponse.json({ questions: stubQuestions(payload) });
  }
}
