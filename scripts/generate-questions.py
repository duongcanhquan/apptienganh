# -*- coding: utf-8 -*-
import json
from pathlib import Path

r1 = [
    ("R1-01", "book", "/bʊk/", 1, "quyển sách"),
    ("R1-02", "teacher", "/ˈtiːtʃər/", 2, "giáo viên"),
    ("R1-03", "apple", "/ˈæpəl/", 2, "quả táo"),
    ("R1-04", "water", "/ˈwɔːtər/", 2, "nước"),
    ("R1-05", "school", "/skuːl/", 1, "trường học"),
    ("R1-06", "window", "/ˈwɪndəʊ/", 2, "cửa sổ"),
    ("R1-07", "chicken", "/ˈtʃɪkɪn/", 2, "con gà"),
    ("R1-08", "monkey", "/ˈmʌŋki/", 2, "con khỉ"),
    ("R1-09", "kitchen", "/ˈkɪtʃɪn/", 2, "nhà bếp"),
    ("R1-10", "pencil", "/ˈpensəl/", 2, "bút chì"),
    ("R1-11", "yellow", "/ˈjeləʊ/", 2, "màu vàng"),
    ("R1-12", "flower", "/ˈflaʊər/", 2, "bông hoa"),
    ("R1-13", "table", "/ˈteɪbəl/", 2, "cái bàn"),
    ("R1-14", "garden", "/ˈɡɑːdən/", 2, "khu vườn"),
    ("R1-15", "doctor", "/ˈdɒktər/", 2, "bác sĩ"),
    ("R1-16", "purple", "/ˈpɜːpəl/", 2, "màu tím"),
    ("R1-17", "pink", "/pɪŋk/", 1, "màu hồng"),
    ("R1-18", "chair", "/tʃeər/", 1, "cái ghế"),
    ("R1-19", "mother", "/ˈmʌðər/", 2, "mẹ"),
    ("R1-20", "coffee", "/ˈkɒfi/", 2, "cà phê"),
    ("R1-21", "happy", "/ˈhæpi/", 2, "vui vẻ"),
    ("R1-22", "city", "/ˈsɪti/", 2, "thành phố"),
    ("R1-23", "river", "/ˈrɪvər/", 2, "dòng sông"),
    ("R1-24", "bridge", "/brɪdʒ/", 1, "cây cầu"),
]


def stress_from_ipa(ipa: str, syllables: int) -> str:
    if syllables <= 1:
        return "Một âm tiết"
    core = ipa.strip("/")
    idx = core.find("ˈ")
    if idx < 0:
        return "Nhấn âm 1"
    before = core[:idx]
    vowel_chars = set("aeiouæɑɒɔʊəɜɪɚɝy")
    count = 0
    i = 0
    while i < len(before):
        ch = before[i]
        if ch in vowel_chars:
            count += 1
            i += 1
            while i < len(before) and (before[i] in vowel_chars or before[i] in "ːɪʊ"):
                i += 1
        else:
            i += 1
    return f"Nhấn âm {count + 1}"


r2 = [
    ("R2-01", "banana", "/bəˈnɑːnə/", 3, "Nhấn âm 2", "quả chuối"),
    ("R2-02", "family", "/ˈfæməli/", 3, "Nhấn âm 1", "gia đình"),
    ("R2-03", "library", "/ˈlaɪbrəri/", 3, "Nhấn âm 1", "thư viện"),
    ("R2-04", "bicycle", "/ˈbaɪsɪkəl/", 3, "Nhấn âm 1", "xe đạp"),
    ("R2-05", "vegetable", "/ˈvedʒtəbəl/", 3, "Nhấn âm 1", "rau củ"),
    ("R2-06", "comfortable", "/ˈkʌmftəbəl/", 3, "Nhấn âm 1", "thoải mái"),
    ("R2-07", "environment", "/ɪnˈvaɪrənmənt/", 4, "Nhấn âm 2", "môi trường"),
    ("R2-08", "pronunciation", "/prəˌnʌnsiˈeɪʃən/", 5, "Nhấn âm 4", "phát âm"),
    ("R2-09", "particularly", "/pəˈtɪkjələli/", 5, "Nhấn âm 2", "đặc biệt"),
    ("R2-10", "necessary", "/ˈnesəseri/", 4, "Nhấn âm 1", "cần thiết"),
    ("R2-11", "photography", "/fəˈtɒɡrəfi/", 4, "Nhấn âm 2", "nhiếp ảnh"),
    ("R2-12", "development", "/dɪˈveləpmənt/", 4, "Nhấn âm 2", "sự phát triển"),
    ("R2-13", "temperature", "/ˈtemprətʃər/", 3, "Nhấn âm 1", "nhiệt độ"),
    ("R2-14", "entrepreneur", "/ˌɒntrəprəˈnɜːr/", 4, "Nhấn âm 4", "doanh nhân"),
    ("R2-15", "literature", "/ˈlɪtrətʃər/", 3, "Nhấn âm 1", "văn học"),
    ("R2-16", "opportunity", "/ˌɒpəˈtjuːnəti/", 5, "Nhấn âm 3", "cơ hội"),
    ("R2-17", "responsibility", "/rɪˌspɒnsəˈbɪləti/", 6, "Nhấn âm 4", "trách nhiệm"),
    ("R2-18", "architecture", "/ˈɑːkɪtektʃər/", 4, 'Nhấn âm 1; "ch" đọc /k/', "kiến trúc"),
    ("R2-19", "February", "/ˈfebruəri/", 3, "Nhấn âm 1", "tháng Hai"),
    ("R2-20", "understand", "/ˌʌndəˈstænd/", 3, "Nhấn âm 3", "hiểu"),
    ("R2-21", "information", "/ˌɪnfəˈmeɪʃən/", 4, "Nhấn âm 3", "thông tin"),
    ("R2-22", "university", "/ˌjuːnɪˈvɜːsəti/", 5, "Nhấn âm 4", "đại học"),
    ("R2-23", "beautiful", "/ˈbjuːtɪfəl/", 3, "Nhấn âm 1", "đẹp"),
    ("R2-24", "tomorrow", "/təˈmɒrəʊ/", 3, "Nhấn âm 2", "ngày mai"),
]

r3 = [
    ("R3-01", "I use an ____ when it rains.", "It keeps you dry. You open it over your head.", "umbrella"),
    ("R3-02", "I drink a cup of ____ every morning.", "It is a hot drink made from leaves.", "tea"),
    ("R3-03", "My ____ checks my teeth.", "A doctor who takes care of your teeth.", "dentist"),
    ("R3-04", "Please close the ____. It is cold.", "You open it to enter a room.", "door"),
    ("R3-05", "She is a ____. She works in a hospital.", "This person takes care of sick people.", "nurse"),
    ("R3-06", "My father reads the ____ every morning.", "It is printed every day and has the news.", "newspaper"),
    ("R3-07", "The ____ is shining today.", "It gives us light and heat during the day.", "sun"),
    ("R3-08", "I take a shower in the ____.", "A room with a shower and a toilet.", "bathroom"),
    ("R3-09", "Sign your name with a ____.", "You write with ink using this.", "pen"),
    ("R3-10", "Many people in Hanoi ride a ____.", "A two-wheeled vehicle with an engine.", "motorbike"),
    ("R3-11", "I feel very ____ after running.", "You feel this when you have no energy.", "tired"),
    ("R3-12", "She wears a ____ in the sun.", "It goes on your head and protects you from the sun.", "hat"),
    ("R3-13", "Autumn is my favorite ____.", "Spring, summer, autumn and winter are four of these.", "season"),
    ("R3-14", "An apple is a kind of ____.", "Sweet food that grows on trees.", "fruit"),
    ("R3-15", "The ____ flies in the sky and carries passengers.", "A machine with wings that flies people between cities.", "airplane"),
    ("R3-16", "My ____ is my father’s sister.", "A woman in your family; your uncle’s wife or your parent’s sister.", "aunt"),
    ("R3-17", "I bought this novel at the ____.", "A shop that sells books.", "bookstore"),
    ("R3-18", "Please ____ your hand if you know the answer.", "Move your hand up.", "raise"),
    ("R3-19", "It is very ____ today. I need a coat.", "The opposite of hot.", "cold"),
    ("R3-20", "He is very ____. He always tells the truth.", "A person who does not lie.", "honest"),
    ("R3-21", "We took a ____ on our trip to Da Nang.", "A picture made with a camera.", "photo"),
    ("R3-22", "I am ____ about my trip tomorrow.", "Very happy and full of energy about something.", "excited"),
    ("R3-23", "I need a ____ to call my friend.", "A device to talk to people far away.", "phone"),
    ("R3-24", "The ____ is very busy at 5 p.m.", "Cars, buses and motorbikes drive on this.", "road"),
]

r4 = [
    ("R4-01", "What do you usually do at weekends?", "usually, with friends, watch", "I usually meet my friends and watch movies."),
    ("R4-02", "What is your favorite food and why?", "favorite, because, delicious", "My favorite food is pho because it is delicious."),
    ("R4-03", "How do you come to school?", "by bus, takes, minutes", "I come to school by bus, and it takes thirty minutes."),
    ("R4-04", "Who is your best friend?", "kind, funny", "My best friend is Lan. She is kind and funny."),
    ("R4-05", "What did you do yesterday?", "yesterday, went, studied", "Yesterday I went to class and studied English."),
    ("R4-06", "Where do you live?", "live in, near, quiet", "I live in Hanoi, near a quiet park."),
    ("R4-07", "What are you going to do tomorrow?", "going to, visit", "I’m going to visit my grandparents tomorrow."),
    ("R4-08", "What kind of music do you like?", "pop, relaxing", "I like pop music because it is relaxing."),
    ("R4-09", "Which season do you like best?", "autumn, weather, cool", "I like autumn because the weather is cool."),
    ("R4-10", "What subject do you like best?", "subject, useful", "I like English because it is useful."),
    ("R4-11", "How often do you use your phone?", "every day, hours", "I use my phone about three hours every day."),
    ("R4-12", "What do you do in your free time?", "free time, hobby", "In my free time, I listen to music and read books."),
    ("R4-13", "Describe your hometown.", "famous for, food", "My hometown is famous for its delicious food."),
    ("R4-14", "Why are you learning English?", "want to, job", "I want to learn English to get a good job."),
    ("R4-15", "What is your dream job?", "want to be, because", "I want to be an engineer because I like building things."),
    ("R4-16", "What do you usually have for breakfast?", "usually, bread, coffee", "I usually have bread and a cup of coffee."),
    ("R4-17", "What do you like about your school?", "teachers, friendly", "I like my school because the teachers are friendly."),
    ("R4-18", "Tell me about your family.", "members, parents, brother", "There are four people in my family: my parents, my brother and me."),
    ("R4-19", "What sport do you like?", "play, with friends, once a week", "I like football, and I play with my friends once a week."),
    ("R4-20", "What is the weather like today?", "sunny, cloudy, hot", "It is hot and sunny today."),
    ("R4-21", "Where would you like to travel?", "would like to, beach", "I would like to travel to Da Nang because it has beautiful beaches."),
    ("R4-22", "What do you do to relax?", "listen, walk", "I relax by listening to music and taking a walk."),
    ("R4-23", "What did you do last summer?", "last summer, trip", "Last summer, I took a trip with my family."),
    ("R4-24", "What makes a good friend?", "honest, kind, listen", "A good friend is honest, kind and always listens to me."),
]

questions = []

for id_, word, ipa, syl, meaning in r1:
    questions.append(
        {
            "id": id_,
            "round": 1,
            "level": "Easy",
            "template": "T1",
            "points": 10,
            "word": word,
            "ipa": ipa,
            "syllables": syl,
            "stress": stress_from_ipa(ipa, syl),
            "meaning": meaning,
            "blankSentence": None,
            "clue": None,
            "answer": None,
            "question": None,
            "hintKeywords": None,
            "sampleAnswer": None,
        }
    )

for id_, word, ipa, syl, stress, meaning in r2:
    questions.append(
        {
            "id": id_,
            "round": 2,
            "level": "Medium",
            "template": "T1",
            "points": 20,
            "word": word,
            "ipa": ipa,
            "syllables": syl,
            "stress": stress,
            "meaning": meaning,
            "blankSentence": None,
            "clue": None,
            "answer": None,
            "question": None,
            "hintKeywords": None,
            "sampleAnswer": None,
        }
    )

for id_, blank, clue, answer in r3:
    questions.append(
        {
            "id": id_,
            "round": 3,
            "level": "Hard",
            "template": "T2",
            "points": 30,
            "word": answer,
            "ipa": None,
            "syllables": None,
            "stress": None,
            "meaning": None,
            "blankSentence": blank,
            "clue": clue,
            "answer": answer,
            "question": None,
            "hintKeywords": None,
            "sampleAnswer": None,
        }
    )

for id_, q, hints, sample in r4:
    keywords = [h.strip() for h in hints.split(",")]
    questions.append(
        {
            "id": id_,
            "round": 4,
            "level": "Super Hard",
            "template": "T3",
            "points": 40,
            "word": None,
            "ipa": None,
            "syllables": None,
            "stress": None,
            "meaning": None,
            "blankSentence": None,
            "clue": None,
            "answer": None,
            "question": q,
            "hintKeywords": keywords,
            "sampleAnswer": sample,
        }
    )

out = {
    "meta": {
        "game": "Speak Quest",
        "totalQuestions": len(questions),
        "rounds": {
            "1": {
                "level": "Easy",
                "template": "T1",
                "bankSize": 24,
                "drawPerPlay": 4,
                "pointsPerQuestion": 10,
                "maxPoints": 40,
            },
            "2": {
                "level": "Medium",
                "template": "T1",
                "bankSize": 24,
                "drawPerPlay": 4,
                "pointsPerQuestion": 20,
                "maxPoints": 80,
            },
            "3": {
                "level": "Hard",
                "template": "T2",
                "bankSize": 24,
                "drawPerPlay": 4,
                "pointsPerQuestion": 30,
                "maxPoints": 120,
            },
            "4": {
                "level": "Super Hard",
                "template": "T3",
                "bankSize": 24,
                "drawPerPlay": 4,
                "pointsPerQuestion": 40,
                "maxPoints": 160,
            },
        },
    },
    "questions": questions,
}

path = Path(__file__).resolve().parents[1] / "src" / "data"
path.mkdir(parents=True, exist_ok=True)
(path / "questions.json").write_text(
    json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
print("Wrote", len(questions), "questions")
print({r: sum(1 for q in questions if q["round"] == r) for r in [1, 2, 3, 4]})
