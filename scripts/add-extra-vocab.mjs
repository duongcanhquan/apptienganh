import fs from "fs";

const path = "src/data/speak-quest-full-bank-v3.json";
const bank = JSON.parse(fs.readFileSync(path, "utf8"));
const existing = new Set(
  bank.questions.map((q) => (q.word || "").toLowerCase()).filter(Boolean),
);

const extra = [
  ["boarding", "/ˈbɔːdɪŋ/", "lên máy bay", ["board", "ing"], 0, "hospitality", "medium"],
  ["cashier", "/kæˈʃɪə/", "thu ngân", ["cash", "ier"], 1, "hospitality", "medium"],
  ["discount", "/ˈdɪskaʊnt/", "giảm giá", ["dis", "count"], 0, "hospitality", "medium"],
  ["elevator", "/ˈelɪveɪtə/", "thang máy", ["el", "e", "va", "tor"], 0, "hospitality", "medium"],
  ["entrance", "/ˈentrəns/", "lối vào", ["en", "trance"], 0, "general", "easy"],
  ["exit", "/ˈeksɪt/", "lối ra", ["ex", "it"], 0, "general", "easy"],
  ["fountain", "/ˈfaʊntən/", "đài phun nước", ["foun", "tain"], 0, "general", "medium"],
  ["garage", "/ˈɡærɑːʒ/", "nhà để xe", ["ga", "rage"], 0, "general", "medium"],
  ["highway", "/ˈhaɪweɪ/", "đường cao tốc", ["high", "way"], 0, "general", "easy"],
  ["junction", "/ˈdʒʌŋkʃən/", "ngã tư", ["junc", "tion"], 0, "general", "medium"],
  ["laundry", "/ˈlɔːndri/", "giặt ủi", ["laun", "dry"], 0, "hospitality", "medium"],
  ["mattress", "/ˈmætrəs/", "nệm", ["mat", "tress"], 0, "hospitality", "medium"],
  ["neighbor", "/ˈneɪbə/", "hàng xóm", ["neigh", "bor"], 0, "general", "easy"],
  ["oven", "/ˈʌvən/", "lò nướng", ["o", "ven"], 0, "general", "easy"],
  ["package", "/ˈpækɪdʒ/", "gói hàng", ["pack", "age"], 0, "office", "easy"],
  ["parcel", "/ˈpɑːsəl/", "bưu kiện", ["par", "cel"], 0, "office", "medium"],
  ["pharmacy", "/ˈfɑːməsi/", "hiệu thuốc", ["phar", "ma", "cy"], 0, "general", "medium"],
  ["platform", "/ˈplætfɔːm/", "sân ga", ["plat", "form"], 0, "general", "medium"],
  ["postcard", "/ˈpəʊstkɑːd/", "bưu thiếp", ["post", "card"], 0, "general", "easy"],
  ["railway", "/ˈreɪlweɪ/", "đường sắt", ["rail", "way"], 0, "general", "easy"],
  ["refrigerator", "/rɪˈfrɪdʒəreɪtə/", "tủ lạnh", ["re", "frig", "er", "a", "tor"], 1, "general", "hard"],
  ["supermarket", "/ˈsuːpəmɑːkɪt/", "siêu thị", ["su", "per", "mar", "ket"], 0, "general", "medium"],
  ["toothbrush", "/ˈtuːθbrʌʃ/", "bàn chải đánh răng", ["tooth", "brush"], 0, "general", "easy"],
  ["umbrella", "/ʌmˈbrelə/", "ô/dù", ["um", "brel", "la"], 1, "general", "easy"],
  ["vacation", "/vəˈkeɪʃən/", "kỳ nghỉ", ["va", "ca", "tion"], 1, "hospitality", "medium"],
  ["village", "/ˈvɪlɪdʒ/", "làng", ["vil", "lage"], 0, "general", "easy"],
  ["wallet", "/ˈwɒlɪt/", "ví tiền", ["wal", "let"], 0, "general", "easy"],
  ["wardrobe", "/ˈwɔːdrəʊb/", "tủ quần áo", ["ward", "robe"], 0, "general", "medium"],
  ["workshop", "/ˈwɜːkʃɒp/", "hội thảo", ["work", "shop"], 0, "campus", "medium"],
  ["brochure", "/ˈbrəʊʃə/", "tờ gấp", ["bro", "chure"], 0, "hospitality", "medium"],
  ["checklist", "/ˈtʃeklɪst/", "danh sách kiểm", ["check", "list"], 0, "office", "medium"],
  ["clipboard", "/ˈklɪpbɔːd/", "bảng kẹp giấy", ["clip", "board"], 0, "office", "medium"],
  ["earphones", "/ˈɪəfəʊnz/", "tai nghe", ["ear", "phones"], 0, "tech", "easy"],
  ["firewall", "/ˈfaɪəwɔːl/", "tường lửa", ["fire", "wall"], 0, "tech", "hard"],
  ["hardware", "/ˈhɑːdweə/", "phần cứng", ["hard", "ware"], 0, "tech", "medium"],
  ["keyword", "/ˈkiːwɜːd/", "từ khóa", ["key", "word"], 0, "tech", "easy"],
  ["malware", "/ˈmælweə/", "mã độc", ["mal", "ware"], 0, "tech", "hard"],
  ["newsletter", "/ˈnjuːzletə/", "bản tin", ["news", "let", "ter"], 0, "office", "medium"],
  ["playlist", "/ˈpleɪlɪst/", "danh sách phát", ["play", "list"], 0, "tech", "easy"],
  ["router", "/ˈruːtə/", "bộ định tuyến", ["rou", "ter"], 0, "tech", "medium"],
  ["screenshot", "/ˈskriːnʃɒt/", "ảnh chụp màn hình", ["screen", "shot"], 0, "tech", "medium"],
  ["toolbar", "/ˈtuːlbɑː/", "thanh công cụ", ["tool", "bar"], 0, "tech", "easy"],
  ["voicemail", "/ˈvɔɪsmeɪl/", "thư thoại", ["voice", "mail"], 0, "office", "medium"],
  ["webcam", "/ˈwebkæm/", "webcam", ["web", "cam"], 0, "tech", "easy"],
  ["workspace", "/ˈwɜːkspeɪs/", "không gian làm việc", ["work", "space"], 0, "office", "medium"],
  ["backpack", "/ˈbækpæk/", "ba lô", ["back", "pack"], 0, "campus", "easy"],
  ["classmate", "/ˈklɑːsmeɪt/", "bạn cùng lớp", ["class", "mate"], 0, "campus", "easy"],
  ["classroom", "/ˈklɑːsruːm/", "phòng học", ["class", "room"], 0, "campus", "easy"],
  ["handout", "/ˈhændaʊt/", "tài liệu phát", ["hand", "out"], 0, "campus", "medium"],
  ["midterm", "/ˈmɪdtɜːm/", "giữa kỳ", ["mid", "term"], 0, "campus", "medium"],
  ["textbook", "/ˈtekstbʊk/", "sách giáo khoa", ["text", "book"], 0, "campus", "easy"],
  ["timetable", "/ˈtaɪmteɪbəl/", "thời khóa biểu", ["time", "ta", "ble"], 0, "campus", "medium"],
  ["whiteboard", "/ˈwaɪtbɔːd/", "bảng trắng", ["white", "board"], 0, "campus", "easy"],
  ["coworker", "/ˈkəʊwɜːkə/", "đồng nghiệp", ["co", "work", "er"], 0, "office", "easy"],
  ["overtime", "/ˈəʊvətaɪm/", "làm thêm giờ", ["o", "ver", "time"], 0, "office", "medium"],
  ["paycheck", "/ˈpeɪtʃek/", "phiếu lương", ["pay", "check"], 0, "office", "medium"],
  ["timesheet", "/ˈtaɪmʃiːt/", "bảng chấm công", ["time", "sheet"], 0, "office", "medium"],
];

let a1 = 400;
let a2 = 400;
let added = 0;
for (const e of extra) {
  const [word, ipa, meaning, syl, si, topic, level] = e;
  if (existing.has(word.toLowerCase())) continue;
  existing.add(word.toLowerCase());
  const act = syl.length <= 1 || a1 <= a2 ? 1 : 2;
  const idx = act === 1 ? a1++ : a2++;
  // English sentence must stay English-only; Vietnamese meaning belongs only in VI fields.
  const topicTemplates = {
    hospitality: [
      `Hotel staff often use the word ${word} when they welcome guests, explain services politely, and make every visitor feel comfortable.`,
      `Nhân viên khách sạn thường dùng từ “${word}” (${meaning}) khi chào đón khách, giải thích dịch vụ lịch sự và khiến mọi vị khách cảm thấy thoải mái.`,
    ],
    campus: [
      `At college, students practice saying ${word} clearly so they can join classroom discussions and group presentations with more confidence.`,
      `Ở trường, sinh viên luyện phát âm “${word}” (${meaning}) rõ ràng để tham gia thảo luận lớp và thuyết trình nhóm tự tin hơn.`,
    ],
    office: [
      `In a busy office meeting, teammates mention ${word} when they update progress, share documents, and plan the next action items together.`,
      `Trong cuộc họp văn phòng bận rộn, đồng nghiệp nhắc đến “${word}” (${meaning}) khi cập nhật tiến độ, chia sẻ tài liệu và lên kế hoạch việc tiếp theo.`,
    ],
    tech: [
      `In a tech project standup, engineers say ${word} when they report bugs, deploy updates, and check whether the system is stable today.`,
      `Trong buổi họp standup công nghệ, kỹ sư nói “${word}” (${meaning}) khi báo lỗi, triển khai bản cập nhật và kiểm tra hệ thống hôm nay có ổn định không.`,
    ],
    general: [
      `In everyday life, people often talk about ${word} because it is useful and easy to remember in short conversations with friends.`,
      `Trong đời sống hằng ngày, mọi người thường nói về “${word}” (${meaning}) vì nó hữu ích và dễ nhớ trong hội thoại ngắn với bạn bè.`,
    ],
  };
  const [en, vi] = topicTemplates[topic] || topicTemplates.general;
  bank.questions.push({
    id: `R${act}-X${String(idx).padStart(3, "0")}`,
    act,
    round: act,
    topic,
    level,
    points: act === 1 ? 10 : 20,
    keywords: [word],
    word,
    ipa,
    meaning,
    syllableBreakdown: syl,
    stressIndex: si,
    longSentence: en,
    longSentenceVi: vi,
    pronunciationTip:
      syl.length <= 1
        ? `Focus on ${word} — Một âm tiết.`
        : `Focus on ${word} — Nhấn âm ${si + 1}.`,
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
  });
  added += 1;
}

bank.meta.totalQuestions = bank.questions.length;
for (const act of [1, 2, 3, 4]) {
  bank.meta.acts[String(act)].count = bank.questions.filter(
    (q) => q.act === act,
  ).length;
}
fs.writeFileSync(path, JSON.stringify(bank, null, 2) + "\n");
console.log({ added, total: bank.questions.length, words: existing.size });
