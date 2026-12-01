/**
 * Rewrite EN sample sentences that incorrectly embed Vietnamese glosses.
 * longSentence = English only; longSentenceVi = Vietnamese explanation.
 */
import fs from "fs";

const path = "src/data/speak-quest-full-bank-v3.json";
const bank = JSON.parse(fs.readFileSync(path, "utf8"));

const VI =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

const TEMPLATES = {
  general: (word, gloss) => [
    `In everyday life, people often talk about ${word} because it is useful and easy to remember in short conversations with friends.`,
    `Trong đời sống hằng ngày, mọi người thường nói về “${word}” (${gloss}) vì nó hữu ích và dễ nhớ trong hội thoại ngắn với bạn bè.`,
  ],
  campus: (word, gloss) => [
    `At college, students practice saying ${word} clearly so they can join classroom discussions and group presentations with more confidence.`,
    `Ở trường, sinh viên luyện phát âm “${word}” (${gloss}) rõ ràng để tham gia thảo luận lớp và thuyết trình nhóm tự tin hơn.`,
  ],
  interview: (word, gloss) => [
    `During a job interview, candidates should pronounce ${word} carefully and use it in a complete sentence that shows real experience.`,
    `Trong buổi phỏng vấn, ứng viên nên phát âm “${word}” (${gloss}) cẩn thận và dùng nó trong một câu hoàn chỉnh thể hiện kinh nghiệm thật.`,
  ],
  office: (word, gloss) => [
    `In a busy office meeting, teammates mention ${word} when they update progress, share documents, and plan the next action items together.`,
    `Trong cuộc họp văn phòng bận rộn, đồng nghiệp nhắc đến “${word}” (${gloss}) khi cập nhật tiến độ, chia sẻ tài liệu và lên kế hoạch việc tiếp theo.`,
  ],
  hospitality: (word, gloss) => [
    `Hotel staff often use the word ${word} when they welcome guests, explain services politely, and make every visitor feel comfortable.`,
    `Nhân viên khách sạn thường dùng từ “${word}” (${gloss}) khi chào đón khách, giải thích dịch vụ lịch sự và khiến mọi vị khách cảm thấy thoải mái.`,
  ],
  tech: (word, gloss) => [
    `In a tech project standup, engineers say ${word} when they report bugs, deploy updates, and check whether the system is stable today.`,
    `Trong buổi họp standup công nghệ, kỹ sư nói “${word}” (${gloss}) khi báo lỗi, triển khai bản cập nhật và kiểm tra hệ thống hôm nay có ổn định không.`,
  ],
};

function pairFor(word, meaning, topic) {
  const gloss = (meaning && String(meaning).trim()) || word;
  const fn = TEMPLATES[topic] || TEMPLATES.general;
  return fn(word, gloss);
}

let fixedLong = 0;
let fixedViAlso = 0;
const remaining = [];

for (const q of bank.questions) {
  if (q.act !== 1 && q.act !== 2) continue;
  const word = (q.word || "").trim();
  if (!word || !q.longSentence) continue;

  const enDirty = VI.test(q.longSentence);
  const viDirty =
    typeof q.longSentenceVi === "string" &&
    (/I often (use|practice) the word/.test(q.longSentence) ||
      /talk about .+ clearly/.test(q.longSentence) ||
      /when I talk about /.test(q.longSentence));

  if (!enDirty && !viDirty) continue;

  const [en, vi] = pairFor(word, q.meaning, q.topic || "general");
  q.longSentence = en;
  q.longSentenceVi = vi;
  fixedLong += 1;
  if (viDirty || enDirty) fixedViAlso += 1;
}

// Final audit: any English practice fields still mixed?
const auditFields = [
  "longSentence",
  "blankSentence",
  "sampleAnswer",
  "situation",
  "clue",
];
for (const q of bank.questions) {
  for (const f of auditFields) {
    const v = q[f];
    if (typeof v === "string" && VI.test(v)) {
      remaining.push({ id: q.id, f, v });
    }
  }
}

fs.writeFileSync(path, JSON.stringify(bank, null, 2) + "\n");
console.log(
  JSON.stringify(
    {
      fixedLong,
      remainingCount: remaining.length,
      remainingSample: remaining.slice(0, 10),
      boarding: bank.questions.find((q) => q.word === "boarding")?.longSentence,
      boardingVi: bank.questions.find((q) => q.word === "boarding")
        ?.longSentenceVi,
    },
    null,
    2,
  ),
);
