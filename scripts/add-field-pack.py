# -*- coding: utf-8 -*-
"""Append six vocational fields so Lyon Speak has 12 selectable topics.

Safe to run again: questions whose ids already exist are skipped.
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BANK = ROOT / "src" / "data" / "speak-quest-full-bank-v3.json"

# topic, code, then packs
# word rows: level, word, ipa, meaning, syllables, stress, en, vi


def w(act, code, n, topic, level, word, ipa, meaning, syllables, stress, en, vi):
    points = 10 if act == 1 else 20
    prefix = "R1" if act == 1 else "R2"
    tip_bit = syllables[stress] if syllables else word
    return {
        "id": f"{prefix}-{code}-{n:02d}",
        "act": act,
        "round": act,
        "topic": topic,
        "level": level,
        "points": points,
        "keywords": [word],
        "word": word,
        "ipa": ipa,
        "meaning": meaning,
        "syllableBreakdown": syllables,
        "stressIndex": stress,
        "longSentence": en,
        "longSentenceVi": vi,
        "pronunciationTip": f"Nhấn âm tiết {stress + 1} «{tip_bit}». Đọc {ipa}.",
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


def blank(code, n, topic, level, answer, clue, sentence, note):
    if "____" not in sentence:
        raise ValueError(f"missing blank: {code} {n}")
    filled = sentence.replace("____", answer)
    return {
        "id": f"R3-{code}-{n:02d}",
        "act": 3,
        "round": 3,
        "topic": topic,
        "level": level,
        "points": 30,
        "keywords": [answer],
        "word": answer,
        "ipa": None,
        "meaning": None,
        "syllableBreakdown": None,
        "stressIndex": None,
        "longSentence": None,
        "longSentenceVi": None,
        "pronunciationTip": None,
        "blankSentence": sentence,
        "clue": clue,
        "answer": answer,
        "grammarNote": note,
        "questionType": None,
        "situation": None,
        "situationVi": None,
        "structureFormula": None,
        "sampleAnswer": filled,
        "upgradeVocab": None,
        "hintKeywords": None,
    }


def talk(code, n, topic, level, situation, situation_vi, sample, hints):
    return {
        "id": f"R4-{code}-{n:02d}",
        "act": 4,
        "round": 4,
        "topic": topic,
        "level": level,
        "points": 40,
        "keywords": hints,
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
        "situation": situation,
        "situationVi": situation_vi,
        "structureFormula": "Trả lời bằng một câu hoàn chỉnh, có ít nhất một từ gợi ý.",
        "sampleAnswer": sample,
        "upgradeVocab": hints,
        "hintKeywords": hints,
    }


def pack_family():
    t, c = "family", "FAM"
    rows = []
    rows += [
        w(1, c, 1, t, "easy", "mother", "/ˈmʌðər/", "mẹ", ["moth", "er"], 0,
          "My mother cooks dinner for us every evening.",
          "Mẹ tôi nấu bữa tối cho cả nhà mỗi tối."),
        w(1, c, 2, t, "easy", "father", "/ˈfɑːðər/", "bố", ["fa", "ther"], 0,
          "My father takes me to school every morning.",
          "Bố tôi đưa tôi đến trường mỗi sáng."),
        w(1, c, 3, t, "medium", "sister", "/ˈsɪstər/", "chị hoặc em gái", ["sis", "ter"], 0,
          "My sister helps me practice English at home.",
          "Chị tôi giúp tôi luyện tiếng Anh ở nhà."),
        w(1, c, 4, t, "medium", "brother", "/ˈbrʌðər/", "anh hoặc em trai", ["broth", "er"], 0,
          "My brother and I clean our room on Sunday.",
          "Anh tôi và tôi dọn phòng vào Chủ nhật."),
        w(1, c, 5, t, "hard", "relative", "/ˈrelətɪv/", "họ hàng", ["rel", "a", "tive"], 0,
          "Every relative visits our house on New Year's Day.",
          "Họ hàng đến nhà chúng tôi vào ngày Tết."),
        w(1, c, 6, t, "hard", "household", "/ˈhaʊshoʊld/", "hộ gia đình", ["house", "hold"], 0,
          "Everyone in our household shares the housework.",
          "Mọi người trong nhà cùng chia việc nhà."),
        w(2, c, 1, t, "medium", "family", "/ˈfæməli/", "gia đình", ["fam", "i", "ly"], 0,
          "Our family eats together on Sunday evening.",
          "Gia đình tôi ăn cùng nhau vào tối Chủ nhật."),
        w(2, c, 2, t, "medium", "together", "/təˈɡeðər/", "cùng nhau", ["to", "geth", "er"], 1,
          "We stay together during the holiday.",
          "Chúng tôi ở bên nhau suốt kỳ nghỉ."),
        w(2, c, 3, t, "hard", "grandparent", "/ˈɡrændperənt/", "ông hoặc bà", ["grand", "par", "ent"], 0,
          "I call my grandparent every weekend.",
          "Tôi gọi cho ông bà mỗi cuối tuần."),
        w(2, c, 4, t, "hard", "responsibility", "/rɪˌspɑːnsəˈbɪləti/", "trách nhiệm",
          ["re", "spon", "si", "bil", "i", "ty"], 3,
          "Looking after a younger child is a big responsibility.",
          "Chăm em nhỏ là một trách nhiệm lớn."),
    ]
    rows += [
        blank(c, 1, t, "easy", "family", "Những người thân bạn sống cùng.",
              "I live with my ____ in a small apartment.",
              "Dùng a/an hoặc tính từ sở hữu trước danh từ chỉ người."),
        blank(c, 2, t, "medium", "mother", "Người nấu ăn và chăm bạn ở nhà.",
              "My ____ reads a story before bedtime.",
              "Danh từ chỉ người đứng sau tính từ sở hữu my."),
        blank(c, 3, t, "medium", "grandparents", "Ông bà ở quê.",
              "We visit our ____ in the countryside.",
              "Danh từ số nhiều không thêm a."),
        blank(c, 4, t, "hard", "brother", "Anh hoặc em trai.",
              "Please help your ____ with the dishes.",
              "your + danh từ chỉ người trong nhà."),
    ]
    rows += [
        talk(c, 1, t, "easy", "Who do you live with at home?",
             "Bạn sống cùng những ai ở nhà?",
             "I live with my parents and my younger sister.",
             ["parents", "sister", "live"]),
        talk(c, 2, t, "medium", "What housework do you do each week?",
             "Mỗi tuần bạn làm việc nhà gì?",
             "I wash the dishes and tidy my room every evening.",
             ["wash", "tidy", "evening"]),
        talk(c, 3, t, "hard", "How does your family spend Sunday?",
             "Gia đình bạn dành ngày Chủ nhật thế nào?",
             "We usually cook lunch and visit our grandparents.",
             ["usually", "cook", "grandparents"]),
        talk(c, 4, t, "hard", "Describe one family rule in your home.",
             "Kể một quy tắc trong nhà bạn.",
             "We always eat dinner together and nobody uses a phone.",
             ["always", "dinner", "together"]),
    ]
    return rows


def pack_tourism():
    t, c = "tourism", "TOU"
    rows = []
    rows += [
        w(1, c, 1, t, "easy", "ticket", "/ˈtɪkɪt/", "vé", ["tick", "et"], 0,
          "Please show your ticket before you enter.",
          "Xin đưa vé trước khi vào."),
        w(1, c, 2, t, "easy", "hotel", "/hoʊˈtel/", "khách sạn", ["ho", "tel"], 1,
          "Our hotel is two minutes from the beach.",
          "Khách sạn của chúng tôi cách bãi biển hai phút."),
        w(1, c, 3, t, "medium", "tourist", "/ˈtʊrɪst/", "du khách", ["tour", "ist"], 0,
          "The tourist asked for a map of the old town.",
          "Du khách xin một bản đồ phố cổ."),
        w(1, c, 4, t, "medium", "passport", "/ˈpæspɔːrt/", "hộ chiếu", ["pass", "port"], 0,
          "Keep your passport in a safe pocket.",
          "Giữ hộ chiếu trong túi an toàn."),
        w(1, c, 5, t, "hard", "itinerary", "/aɪˈtɪnəreri/", "lịch trình", ["i", "tin", "er", "ar", "y"], 1,
          "The guide explained the itinerary for tomorrow.",
          "Hướng dẫn viên giải thích lịch trình ngày mai."),
        w(1, c, 6, t, "hard", "souvenir", "/ˌsuːvəˈnɪr/", "quà lưu niệm", ["sou", "ve", "nir"], 2,
          "She bought a small souvenir for her mother.",
          "Cô ấy mua một món quà lưu niệm nhỏ cho mẹ."),
        w(2, c, 1, t, "medium", "reservation", "/ˌrezərˈveɪʃən/", "đặt chỗ",
          ["res", "er", "va", "tion"], 2,
          "I have a reservation for two nights.",
          "Tôi đã đặt phòng cho hai đêm."),
        w(2, c, 2, t, "medium", "destination", "/ˌdestɪˈneɪʃən/", "điểm đến",
          ["des", "ti", "na", "tion"], 2,
          "Hoi An is a popular destination for students.",
          "Hội An là điểm đến được sinh viên yêu thích."),
        w(2, c, 3, t, "hard", "excursion", "/ɪkˈskɜːrʒən/", "chuyến tham quan",
          ["ex", "cur", "sion"], 1,
          "The afternoon excursion leaves at two o'clock.",
          "Chuyến tham quan buổi chiều khởi hành lúc hai giờ."),
        w(2, c, 4, t, "hard", "guidebook", "/ˈɡaɪdbʊk/", "sách hướng dẫn",
          ["guide", "book"], 0,
          "This guidebook lists the temples and the markets.",
          "Sách hướng dẫn này liệt kê đền và chợ."),
    ]
    rows += [
        blank(c, 1, t, "easy", "passport", "Giấy tờ bạn đưa ở cửa khẩu.",
              "Please show your ____ at the gate.",
              "your + danh từ chỉ giấy tờ."),
        blank(c, 2, t, "medium", "hotel", "Nơi du khách ngủ qua đêm.",
              "We booked a ____ near the beach.",
              "a + danh từ đếm được số ít."),
        blank(c, 3, t, "medium", "tour", "Chuyến đi có hướng dẫn viên.",
              "The city ____ starts at nine in the morning.",
              "Danh từ đứng giữa tính từ và động từ."),
        blank(c, 4, t, "hard", "itinerary", "Lịch các điểm sẽ ghé.",
              "The guide sent the ____ by email.",
              "the + danh từ đã được nhắc."),
    ]
    rows += [
        talk(c, 1, t, "easy", "A guest asks where the hotel is. What do you say?",
             "Khách hỏi khách sạn ở đâu. Bạn nói gì?",
             "The hotel is on the next street, next to the park.",
             ["hotel", "street", "next"]),
        talk(c, 2, t, "medium", "Recommend one place in your city to a visitor.",
             "Giới thiệu một nơi trong thành phố cho du khách.",
             "I recommend the old town because the food is delicious.",
             ["recommend", "because", "delicious"]),
        talk(c, 3, t, "hard", "A guest lost their ticket. How do you help?",
             "Khách mất vé. Bạn giúp thế nào?",
             "Please stay calm. I will check your name and print a new ticket.",
             ["calm", "check", "ticket"]),
        talk(c, 4, t, "hard", "Describe tomorrow's tour in one or two sentences.",
             "Mô tả tour ngày mai.",
             "We leave the hotel at eight and visit the museum before lunch.",
             ["leave", "visit", "museum"]),
    ]
    return rows


def pack_engineering():
    t, c = "engineering", "ENG"
    rows = []
    rows += [
        w(1, c, 1, t, "easy", "engine", "/ˈendʒɪn/", "động cơ", ["en", "gine"], 0,
          "Check the engine before you start the machine.",
          "Kiểm tra động cơ trước khi khởi động máy."),
        w(1, c, 2, t, "easy", "safety", "/ˈseɪfti/", "an toàn", ["safe", "ty"], 0,
          "Safety comes first in every workshop.",
          "An toàn là trên hết trong mọi xưởng."),
        w(1, c, 3, t, "medium", "machine", "/məˈʃiːn/", "máy móc", ["ma", "chine"], 1,
          "Turn off the machine before you repair it.",
          "Tắt máy trước khi sửa."),
        w(1, c, 4, t, "medium", "circuit", "/ˈsɜːrkɪt/", "mạch điện", ["cir", "cuit"], 0,
          "This circuit controls the workshop lights.",
          "Mạch điện này điều khiển đèn xưởng."),
        w(1, c, 5, t, "hard", "blueprint", "/ˈbluːprɪnt/", "bản vẽ kỹ thuật", ["blue", "print"], 0,
          "Read the blueprint before you cut the metal.",
          "Đọc bản vẽ trước khi cắt kim loại."),
        w(1, c, 6, t, "hard", "maintenance", "/ˈmeɪntənəns/", "bảo dưỡng", ["main", "te", "nance"], 0,
          "Regular maintenance keeps the motor reliable.",
          "Bảo dưỡng đều giúp động cơ chạy bền."),
        w(2, c, 1, t, "medium", "technician", "/tekˈnɪʃən/", "kỹ thuật viên",
          ["tech", "ni", "cian"], 1,
          "The technician replaced the broken cable.",
          "Kỹ thuật viên đã thay dây cáp hỏng."),
        w(2, c, 2, t, "medium", "equipment", "/ɪˈkwɪpmənt/", "thiết bị",
          ["e", "quip", "ment"], 1,
          "Put the equipment back on the shelf.",
          "Cất thiết bị lại lên kệ."),
        w(2, c, 3, t, "hard", "mechanical", "/məˈkænɪkəl/", "thuộc cơ khí",
          ["me", "chan", "i", "cal"], 1,
          "He studies mechanical drawing every afternoon.",
          "Anh ấy học vẽ cơ khí mỗi buổi chiều."),
        w(2, c, 4, t, "hard", "calibration", "/ˌkælɪˈbreɪʃən/", "hiệu chuẩn",
          ["cal", "i", "bra", "tion"], 2,
          "Calibration of the gauge takes ten minutes.",
          "Hiệu chuẩn đồng hồ đo mất mười phút."),
    ]
    rows += [
        blank(c, 1, t, "easy", "safety", "Điều phải nhớ trước khi vận hành máy.",
              "Wear gloves for ____ in the workshop.",
              "for + danh từ không đếm được."),
        blank(c, 2, t, "medium", "machine", "Thiết bị cần tắt trước khi sửa.",
              "Turn off the ____ before you open it.",
              "the + danh từ đếm được."),
        blank(c, 3, t, "medium", "engine", "Bộ phận làm máy chạy.",
              "The ____ needs oil every month.",
              "the + danh từ số ít."),
        blank(c, 4, t, "hard", "maintenance", "Việc kiểm tra định kỳ.",
              "Skip no ____ on this motor.",
              "no + danh từ không đếm được."),
    ]
    rows += [
        talk(c, 1, t, "easy", "What do you wear for safety in a workshop?",
             "Trong xưởng bạn mặc gì để an toàn?",
             "I wear gloves, boots, and safety glasses.",
             ["gloves", "boots", "safety"]),
        talk(c, 2, t, "medium", "A machine will not start. What do you check first?",
             "Máy không khởi động. Bạn kiểm tra gì trước?",
             "I check the power switch and the safety cover first.",
             ["check", "power", "safety"]),
        talk(c, 3, t, "hard", "Explain one step of machine maintenance.",
             "Giải thích một bước bảo dưỡng máy.",
             "First I turn the machine off, then I clean the filter.",
             ["first", "turn off", "filter"]),
        talk(c, 4, t, "hard", "Tell a new student one workshop rule.",
             "Nói với sinh viên mới một nội quy xưởng.",
             "Never touch a moving part, and always wear safety glasses.",
             ["never", "always", "safety"]),
    ]
    return rows


def pack_health():
    t, c = "health", "HEA"
    rows = []
    rows += [
        w(1, c, 1, t, "easy", "nurse", "/nɜːrs/", "điều dưỡng", ["nurse"], 0,
          "The nurse checks your temperature first.",
          "Điều dưỡng kiểm tra nhiệt độ của bạn trước."),
        w(1, c, 2, t, "easy", "patient", "/ˈpeɪʃənt/", "bệnh nhân", ["pa", "tient"], 0,
          "The patient is waiting in room three.",
          "Bệnh nhân đang đợi ở phòng số ba."),
        w(1, c, 3, t, "medium", "clinic", "/ˈklɪnɪk/", "phòng khám", ["clin", "ic"], 0,
          "The clinic opens at seven in the morning.",
          "Phòng khám mở cửa lúc bảy giờ sáng."),
        w(1, c, 4, t, "medium", "medicine", "/ˈmedɪsɪn/", "thuốc", ["med", "i", "cine"], 0,
          "Take this medicine after you eat.",
          "Uống thuốc này sau khi ăn."),
        w(1, c, 5, t, "hard", "symptom", "/ˈsɪmptəm/", "triệu chứng", ["symp", "tom"], 0,
          "A fever is a common symptom of the flu.",
          "Sốt là triệu chứng thường gặp của cúm."),
        w(1, c, 6, t, "hard", "appointment", "/əˈpɔɪntmənt/", "lịch hẹn",
          ["ap", "point", "ment"], 1,
          "I have an appointment with the doctor at two.",
          "Tôi có lịch hẹn với bác sĩ lúc hai giờ."),
        w(2, c, 1, t, "medium", "hospital", "/ˈhɑːspɪtəl/", "bệnh viện",
          ["hos", "pi", "tal"], 0,
          "The hospital is next to the bus station.",
          "Bệnh viện ở cạnh bến xe."),
        w(2, c, 2, t, "medium", "temperature", "/ˈtemprətʃər/", "nhiệt độ",
          ["tem", "per", "a", "ture"], 0,
          "Her temperature is thirty eight degrees.",
          "Nhiệt độ của cô ấy là ba mươi tám độ."),
        w(2, c, 3, t, "hard", "emergency", "/ɪˈmɜːrdʒənsi/", "cấp cứu",
          ["e", "mer", "gen", "cy"], 1,
          "Call emergency if the patient cannot breathe.",
          "Gọi cấp cứu nếu bệnh nhân không thở được."),
        w(2, c, 4, t, "hard", "prescription", "/prɪˈskrɪpʃən/", "đơn thuốc",
          ["pre", "scrip", "tion"], 1,
          "The doctor wrote a prescription for the cough.",
          "Bác sĩ kê đơn thuốc ho."),
    ]
    rows += [
        blank(c, 1, t, "easy", "nurse", "Người đo huyết áp và hỏi triệu chứng.",
              "The ____ takes your blood pressure.",
              "the + danh từ chỉ nghề."),
        blank(c, 2, t, "medium", "medicine", "Thứ bạn uống sau bữa ăn.",
              "Take this ____ after meals.",
              "this + danh từ không đếm được hoặc số ít."),
        blank(c, 3, t, "medium", "appointment", "Giờ bạn đã đặt với bác sĩ.",
              "I have an ____ at the clinic at two.",
              "an + danh từ bắt đầu bằng nguyên âm."),
        blank(c, 4, t, "hard", "symptoms", "Những dấu hiệu bạn đang bị bệnh.",
              "Please describe your ____ to the doctor.",
              "Danh từ số nhiều sau your."),
    ]
    rows += [
        talk(c, 1, t, "easy", "You have a headache. What do you tell the nurse?",
             "Bạn bị đau đầu. Bạn nói gì với điều dưỡng?",
             "I have a headache and I feel tired today.",
             ["headache", "tired", "today"]),
        talk(c, 2, t, "medium", "How do you make an appointment at a clinic?",
             "Bạn đặt lịch phòng khám thế nào?",
             "I call the clinic and ask for an appointment in the afternoon.",
             ["call", "clinic", "appointment"]),
        talk(c, 3, t, "hard", "Explain how to take medicine safely.",
             "Giải thích cách uống thuốc an toàn.",
             "Read the label, take the right dose, and drink water after meals.",
             ["label", "dose", "after"]),
        talk(c, 4, t, "hard", "A patient looks very unwell. What do you do first?",
             "Bệnh nhân trông rất mệt. Bạn làm gì trước?",
             "I help the patient sit down and call the nurse immediately.",
             ["sit", "call", "immediately"]),
    ]
    return rows


def pack_business():
    t, c = "business", "BUS"
    rows = []
    rows += [
        w(1, c, 1, t, "easy", "price", "/praɪs/", "giá", ["price"], 0,
          "The price of this shirt is two hundred thousand dong.",
          "Giá áo này là hai trăm nghìn đồng."),
        w(1, c, 2, t, "easy", "customer", "/ˈkʌstəmər/", "khách hàng", ["cus", "tom", "er"], 0,
          "The customer asked for a receipt.",
          "Khách hàng xin hóa đơn."),
        w(1, c, 3, t, "medium", "invoice", "/ˈɪnvɔɪs/", "hóa đơn", ["in", "voice"], 0,
          "Please send the invoice by email today.",
          "Xin gửi hóa đơn qua email hôm nay."),
        w(1, c, 4, t, "medium", "profit", "/ˈprɑːfɪt/", "lợi nhuận", ["prof", "it"], 0,
          "The shop made a small profit last month.",
          "Cửa hàng có lãi nhỏ tháng trước."),
        w(1, c, 5, t, "hard", "contract", "/ˈkɑːntrækt/", "hợp đồng", ["con", "tract"], 0,
          "Read the contract before you sign it.",
          "Đọc hợp đồng trước khi ký."),
        w(1, c, 6, t, "hard", "budget", "/ˈbʌdʒɪt/", "ngân sách", ["bud", "get"], 0,
          "We need a clear budget for the new project.",
          "Chúng tôi cần ngân sách rõ cho dự án mới."),
        w(2, c, 1, t, "medium", "marketing", "/ˈmɑːrkɪtɪŋ/", "tiếp thị",
          ["mar", "ket", "ing"], 0,
          "Marketing helps new customers find the shop.",
          "Tiếp thị giúp khách mới tìm thấy cửa hàng."),
        w(2, c, 2, t, "medium", "investment", "/ɪnˈvestmənt/", "khoản đầu tư",
          ["in", "vest", "ment"], 1,
          "This investment needs a three year plan.",
          "Khoản đầu tư này cần kế hoạch ba năm."),
        w(2, c, 3, t, "hard", "negotiation", "/nɪˌɡoʊʃiˈeɪʃən/", "cuộc đàm phán",
          ["ne", "go", "ti", "a", "tion"], 3,
          "The negotiation ended with a fair price.",
          "Cuộc đàm phán kết thúc với một mức giá công bằng."),
        w(2, c, 4, t, "hard", "entrepreneur", "/ˌɑːntrəprəˈnɜːr/", "nhà khởi nghiệp",
          ["en", "tre", "pre", "neur"], 3,
          "The young entrepreneur opened a small cafe.",
          "Nhà khởi nghiệp trẻ đã mở một quán cà phê nhỏ."),
    ]
    rows += [
        blank(c, 1, t, "easy", "price", "Số tiền khách phải trả.",
              "What is the ____ of this bag?",
              "the + danh từ sau What is."),
        blank(c, 2, t, "medium", "customer", "Người mua hàng.",
              "The ____ paid in cash.",
              "the + danh từ chỉ người."),
        blank(c, 3, t, "medium", "invoice", "Giấy ghi số tiền cần trả.",
              "Please email the ____ today.",
              "the + danh từ đã biết."),
        blank(c, 4, t, "hard", "budget", "Kế hoạch chi tiền.",
              "This project is over ____.",
              "over + danh từ không đếm được."),
    ]
    rows += [
        talk(c, 1, t, "easy", "A customer asks the price. What do you say?",
             "Khách hỏi giá. Bạn nói gì?",
             "The price is one hundred and fifty thousand dong.",
             ["price", "thousand", "dong"]),
        talk(c, 2, t, "medium", "How do you welcome a new customer?",
             "Bạn chào khách mới thế nào?",
             "Good morning. How can I help you today?",
             ["morning", "help", "today"]),
        talk(c, 3, t, "hard", "Explain why a small shop needs a budget.",
             "Vì sao cửa hàng nhỏ cần ngân sách?",
             "A budget shows what we can spend and what we must save.",
             ["budget", "spend", "save"]),
        talk(c, 4, t, "hard", "You disagree with a price. Negotiate politely.",
             "Bạn không đồng ý giá. Hãy thương lượng lịch sự.",
             "Could we discuss a lower price if I order twenty units?",
             ["discuss", "lower", "order"]),
    ]
    return rows


def pack_logistics():
    t, c = "logistics", "LOG"
    rows = []
    rows += [
        w(1, c, 1, t, "easy", "truck", "/trʌk/", "xe tải", ["truck"], 0,
          "The truck arrives at the warehouse at noon.",
          "Xe tải đến kho lúc giữa trưa."),
        w(1, c, 2, t, "easy", "cargo", "/ˈkɑːrɡoʊ/", "hàng hóa", ["car", "go"], 0,
          "The cargo must stay dry during the trip.",
          "Hàng hóa phải khô trong suốt chuyến đi."),
        w(1, c, 3, t, "medium", "warehouse", "/ˈwerhaʊs/", "nhà kho", ["ware", "house"], 0,
          "Store the boxes in the warehouse tonight.",
          "Cất các thùng vào kho tối nay."),
        w(1, c, 4, t, "medium", "delivery", "/dɪˈlɪvəri/", "giao hàng", ["de", "liv", "er", "y"], 1,
          "The delivery is late because of the rain.",
          "Giao hàng bị trễ vì mưa."),
        w(1, c, 5, t, "hard", "shipment", "/ˈʃɪpmənt/", "lô hàng", ["ship", "ment"], 0,
          "This shipment leaves for Da Nang tomorrow.",
          "Lô hàng này đi Đà Nẵng vào ngày mai."),
        w(1, c, 6, t, "hard", "inventory", "/ˈɪnvəntɔːri/", "hàng tồn kho",
          ["in", "ven", "to", "ry"], 0,
          "Update the inventory after every delivery.",
          "Cập nhật tồn kho sau mỗi lần giao."),
        w(2, c, 1, t, "medium", "container", "/kənˈteɪnər/", "công ten nơ",
          ["con", "tain", "er"], 1,
          "The container is ready at the port.",
          "Công ten nơ đã sẵn sàng ở cảng."),
        w(2, c, 2, t, "medium", "supplier", "/səˈplaɪər/", "nhà cung cấp",
          ["sup", "pli", "er"], 1,
          "Our supplier sends parts every Monday.",
          "Nhà cung cấp gửi linh kiện mỗi thứ Hai."),
        w(2, c, 3, t, "hard", "schedule", "/ˈskedʒuːl/", "lịch trình",
          ["sched", "ule"], 0,
          "Check the schedule before the truck departs.",
          "Xem lịch trước khi xe tải xuất bến."),
        w(2, c, 4, t, "hard", "distribution", "/ˌdɪstrɪˈbjuːʃən/", "phân phối",
          ["dis", "tri", "bu", "tion"], 2,
          "Distribution to the stores takes two days.",
          "Phân phối đến các cửa hàng mất hai ngày."),
    ]
    rows += [
        blank(c, 1, t, "easy", "truck", "Xe chở hàng đến kho.",
              "The ____ arrives at noon.",
              "the + danh từ số ít."),
        blank(c, 2, t, "medium", "warehouse", "Nơi cất hàng.",
              "Put these boxes in the ____.",
              "the + danh từ chỉ nơi chốn."),
        blank(c, 3, t, "medium", "delivery", "Việc mang hàng tới khách.",
              "The ____ is late because of the rain.",
              "the + danh từ đã biết."),
        blank(c, 4, t, "hard", "inventory", "Danh sách hàng còn trong kho.",
              "Please update the ____ tonight.",
              "the + danh từ không đếm được."),
    ]
    rows += [
        talk(c, 1, t, "easy", "Where should the driver leave the boxes?",
             "Tài xế nên để thùng ở đâu?",
             "Please leave the boxes inside the warehouse, near the door.",
             ["leave", "warehouse", "door"]),
        talk(c, 2, t, "medium", "A delivery is late. What do you tell the customer?",
             "Giao hàng bị trễ. Bạn nói gì với khách?",
             "I am sorry for the delay. The truck will arrive before five.",
             ["sorry", "delay", "arrive"]),
        talk(c, 3, t, "hard", "How do you check a shipment before it leaves?",
             "Bạn kiểm tra lô hàng thế nào trước khi xuất?",
             "I count the boxes, check the labels, and sign the form.",
             ["count", "labels", "sign"]),
        talk(c, 4, t, "hard", "Explain why a warehouse needs an inventory.",
             "Vì sao kho cần bảng tồn kho?",
             "An inventory shows what we have and what we must order.",
             ["inventory", "have", "order"]),
    ]
    return rows


def main() -> None:
    fresh = []
    for builder in (
        pack_family,
        pack_tourism,
        pack_engineering,
        pack_health,
        pack_business,
        pack_logistics,
    ):
        fresh.extend(builder())

    ids = [q["id"] for q in fresh]
    if len(ids) != len(set(ids)):
        raise SystemExit("Duplicate ids inside the new pack")

    data = json.loads(BANK.read_text(encoding="utf-8"))
    have = {q["id"] for q in data["questions"]}
    added = [q for q in fresh if q["id"] not in have]
    data["questions"].extend(added)

    counts = {1: 0, 2: 0, 3: 0, 4: 0}
    topics: dict[str, int] = {}
    for q in data["questions"]:
        counts[q["act"]] += 1
        topics[q["topic"]] = topics.get(q["topic"], 0) + 1
    meta = data["meta"]
    meta["totalQuestions"] = len(data["questions"])
    names = {
        1: "Cổng Khởi Động",
        2: "Tháp Nhịp Điệu",
        3: "Phòng Giải Mã",
        4: "Đấu Trường Studio",
    }
    skills = {1: "ipa", 2: "stress", 3: "context", 4: "communication"}
    points = {1: 10, 2: 20, 3: 30, 4: 40}
    maxima = {1: 40, 2: 80, 3: 120, 4: 160}
    for act in (1, 2, 3, 4):
        meta["acts"][str(act)] = {
            "name": names[act],
            "skill": skills[act],
            "count": counts[act],
            "pointsPerQuestion": points[act],
            "maxPoints": maxima[act],
        }

    BANK.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Added {len(added)} questions. Total {meta['totalQuestions']}.")
    for topic, n in sorted(topics.items()):
        print(f"  {topic}: {n}")


if __name__ == "__main__":
    main()
