import fs from "fs";

const bank = JSON.parse(
  fs.readFileSync("src/data/speak-quest-full-bank-v3.json", "utf8"),
);
const vi =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

const fields = [
  "longSentence",
  "blankSentence",
  "sampleAnswer",
  "situation",
  "clue",
  "structureFormula",
  "grammarNote",
  "questionType",
];

const hits = [];
for (const q of bank.questions) {
  for (const f of fields) {
    const v = q[f];
    if (typeof v === "string" && vi.test(v)) {
      hits.push({ id: q.id, f, word: q.word, meaning: q.meaning, v });
    }
  }
}

const byF = {};
const patterns = {};
for (const h of hits) {
  byF[h.f] = (byF[h.f] || 0) + 1;
  if (h.f !== "longSentence") continue;
  let p = "other";
  if (/I often practice the word/.test(h.v)) p = "practice";
  else if (/I often use the word/.test(h.v)) p = "use";
  else if (/talk about/.test(h.v)) p = "talk-about";
  patterns[p] = (patterns[p] || 0) + 1;
}

console.log(JSON.stringify({ count: hits.length, byF, patterns }, null, 2));
console.log("--- samples ---");
for (const h of hits.slice(0, 20)) {
  console.log(`${h.id} [${h.f}] ${h.v}`);
}
