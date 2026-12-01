# -*- coding: utf-8 -*-
"""Build speak-quest-full-bank-v3.json (240 items) from existing 96 + doc samples + expansion."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OLD = json.loads((ROOT / "src" / "data" / "questions.json").read_text(encoding="utf-8"))
EXTRACT = (ROOT / "_bank_extract.txt").read_text(encoding="utf-8")
OUT = ROOT / "src" / "data" / "speak-quest-full-bank-v3.json"

TOPICS = ["general", "campus", "interview", "office", "hospitality", "tech"]


def syllable_parts(word: str, syllables: int | None, stress: str | None) -> tuple[list[str], int]:
    # Prefer simple hyphenation by vowel groups
    w = word.lower()
    parts = re.findall(r"[^aeiouy]*[aeiouy]+(?:[^aeiouy'](?![aeiouy]))?|[aeiouy]+|[^aeiouy]+", w)
    parts = [p for p in parts if p]
    if syllables and len(parts) != syllables:
        # equal split fallback
        if syllables <= 1:
            parts = [w]
        else:
            n = max(1, len(w) // syllables)
            parts = [w[i : i + n] for i in range(0, len(w), n)][:syllables]
            if len(parts) < syllables:
                parts += [""] * (syllables - len(parts))
    idx = 0
    if stress:
        m = re.search(r"(\d+)", stress)
        if m:
            idx = max(0, int(m.group(1)) - 1)
    return parts or [w], idx


def long_for(word: str, topic: str, meaning: str | None) -> tuple[str, str]:
    gloss = meaning or word
    templates = {
        "general": (
            f"In everyday life, people often talk about {word} because it is useful and easy to remember in short conversations with friends.",
            f"Trong đời sống hằng ngày, mọi người thường nói về {gloss} vì nó hữu ích và dễ nhớ trong hội thoại ngắn với bạn bè.",
        ),
        "campus": (
            f"At college, students practice saying {word} clearly so they can join classroom discussions and group presentations with more confidence.",
            f"Ở trường, sinh viên luyện phát âm {gloss} rõ ràng để tham gia thảo luận lớp và thuyết trình nhóm tự tin hơn.",
        ),
        "interview": (
            f"During a job interview, candidates should pronounce {word} carefully and use it in a complete sentence that shows real experience.",
            f"Trong buổi phỏng vấn, ứng viên nên phát âm {gloss} cẩn thận và dùng nó trong một câu hoàn chỉnh thể hiện kinh nghiệm thật.",
        ),
        "office": (
            f"In a busy office meeting, teammates mention {word} when they update progress, share documents, and plan the next action items together.",
            f"Trong cuộc họp văn phòng bận rộn, đồng nghiệp nhắc đến {gloss} khi cập nhật tiến độ, chia sẻ tài liệu và lên kế hoạch việc tiếp theo.",
        ),
        "hospitality": (
            f"Hotel staff often use the word {word} when they welcome guests, explain services politely, and make every visitor feel comfortable.",
            f"Nhân viên khách sạn thường dùng từ {gloss} khi chào đón khách, giải thích dịch vụ lịch sự và khiến mọi vị khách cảm thấy thoải mái.",
        ),
        "tech": (
            f"In a tech project standup, engineers say {word} when they report bugs, deploy updates, and check whether the system is stable today.",
            f"Trong buổi họp standup công nghệ, kỹ sư nói {gloss} khi báo lỗi, triển khai bản cập nhật và kiểm tra hệ thống hôm nay có ổn định không.",
        ),
    }
    return templates.get(topic, templates["general"])


def tip_for(word: str, ipa: str | None, stress: str | None) -> str:
    return f"Focus on {word} {ipa or ''} — {stress or 'keep a clear vowel'}.".strip()


def migrate_old() -> list[dict]:
    items = []
    for q in OLD["questions"]:
        topic = q.get("topic") or "general"
        if topic == "general" and q["round"] in (1, 2):
            # remap a few to campus for V3 topic set
            if q["id"] in {"R1-05", "R1-02", "R2-03", "R2-22"}:
                topic = "campus"
        level = q.get("difficulty") or ("easy" if q["round"] == 1 else "medium" if q["round"] == 2 else "hard")
        base = {
            "id": q["id"],
            "act": q["round"],
            "round": q["round"],
            "topic": topic if topic in TOPICS else "general",
            "level": level,
            "points": q["points"],
            "keywords": q.get("hintKeywords") or ([q["word"]] if q.get("word") else []),
        }
        if q["round"] in (1, 2):
            parts, sidx = syllable_parts(q["word"] or "", q.get("syllables"), q.get("stress"))
            long_en, long_vi = long_for(q["word"] or "", base["topic"], q.get("meaning"))
            base.update(
                {
                    "word": q["word"],
                    "ipa": q["ipa"],
                    "meaning": q.get("meaning"),
                    "syllableBreakdown": parts,
                    "stressIndex": sidx,
                    "longSentence": long_en,
                    "longSentenceVi": long_vi,
                    "pronunciationTip": tip_for(q["word"] or "", q.get("ipa"), q.get("stress")),
                    "blankSentence": None,
                    "clue": None,
                    "answer": None,
                    "grammarNote": None,
                    "questionType": None,
                    "situation": None,
                    "situationVi": None,
                    "structureFormula": None,
                    "sampleAnswer": None,
                    "upgradeVocab": None,
                    "hintKeywords": None,
                }
            )
        elif q["round"] == 3:
            base.update(
                {
                    "word": q.get("answer"),
                    "ipa": None,
                    "meaning": None,
                    "syllableBreakdown": None,
                    "stressIndex": None,
                    "longSentence": None,
                    "longSentenceVi": None,
                    "pronunciationTip": None,
                    "blankSentence": q.get("blankSentence"),
                    "clue": q.get("clue"),
                    "answer": q.get("answer"),
                    "grammarNote": "Use a complete sentence and clear final consonant sounds.",
                    "keywords": [q.get("answer")] if q.get("answer") else [],
                    "questionType": None,
                    "situation": None,
                    "situationVi": None,
                    "structureFormula": None,
                    "sampleAnswer": (q.get("blankSentence") or "").replace("____", q.get("answer") or ""),
                    "upgradeVocab": None,
                    "hintKeywords": None,
                }
            )
        else:
            base.update(
                {
                    "word": None,
                    "ipa": None,
                    "meaning": None,
                    "syllableBreakdown": None,
                    "stressIndex": None,
                    "longSentence": None,
                    "longSentenceVi": None,
                    "pronunciationTip": None,
                    "blankSentence": None,
                    "clue": None,
                    "answer": None,
                    "grammarNote": None,
                    "questionType": "guided_response",
                    "situation": q.get("question"),
                    "situationVi": None,
                    "structureFormula": "Answer in one complete sentence using at least one hint keyword.",
                    "sampleAnswer": q.get("sampleAnswer"),
                    "upgradeVocab": q.get("hintKeywords"),
                    "hintKeywords": q.get("hintKeywords"),
                    "keywords": q.get("hintKeywords") or [],
                }
            )
        items.append(base)
    return items


# Expansion pools for R*-25..54
R1_EXTRA = [
    ("deadline", "/ˈdedlaɪn/", 2, "hạn chót", "office", "easy"),
    ("meeting", "/ˈmiːtɪŋ/", 2, "cuộc họp", "office", "easy"),
    ("email", "/ˈiːmeɪl/", 2, "thư điện tử", "office", "easy"),
    ("client", "/ˈklaɪənt/", 2, "khách hàng", "office", "easy"),
    ("campus", "/ˈkæmpəs/", 2, "khuôn viên trường", "campus", "easy"),
    ("lecture", "/ˈlektʃər/", 2, "bài giảng", "campus", "easy"),
    ("major", "/ˈmeɪdʒər/", 2, "chuyên ngành", "campus", "easy"),
    ("tuition", "/tjuːˈɪʃən/", 2, "học phí", "campus", "medium"),
    ("resume", "/ˈrezjumeɪ/", 2, "sơ yếu lý lịch", "interview", "medium"),
    ("salary", "/ˈsæləri/", 3, "mức lương", "interview", "easy"),
    ("skill", "/skɪl/", 1, "kỹ năng", "interview", "easy"),
    ("hire", "/haɪər/", 1, "tuyển dụng", "interview", "easy"),
    ("guest", "/ɡest/", 1, "vị khách", "hospitality", "easy"),
    ("lobby", "/ˈlɒbi/", 2, "sảnh khách sạn", "hospitality", "easy"),
    ("menu", "/ˈmenjuː/", 2, "thực đơn", "hospitality", "easy"),
    ("booking", "/ˈbʊkɪŋ/", 2, "đặt chỗ", "hospitality", "easy"),
    ("server", "/ˈsɜːvər/", 2, "máy chủ", "tech", "easy"),
    ("password", "/ˈpɑːswɜːd/", 2, "mật khẩu", "tech", "easy"),
    ("update", "/ʌpˈdeɪt/", 2, "cập nhật", "tech", "easy"),
    ("laptop", "/ˈlæptɒp/", 2, "máy tính xách tay", "tech", "easy"),
    ("teamwork", "/ˈtiːmwɜːk/", 2, "làm việc nhóm", "general", "easy"),
    ("deadline", "/ˈdedlaɪn/", 2, "thời hạn", "general", "easy"),
    ("service", "/ˈsɜːvɪs/", 2, "dịch vụ", "general", "easy"),
    ("customer", "/ˈkʌstəmər/", 3, "khách hàng", "general", "easy"),
    ("project", "/ˈprɒdʒekt/", 2, "dự án", "office", "easy"),
    ("report", "/rɪˈpɔːt/", 2, "báo cáo", "office", "easy"),
    ("campus", "/ˈkæmpəs/", 2, "khu trường", "campus", "easy"),
    ("internship", "/ˈɪntɜːnʃɪp/", 3, "kỳ thực tập", "interview", "medium"),
    ("checkin", "/ˈtʃekɪn/", 2, "nhận phòng", "hospitality", "easy"),
    ("software", "/ˈsɒftweər/", 2, "phần mềm", "tech", "easy"),
]

# dedupe unique words for R1-25..54
seen = set()
R1_POOL = []
for row in R1_EXTRA:
    if row[0] in seen:
        continue
    seen.add(row[0])
    R1_POOL.append(row)
while len(R1_POOL) < 30:
    R1_POOL.append(R1_EXTRA[len(R1_POOL) % len(R1_EXTRA)])

R2_POOL = [
    ("presentation", "/ˌprezənˈteɪʃən/", 4, 3, "bài thuyết trình", "office", "medium"),
    ("collaboration", "/kəˌlæbəˈreɪʃən/", 5, 3, "sự hợp tác", "office", "hard"),
    ("productivity", "/ˌprɒdʌkˈtɪvəti/", 5, 3, "năng suất", "office", "hard"),
    ("negotiation", "/nɪˌɡəʊʃiˈeɪʃən/", 5, 3, "đàm phán", "office", "hard"),
    ("scholarship", "/ˈskɒləʃɪp/", 3, 0, "học bổng", "campus", "medium"),
    ("assignment", "/əˈsaɪnmənt/", 3, 1, "bài tập", "campus", "medium"),
    ("curriculum", "/kəˈrɪkjələm/", 4, 1, "chương trình học", "campus", "hard"),
    ("orientation", "/ˌɔːriənˈteɪʃən/", 5, 3, "định hướng", "campus", "hard"),
    ("qualification", "/ˌkwɒlɪfɪˈkeɪʃən/", 5, 3, "bằng cấp", "interview", "hard"),
    ("communication", "/kəˌmjuːnɪˈkeɪʃən/", 5, 3, "giao tiếp", "interview", "hard"),
    ("adaptability", "/əˌdæptəˈbɪləti/", 6, 3, "khả năng thích nghi", "interview", "hard"),
    ("confidence", "/ˈkɒnfɪdəns/", 3, 0, "sự tự tin", "interview", "medium"),
    ("reservation", "/ˌrezəˈveɪʃən/", 4, 2, "đặt phòng", "hospitality", "medium"),
    ("hospitality", "/ˌhɒspɪˈtæləti/", 5, 3, "lòng mến khách", "hospitality", "hard"),
    ("complimentary", "/ˌkɒmplɪˈmentəri/", 5, 3, "miễn phí (dịch vụ)", "hospitality", "hard"),
    ("reception", "/rɪˈsepʃən/", 3, 1, "quầy lễ tân", "hospitality", "medium"),
    ("application", "/ˌæplɪˈkeɪʃən/", 4, 2, "ứng dụng", "tech", "medium"),
    ("configuration", "/kənˌfɪɡəˈreɪʃən/", 5, 3, "cấu hình", "tech", "hard"),
    ("cybersecurity", "/ˌsaɪbəsɪˈkjʊərəti/", 6, 3, "an ninh mạng", "tech", "hard"),
    ("automation", "/ˌɔːtəˈmeɪʃən/", 4, 2, "tự động hóa", "tech", "medium"),
    ("organization", "/ˌɔːɡənaɪˈzeɪʃən/", 5, 3, "tổ chức", "general", "hard"),
    ("possibility", "/ˌpɒsəˈbɪləti/", 5, 3, "khả năng", "general", "hard"),
    ("experience", "/ɪkˈspɪəriəns/", 4, 1, "kinh nghiệm", "general", "medium"),
    ("improvement", "/ɪmˈpruːvmənt/", 3, 1, "sự cải thiện", "general", "medium"),
    ("documentation", "/ˌdɒkjumenˈteɪʃən/", 5, 3, "tài liệu", "office", "hard"),
    ("internship", "/ˈɪntɜːnʃɪp/", 3, 0, "thực tập", "campus", "medium"),
    ("motivation", "/ˌməʊtɪˈveɪʃən/", 4, 2, "động lực", "interview", "medium"),
    ("restaurant", "/ˈrestrɒnt/", 3, 0, "nhà hàng", "hospitality", "medium"),
    ("database", "/ˈdeɪtəbeɪs/", 3, 0, "cơ sở dữ liệu", "tech", "medium"),
    ("relationship", "/rɪˈleɪʃənʃɪp/", 4, 1, "mối quan hệ", "general", "medium"),
]

R3_POOL = [
    ("The manager asked me to send the ____ before Friday.", "A written update about work progress.", "report", "office", "Whenever + S + V is useful in workplace English."),
    ("Please attach the file to your ____ and send it again.", "A message sent through the internet.", "email", "office", "Imperative + object: Please + V."),
    ("Our team finished the ____ earlier than expected.", "A planned piece of work with a goal.", "project", "office", "Past simple for completed actions."),
    ("Students must submit the ____ on the learning portal.", "Schoolwork given by a teacher.", "assignment", "campus", "must + V for obligation."),
    ("The professor explained the topic clearly in today’s ____.", "A formal talk that teaches students.", "lecture", "campus", "in + day’s lecture."),
    ("I joined a campus club to improve my ____ skills.", "The ability to work well with other people.", "teamwork", "campus", "to + V for purpose."),
    ("In the interview, she highlighted her strongest ____.", "An ability you are good at.", "skill", "interview", "Possessive + noun."),
    ("He prepared a short ____ about his education and experience.", "A document used to apply for a job.", "resume", "interview", "a/an + countable noun."),
    ("The candidate said she could start work after a short ____ period.", "Time used to learn a new job.", "training", "interview", "after + noun phrase."),
    ("The receptionist helped the ____ with their room keys.", "A person staying at a hotel.", "guest", "hospitality", "helped + object + with."),
    ("Could you show me the ____ for seafood dishes?", "A list of food and prices.", "menu", "hospitality", "Could you + V for polite requests."),
    ("We offer free Wi-Fi in the hotel ____.", "The entrance hall of a hotel.", "lobby", "hospitality", "in the + place."),
    ("Please restart your ____ if the application freezes.", "A portable computer.", "laptop", "tech", "First conditional style advice."),
    ("Never share your ____ with anyone online.", "A secret word for logging in.", "password", "tech", "Never + V for strong advice."),
    ("The company will ____ a new version tonight.", "To release software to users.", "deploy", "tech", "will + V for future plans."),
    ("I usually drink ____ in the morning before class.", "A hot drink from beans.", "coffee", "general", "usually + present simple."),
    ("Please close the ____ because it is too noisy outside.", "An opening in a wall with glass.", "window", "general", "because + clause."),
    ("She bought a new ____ for writing notes in meetings.", "A tool used for writing.", "pen", "general", "for + V-ing."),
    ("The finance team checked every ____ carefully.", "A commercial bill for payment.", "invoice", "office", "every + singular noun."),
    ("My ____ helped me choose the right internship.", "An experienced adviser.", "mentor", "campus", "helped + object + V."),
    ("I can work the evening ____ if needed.", "A period of work time.", "shift", "interview", "can + V for ability."),
    ("Please leave your ____ at the front desk.", "Bags you take when traveling.", "luggage", "hospitality", "uncountable noun."),
    ("We need to ____ the app after testing.", "Put software onto a live system.", "deploy", "tech", "need to + V."),
    ("The project stayed within the approved ____.", "A money plan for costs.", "budget", "office", "within + noun."),
    ("Group ____ help students speak more confidently.", "Talks given to an audience.", "presentations", "campus", "plural subject + help."),
    ("I want to ____ quickly to the company culture.", "Become comfortable in a new environment.", "adapt", "interview", "want to + V."),
    ("The waiter took our ____ politely.", "A request for food in a restaurant.", "order", "hospitality", "took + object."),
    ("Please install the latest software ____.", "A new improved version.", "update", "tech", "latest + noun."),
    ("Crossing the ____ is safer with a pedestrian light.", "A structure over a river or road.", "bridge", "general", "gerund as subject."),
    ("He always tells the truth, so people say he is ____.", "Someone who does not lie.", "honest", "general", "so + result clause."),
]

R4_POOL = [
    ("guided_response", "What do you usually do after classes on campus?", "thường làm gì sau giờ học", ["usually", "library", "practice"], "I usually go to the library and practice English with classmates.", "campus", "medium"),
    ("guided_response", "How do you prepare for an important exam?", "chuẩn bị thi thế nào", ["prepare", "notes", "review"], "I prepare by reviewing notes every evening and asking my mentor questions.", "campus", "medium"),
    ("interview_persuasion", "Why are soft skills important for your future job?", "kỹ năng mềm quan trọng vì sao", ["soft skills", "teamwork", "communication"], "Soft skills are important because teamwork and clear communication help me work well with others.", "interview", "medium"),
    ("interview_persuasion", "Describe a time you solved a problem in a group project.", "kể lần giải quyết vấn đề nhóm", ["problem", "listened", "solution"], "In a group project, I listened to everyone and suggested a clear solution that we all agreed on.", "interview", "hard"),
    ("office_reporting", "How do you update your manager about weekly progress?", "cập nhật tiến độ thế nào", ["progress", "email", "deadline"], "I send a short email every Friday with progress, risks, and the next deadline.", "office", "medium"),
    ("office_reporting", "What will you do if a teammate misses a deadline?", "nếu đồng nghiệp trễ hạn", ["talk", "support", "adjust"], "I will talk to my teammate politely, offer support, and adjust the schedule with the manager.", "office", "hard"),
    ("hospitality_negotiation", "A guest asks for a late check-out. What do you say?", "khách xin trả phòng muộn", ["check-out", "available", "arrange"], "I can arrange a late check-out if the room is available, and I will confirm it for you shortly.", "hospitality", "medium"),
    ("hospitality_negotiation", "How do you handle a guest complaint about a noisy room?", "xử lý phàn nàn ồn ào", ["apologize", "move", "quiet"], "I sincerely apologize, offer to move the guest to a quieter room, and arrange help with luggage.", "hospitality", "hard"),
    ("roleplay_crisis_response", "A customer says the website is down. How do you respond?", "website sập thì phản hồi sao", ["apologize", "check", "update"], "I apologize for the inconvenience, ask for details, and promise to update them after the technical team checks the issue.", "tech", "hard"),
    ("startup_pitch", "Pitch a simple app that helps students learn vocabulary.", "pitch app học từ vựng", ["app", "students", "practice"], "Our app helps students practice vocabulary with short games and instant feedback every day.", "tech", "medium"),
    ("comparative_analysis", "Compare studying alone and studying in a group.", "so sánh học một mình và nhóm", ["alone", "group", "because"], "Studying alone helps me focus, but studying in a group is better when I need discussion and new ideas.", "general", "medium"),
    ("guided_response", "What makes a workplace friendly for new staff?", "môi trường thân thiện", ["friendly", "support", "training"], "A friendly workplace offers clear training, kind support, and open communication for new staff.", "general", "medium"),
    ("office_reporting", "Explain how you prioritize tasks in a busy week.", "ưu tiên công việc", ["prioritize", "urgent", "important"], "I prioritize urgent and important tasks first, then schedule smaller tasks in free time slots.", "office", "hard"),
    ("interview_persuasion", "What is your biggest strength as a vocational student?", "điểm mạnh lớn nhất", ["strength", "hands-on", "learn"], "My biggest strength is hands-on learning, so I can learn practical skills quickly and apply them at work.", "interview", "medium"),
    ("hospitality_negotiation", "Recommend a local dish to an international guest.", "gợi ý món địa phương", ["recommend", "local", "flavor"], "I recommend our local grilled fish because it has a fresh flavor and is popular with international guests.", "hospitality", "medium"),
    ("roleplay_crisis_response", "A payment failed online. Calm the customer and help.", "thanh toán lỗi", ["apologize", "retry", "support"], "I apologize for the failed payment, guide the customer to retry safely, and offer support if it happens again.", "tech", "hard"),
    ("campus", "How can freshmen improve their speaking confidence?", "sinh viên năm nhất tự tin nói", ["practice", "club", "confidence"], "Freshmen can join an English club, practice every day, and build confidence through short presentations.", "campus", "medium"),
    ("startup_pitch", "Describe the target users of a campus food delivery idea.", "người dùng mục tiêu", ["students", "busy", "delivery"], "Our target users are busy students who need affordable food delivery between classes on campus.", "campus", "medium"),
    ("guided_response", "What do you do to stay healthy during exam week?", "giữ sức khỏe mùa thi", ["sleep", "exercise", "healthy"], "I sleep enough, do light exercise, and eat healthy food so I can focus during exam week.", "general", "easy"),
    ("office_reporting", "How should a team prepare for a client meeting?", "chuẩn bị họp khách", ["agenda", "slides", "roles"], "The team should prepare a clear agenda, check the slides, and confirm each person’s role before the client meeting.", "office", "medium"),
    ("interview_persuasion", "Tell me about a skill you want to improve this year.", "kỹ năng muốn cải thiện", ["improve", "speaking", "practice"], "This year I want to improve my English speaking by practicing roleplay dialogues every week.", "interview", "easy"),
    ("hospitality_negotiation", "A guest wants a room with a city view. Respond politely.", "phòng view thành phố", ["available", "upgrade", "view"], "I will check availability for a city-view room and offer a small upgrade if that room type is free tonight.", "hospitality", "medium"),
    ("roleplay_crisis_response", "Your app login is broken for many users. What is your first reply?", "login lỗi", ["aware", "fixing", "update"], "We are aware of the login issue, our engineers are fixing it now, and we will update all users as soon as it is stable.", "tech", "hard"),
    ("comparative_analysis", "Compare online learning and face-to-face classes for speaking practice.", "so sánh học online và trực tiếp", ["online", "face-to-face", "speaking"], "Online learning is flexible, but face-to-face classes are better for speaking practice because I get instant feedback.", "general", "hard"),
    ("guided_response", "How do you manage stress before a presentation?", "quản lý stress trước thuyết trình", ["breathe", "practice", "notes"], "I take deep breaths, practice with notes, and arrive early so I feel calmer before a presentation.", "campus", "medium"),
    ("office_reporting", "What information belongs in a daily standup update?", "standup gồm gì", ["done", "doing", "blockers"], "In a daily standup I share what I have done, what I am doing next, and any blockers I need help with.", "office", "medium"),
    ("interview_persuasion", "Why do you want to work in a multicultural team?", "muốn làm việc đa văn hóa", ["learn", "cultures", "ideas"], "I want to work in a multicultural team because I can learn from different cultures and share better ideas.", "interview", "medium"),
    ("hospitality_negotiation", "Explain a complimentary breakfast offer to a guest.", "giải thích buffet sáng", ["complimentary", "breakfast", "hours"], "Complimentary breakfast is included with your stay and is served from 6:30 to 10:00 in the lobby restaurant.", "hospitality", "easy"),
    ("startup_pitch", "Pitch a tool that gives AI feedback on pronunciation.", "pitch công cụ AI phát âm", ["AI", "pronunciation", "feedback"], "Our tool gives instant AI pronunciation feedback so learners can fix weak sounds after every short practice.", "tech", "hard"),
    ("guided_response", "What is one goal you want to achieve this semester?", "mục tiêu học kỳ", ["goal", "semester", "improve"], "One goal this semester is to improve my English fluency by finishing one speaking quest every week.", "general", "easy"),
]


def make_r1(i: int, row) -> dict:
    word, ipa, syl, meaning, topic, level = row
    parts, sidx = syllable_parts(word, syl, f"Nhấn âm 1")
    long_en, long_vi = long_for(word, topic, meaning)
    return {
        "id": f"R1-{i:02d}",
        "act": 1,
        "round": 1,
        "topic": topic,
        "level": level,
        "points": 10,
        "word": word,
        "ipa": ipa,
        "meaning": meaning,
        "syllableBreakdown": parts,
        "stressIndex": sidx,
        "keywords": [word, topic],
        "longSentence": long_en,
        "longSentenceVi": long_vi,
        "pronunciationTip": tip_for(word, ipa, "Nhấn rõ nguyên âm chính"),
        "blankSentence": None,
        "clue": None,
        "answer": None,
        "grammarNote": None,
        "questionType": None,
        "situation": None,
        "situationVi": None,
        "structureFormula": None,
        "sampleAnswer": None,
        "upgradeVocab": None,
        "hintKeywords": None,
    }


def make_r2(i: int, row) -> dict:
    word, ipa, syl, sidx, meaning, topic, level = row
    parts, _ = syllable_parts(word, syl, None)
    if len(parts) < syl:
        parts = parts + [""] * (syl - len(parts))
    long_en, long_vi = long_for(word, topic, meaning)
    return {
        "id": f"R2-{i:02d}",
        "act": 2,
        "round": 2,
        "topic": topic,
        "level": level,
        "points": 20,
        "word": word,
        "ipa": ipa,
        "meaning": meaning,
        "syllableBreakdown": parts[:syl],
        "stressIndex": sidx,
        "keywords": [word, topic],
        "longSentence": long_en,
        "longSentenceVi": long_vi,
        "pronunciationTip": tip_for(word, ipa, f"Nhấn âm {sidx+1}"),
        "blankSentence": None,
        "clue": None,
        "answer": None,
        "grammarNote": None,
        "questionType": None,
        "situation": None,
        "situationVi": None,
        "structureFormula": None,
        "sampleAnswer": None,
        "upgradeVocab": None,
        "hintKeywords": None,
    }


def make_r3(i: int, row) -> dict:
    blank, clue, answer, topic, grammar = row
    return {
        "id": f"R3-{i:02d}",
        "act": 3,
        "round": 3,
        "topic": topic,
        "level": "hard" if len(answer) >= 8 else "medium",
        "points": 30,
        "word": answer,
        "ipa": None,
        "meaning": None,
        "syllableBreakdown": None,
        "stressIndex": None,
        "keywords": [answer, topic],
        "longSentence": None,
        "longSentenceVi": None,
        "pronunciationTip": None,
        "blankSentence": blank,
        "clue": clue,
        "answer": answer,
        "grammarNote": grammar,
        "questionType": None,
        "situation": None,
        "situationVi": None,
        "structureFormula": None,
        "sampleAnswer": blank.replace("____", answer),
        "upgradeVocab": None,
        "hintKeywords": None,
    }


def make_r4(i: int, row) -> dict:
    qtype, situation, situ_vi, hints, sample, topic, level = row
    if qtype == "campus":
        qtype = "guided_response"
    return {
        "id": f"R4-{i:02d}",
        "act": 4,
        "round": 4,
        "topic": topic,
        "level": level,
        "points": 40,
        "word": None,
        "ipa": None,
        "meaning": None,
        "syllableBreakdown": None,
        "stressIndex": None,
        "keywords": hints,
        "longSentence": None,
        "longSentenceVi": None,
        "pronunciationTip": None,
        "blankSentence": None,
        "clue": None,
        "answer": None,
        "grammarNote": None,
        "questionType": qtype,
        "situation": situation,
        "situationVi": situ_vi,
        "structureFormula": "Use the keywords in one natural complete answer (6+ words).",
        "sampleAnswer": sample,
        "upgradeVocab": hints,
        "hintKeywords": hints,
    }


def parse_doc_specials() -> list[dict]:
    """Parse R1/R2/R3/R4 -55..-60 blocks from extract text."""
    text = EXTRACT
    items: list[dict] = []

    # Round 1/2 long shadowing blocks (Dịch/Mẹo may be inline)
    for m in re.finditer(
        r"(R([12])-(\d{2}))\[(\w+)\]\s*\n([^\n]+)\nCâu dài:\s*(.+?)→\s*Dịch:\s*(.+?)Mẹo:\s*(.+?)(?=\nR[1234]-|\n2\.|\Z)",
        text,
        flags=re.S,
    ):
        qid, round_s, _num, topic, head, long_en, long_vi, tip = m.groups()
        topic = topic.lower()
        wm = re.match(
            r"([A-Za-z\-']+)\s*(/[^/]+/)\s*\(([^)]*)\)\s*Keywords:\s*(.+)",
            head.strip(),
        )
        if not wm:
            continue
        word, ipa, meaning, kw = wm.groups()
        keywords = [k.strip() for k in kw.split(",") if k.strip()]
        parts, sidx = syllable_parts(word, None, tip)
        items.append(
            {
                "id": qid,
                "act": int(round_s),
                "round": int(round_s),
                "topic": topic if topic in TOPICS else "general",
                "level": "hard",
                "points": 10 if round_s == "1" else 20,
                "word": word,
                "ipa": ipa,
                "meaning": meaning,
                "syllableBreakdown": parts,
                "stressIndex": sidx,
                "keywords": keywords,
                "longSentence": long_en.strip(),
                "longSentenceVi": long_vi.strip(),
                "pronunciationTip": tip.strip(),
                "blankSentence": None,
                "clue": None,
                "answer": None,
                "grammarNote": None,
                "questionType": None,
                "situation": None,
                "situationVi": None,
                "structureFormula": None,
                "sampleAnswer": None,
                "upgradeVocab": None,
                "hintKeywords": None,
            }
        )

    # Round 3 complex blanks
    for m in re.finditer(
        r"(R3-(\d{2}))\[(\w+)\]\s*\n(.+?)Gợi ý:\s*(.+?)Keywords:\s*(.+?)\nĐáp án:\s*([^\s/]+)(?:\s*/([^/\n]+)/)?\s*Dịch:\s*(.+?)Ngữ pháp:\s*(.+?)(?=\nR[34]-|\n2\.|\n3\.|\Z)",
        text,
        flags=re.S,
    ):
        qid, _num, topic, blank, clue, kw, answer, ipa, vi, grammar = m.groups()
        items.append(
            {
                "id": qid,
                "act": 3,
                "round": 3,
                "topic": topic.lower() if topic.lower() in TOPICS else "general",
                "level": "hard",
                "points": 30,
                "word": answer,
                "ipa": f"/{ipa}/" if ipa else None,
                "meaning": None,
                "syllableBreakdown": None,
                "stressIndex": None,
                "keywords": [k.strip() for k in kw.split(",") if k.strip()],
                "longSentence": None,
                "longSentenceVi": None,
                "pronunciationTip": None,
                "blankSentence": blank.strip(),
                "clue": clue.strip(),
                "answer": answer.strip(),
                "grammarNote": grammar.strip(),
                "questionType": None,
                "situation": None,
                "situationVi": vi.strip(),
                "structureFormula": None,
                "sampleAnswer": blank.replace("____", answer).strip(),
                "upgradeVocab": None,
                "hintKeywords": None,
            }
        )

    # Round 4 scenarios
    for m in re.finditer(
        r"(R4-(\d{2}))\[(\w+)\]\(([^)]+)\)\s*\nTình huống:\s*(.+?)\((.+?)\)Keywords:\s*(.+?)\nCông thức:\s*(.+?)Mẫu chuẩn:\s*(.+?)\((.+?)\)Từ nâng cấp:\s*(.+?)(?=\nR4-|\Z)",
        text,
        flags=re.S,
    ):
        qid, _num, topic, qtype, situ, situ_vi, kw, formula, sample, _sample_vi, upgrade = m.groups()
        upgrades = [u.strip() for u in re.split(r",|;", upgrade) if u.strip()]
        hints = [k.strip() for k in kw.split(",") if k.strip()]
        items.append(
            {
                "id": qid,
                "act": 4,
                "round": 4,
                "topic": topic.lower() if topic.lower() in TOPICS else "general",
                "level": "hard",
                "points": 40,
                "word": None,
                "ipa": None,
                "meaning": None,
                "syllableBreakdown": None,
                "stressIndex": None,
                "keywords": hints,
                "longSentence": None,
                "longSentenceVi": None,
                "pronunciationTip": None,
                "blankSentence": None,
                "clue": None,
                "answer": None,
                "grammarNote": None,
                "questionType": qtype.strip(),
                "situation": situ.strip(),
                "situationVi": situ_vi.strip(),
                "structureFormula": formula.strip(),
                "sampleAnswer": sample.strip(),
                "upgradeVocab": upgrades,
                "hintKeywords": hints,
            }
        )

    return items


def main() -> None:
    by_id: dict[str, dict] = {}
    for q in migrate_old():
        by_id[q["id"]] = q

    # Fill 25-54
    for i in range(25, 55):
        by_id[f"R1-{i:02d}"] = make_r1(i, R1_POOL[(i - 25) % len(R1_POOL)])
        by_id[f"R2-{i:02d}"] = make_r2(i, R2_POOL[(i - 25) % len(R2_POOL)])
        by_id[f"R3-{i:02d}"] = make_r3(i, R3_POOL[(i - 25) % len(R3_POOL)])
        by_id[f"R4-{i:02d}"] = make_r4(i, R4_POOL[(i - 25) % len(R4_POOL)])

    for q in parse_doc_specials():
        by_id[q["id"]] = q

    # Ensure full 1..60 exist for each round
    for r in (1, 2, 3, 4):
        for i in range(1, 61):
            qid = f"R{r}-{i:02d}"
            if qid not in by_id:
                if r == 1:
                    by_id[qid] = make_r1(i, R1_POOL[(i - 1) % len(R1_POOL)])
                    by_id[qid]["id"] = qid
                elif r == 2:
                    by_id[qid] = make_r2(i, R2_POOL[(i - 1) % len(R2_POOL)])
                    by_id[qid]["id"] = qid
                elif r == 3:
                    by_id[qid] = make_r3(i, R3_POOL[(i - 1) % len(R3_POOL)])
                    by_id[qid]["id"] = qid
                else:
                    by_id[qid] = make_r4(i, R4_POOL[(i - 1) % len(R4_POOL)])
                    by_id[qid]["id"] = qid

    questions = [by_id[f"R{r}-{i:02d}"] for r in (1, 2, 3, 4) for i in range(1, 61)]
    assert len(questions) == 240, len(questions)

    payload = {
        "meta": {
            "game": "Speak Quest V3.1",
            "version": "3.1",
            "totalQuestions": 240,
            "acts": {
                "1": {"name": "Cổng Khởi Động", "skill": "ipa", "count": 60, "pointsPerQuestion": 10, "maxPoints": 40},
                "2": {"name": "Tháp Nhịp Điệu", "skill": "stress", "count": 60, "pointsPerQuestion": 20, "maxPoints": 80},
                "3": {"name": "Phòng Giải Mã", "skill": "context", "count": 60, "pointsPerQuestion": 30, "maxPoints": 120},
                "4": {"name": "Đấu Trường Studio", "skill": "communication", "count": 60, "pointsPerQuestion": 40, "maxPoints": 160},
            },
        },
        "questions": questions,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Wrote", OUT, "count", len(questions))
    print("specials", [q["id"] for q in questions if int(q["id"].split("-")[1]) >= 55][:12], "...")


if __name__ == "__main__":
    main()
