# -*- coding: utf-8 -*-
"""Fill each new field to 4 questions per act and level, with full sentences.

Safe to run again: existing ids are skipped, short sentences are rewritten.
"""

from __future__ import annotations

import importlib.util
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BANK = ROOT / "src" / "data" / "speak-quest-full-bank-v3.json"
NEW = {"family", "tourism", "engineering", "health", "business", "logistics"}

spec = importlib.util.spec_from_file_location(
    "add_field_pack", ROOT / "scripts" / "add-field-pack.py"
)
pack = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(pack)


def words(text: str) -> int:
    return len(text.replace("—", " ").split())


# Second clause so every chapter 1–2 sentence is long enough for Câu dài.
TAIL = {
    "family": "and the whole family can hear every sound",
    "tourism": "and the guide repeats it slowly for the visitors",
    "engineering": "and the team checks it before the machine starts",
    "health": "and the nurse says it slowly for the patient",
    "business": "and the staff say it clearly for the customer",
    "logistics": "and the driver checks it before the truck leaves",
}
TAIL_VI = {
    "family": "và cả nhà nghe rõ từng âm",
    "tourism": "và hướng dẫn viên nhắc lại chậm cho du khách",
    "engineering": "và tổ kỹ thuật kiểm tra trước khi máy chạy",
    "health": "và điều dưỡng nói chậm cho bệnh nhân",
    "business": "và nhân viên nói rõ cho khách hàng",
    "logistics": "và tài xế kiểm tra trước khi xe rời kho",
}
OPEN = {
    "family": "At home,",
    "tourism": "On this trip,",
    "engineering": "In the workshop,",
    "health": "At the clinic,",
    "business": "At the counter,",
    "logistics": "At the warehouse,",
}


def extra_rows() -> list[dict]:
    w, blank, talk = pack.w, pack.blank, pack.talk
    rows: list[dict] = []

    def add_words(topic, code, items):
        for act, n, level, word, ipa, meaning, syl, stress, en, vi in items:
            rows.append(w(act, code, n, topic, level, word, ipa, meaning, syl, stress, en, vi))

    def add_blanks(topic, code, items):
        for n, level, answer, clue, sentence, note in items:
            rows.append(blank(code, n, topic, level, answer, clue, sentence, note))

    def add_talks(topic, code, items):
        for n, level, situation, vi, sample, hints in items:
            rows.append(talk(code, n, topic, level, situation, vi, sample, hints))

    # --- Gia đình ---
    add_words("family", "FAM", [
        (1, 7, "easy", "baby", "/ˈbeɪbi/", "em bé", ["ba", "by"], 0,
         "The baby sleeps in the small room after lunch, and the whole family keeps the house quiet.",
         "Em bé ngủ trong phòng nhỏ sau bữa trưa, và cả nhà giữ yên lặng."),
        (1, 8, "easy", "home", "/hoʊm/", "nhà", ["home"], 0,
         "I go home after class and have dinner with my parents and my sister.",
         "Tôi về nhà sau giờ học và ăn tối cùng bố mẹ và chị."),
        (1, 9, "medium", "cousin", "/ˈkʌzən/", "anh chị em họ", ["cou", "sin"], 0,
         "My cousin visits our house every summer and stays with the family for one week.",
         "Anh họ tôi đến nhà mỗi mùa hè và ở với gia đình một tuần."),
        (1, 10, "medium", "uncle", "/ˈʌŋkəl/", "chú hoặc bác", ["un", "cle"], 0,
         "My uncle lives near our school and he often drives the children home.",
         "Chú tôi sống gần trường và hay chở các em về nhà."),
        (1, 11, "hard", "sibling", "/ˈsɪblɪŋ/", "anh chị em ruột", ["sib", "ling"], 0,
         "Each sibling has one job at home, and we finish the housework before dinner.",
         "Mỗi anh chị em có một việc nhà, và chúng tôi làm xong trước bữa tối."),
        (1, 12, "hard", "tradition", "/trəˈdɪʃən/", "truyền thống", ["tra", "di", "tion"], 1,
         "Our family tradition is to visit our grandparents on the first day of the new year.",
         "Truyền thống gia đình tôi là thăm ông bà vào ngày mùng một."),
        (2, 5, "easy", "dinner", "/ˈdɪnər/", "bữa tối", ["din", "ner"], 0,
         "We eat dinner together at seven, and nobody leaves the table early.",
         "Chúng tôi ăn tối cùng nhau lúc bảy giờ, và không ai rời bàn sớm."),
        (2, 6, "easy", "kitchen", "/ˈkɪtʃən/", "nhà bếp", ["kitch", "en"], 0,
         "My sister and I clean the kitchen after dinner, and then we do our homework.",
         "Chị tôi và tôi dọn bếp sau bữa tối, rồi mới làm bài."),
        (2, 7, "easy", "weekend", "/ˈwiːkend/", "cuối tuần", ["week", "end"], 0,
         "On the weekend our family goes to the market and cooks lunch together.",
         "Cuối tuần gia đình tôi đi chợ và nấu bữa trưa cùng nhau."),
        (2, 8, "easy", "birthday", "/ˈbɜːrθdeɪ/", "sinh nhật", ["birth", "day"], 0,
         "We celebrate a birthday at home with cake, and every relative sings together.",
         "Chúng tôi tổ chức sinh nhật ở nhà với bánh, và họ hàng cùng hát."),
        (2, 9, "medium", "children", "/ˈtʃɪldrən/", "trẻ em", ["chil", "dren"], 0,
         "The children help their parents set the table before the family starts dinner.",
         "Các em giúp bố mẹ dọn bàn trước khi cả nhà bắt đầu ăn tối."),
        (2, 10, "medium", "apartment", "/əˈpɑːrtmənt/", "căn hộ", ["a", "part", "ment"], 1,
         "Our apartment is small, but the whole family shares one warm kitchen.",
         "Căn hộ của chúng tôi nhỏ, nhưng cả nhà dùng chung một bếp ấm."),
        (2, 11, "hard", "celebration", "/ˌseləˈbreɪʃən/", "lễ ăn mừng", ["cel", "e", "bra", "tion"], 2,
         "The New Year celebration brings every relative to our house for a long meal.",
         "Lễ năm mới đưa mọi họ hàng về nhà chúng tôi cho một bữa ăn dài."),
        (2, 12, "hard", "generation", "/ˌdʒenəˈreɪʃən/", "thế hệ", ["gen", "er", "a", "tion"], 2,
         "Each generation in our family teaches the children one song from the old village.",
         "Mỗi thế hệ trong gia đình dạy các em một bài hát của làng cũ."),
    ])
    add_blanks("family", "FAM", [
        (5, "easy", "dinner", "Bữa ăn buổi tối của cả nhà.",
         "At seven, the family eats ____ together.",
         "Danh từ chỉ bữa ăn đứng sau động từ."),
        (6, "easy", "home", "Nơi bạn trở về sau giờ học.",
         "After class, I go ____ and see my parents.",
         "go home không dùng the."),
        (7, "easy", "baby", "Em nhỏ nhất trong nhà.",
         "Please be quiet, because the ____ is sleeping.",
         "the + danh từ số ít."),
        (8, "medium", "cousin", "Con của chú, bác hoặc dì.",
         "This summer, my ____ will stay with us.",
         "tính từ sở hữu + danh từ chỉ người."),
        (9, "medium", "uncle", "Anh hoặc em trai của bố mẹ.",
         "On Sunday, my ____ drives us to the market.",
         "my + danh từ chỉ người thân."),
        (10, "hard", "tradition", "Việc nhà nào cũng làm vào ngày lễ.",
         "In our family, this ____ happens every New Year.",
         "this + danh từ số ít."),
        (11, "hard", "sibling", "Anh, chị hoặc em ruột.",
         "Every ____ in our house has one job.",
         "every + danh từ số ít."),
        (12, "hard", "celebration", "Buổi cả nhà tụ họp để ăn mừng.",
         "After midnight, the ____ starts with a family song.",
         "the + danh từ đã biết."),
    ])
    add_talks("family", "FAM", [
        (5, "easy", "What time does your family eat dinner?",
         "Gia đình bạn ăn tối lúc mấy giờ?",
         "We usually eat dinner together at seven o'clock.",
         ["usually", "dinner", "seven"]),
        (6, "easy", "Where do you go after school?",
         "Tan học bạn đi đâu?",
         "I go home and help my mother in the kitchen.",
         ["home", "help", "kitchen"]),
        (7, "easy", "Who is the youngest person in your home?",
         "Ai là người nhỏ nhất trong nhà bạn?",
         "The baby is the youngest, and my sister looks after him.",
         ["baby", "youngest", "sister"]),
        (8, "medium", "Tell me about a cousin or an uncle.",
         "Kể về anh họ hoặc chú của bạn.",
         "My uncle lives nearby, and my cousin visits us every summer.",
         ["uncle", "cousin", "summer"]),
        (9, "medium", "What do you do with your family on the weekend?",
         "Cuối tuần bạn làm gì với gia đình?",
         "On the weekend we go to the market and cook lunch together.",
         ["weekend", "market", "together"]),
        (10, "medium", "How do children help at home?",
         "Trẻ em giúp việc nhà thế nào?",
         "The children wash the dishes and tidy their room after dinner.",
         ["children", "dishes", "dinner"]),
        (11, "hard", "Describe one family tradition.",
         "Mô tả một truyền thống gia đình.",
         "Our tradition is to visit our grandparents and share a long meal.",
         ["tradition", "grandparents", "meal"]),
        (12, "hard", "Why is a family celebration important?",
         "Vì sao một lễ gia đình lại quan trọng?",
         "A celebration brings every generation together and keeps our stories alive.",
         ["celebration", "generation", "together"]),
    ])

    # --- Du lịch ---
    add_words("tourism", "TOU", [
        (1, 7, "easy", "map", "/mæp/", "bản đồ", ["map"], 0,
         "The tourist looks at the map and asks the guide which street leads to the museum.",
         "Du khách xem bản đồ và hỏi hướng dẫn viên đường nào tới bảo tàng."),
        (1, 8, "easy", "beach", "/biːtʃ/", "bãi biển", ["beach"], 0,
         "Our hotel is near the beach, and guests can walk there in five minutes.",
         "Khách sạn của chúng tôi gần bãi biển, và khách đi bộ tới trong năm phút."),
        (1, 9, "medium", "luggage", "/ˈlʌɡɪdʒ/", "hành lý", ["lug", "gage"], 0,
         "Please keep your luggage with you, and do not leave it in the hotel lobby.",
         "Xin giữ hành lý bên mình, và đừng để ở sảnh khách sạn."),
        (1, 10, "medium", "museum", "/mjuˈziːəm/", "bảo tàng", ["mu", "se", "um"], 1,
         "The museum opens at nine, and the guide meets the group at the front door.",
         "Bảo tàng mở cửa lúc chín giờ, và hướng dẫn viên gặp đoàn ở cửa trước."),
        (1, 11, "hard", "boarding", "/ˈbɔːrdɪŋ/", "lên tàu hoặc máy bay", ["board", "ing"], 0,
         "Boarding starts at gate four, so please have your ticket and passport ready.",
         "Việc lên máy bay bắt đầu ở cổng bốn, xin chuẩn bị vé và hộ chiếu."),
        (1, 12, "hard", "brochure", "/broʊˈʃʊr/", "tờ gấp du lịch", ["bro", "chure"], 1,
         "This brochure lists the temples, the market, and the evening boat trip.",
         "Tờ gấp này liệt kê đền, chợ và chuyến thuyền buổi tối."),
        (2, 5, "easy", "visitor", "/ˈvɪzɪtər/", "vị khách", ["vis", "i", "tor"], 0,
         "Every visitor receives a map, and the guide explains the plan for the day.",
         "Mỗi vị khách nhận một bản đồ, và hướng dẫn viên giải thích kế hoạch trong ngày."),
        (2, 6, "easy", "airport", "/ˈerpɔːrt/", "sân bay", ["air", "port"], 0,
         "The airport bus leaves every hour, and it stops in front of the hotel.",
         "Xe buýt sân bay chạy mỗi giờ, và dừng trước khách sạn."),
        (2, 7, "easy", "camera", "/ˈkæmərə/", "máy ảnh", ["cam", "er", "a"], 0,
         "Please ask before you use a camera inside the temple or the museum.",
         "Xin hỏi trước khi dùng máy ảnh trong đền hoặc bảo tàng."),
        (2, 8, "easy", "market", "/ˈmɑːrkɪt/", "khu chợ", ["mar", "ket"], 0,
         "The night market opens at six, and many visitors buy fruit and souvenirs there.",
         "Chợ đêm mở lúc sáu giờ, và nhiều du khách mua trái cây và quà lưu niệm."),
        (2, 9, "medium", "departure", "/dɪˈpɑːrtʃər/", "giờ khởi hành", ["de", "par", "ture"], 1,
         "Our departure is at eight in the morning, so please be in the lobby early.",
         "Giờ khởi hành là tám giờ sáng, xin có mặt ở sảnh sớm."),
        (2, 10, "medium", "adventure", "/ədˈventʃər/", "chuyến phiêu lưu", ["ad", "ven", "ture"], 1,
         "This short adventure takes the group to the river and back before lunch.",
         "Chuyến đi ngắn này đưa đoàn ra sông và về trước bữa trưa."),
        (2, 11, "hard", "accommodation", "/əˌkɑːməˈdeɪʃən/", "chỗ ở", ["ac", "com", "mo", "da", "tion"], 3,
         "The accommodation includes breakfast, and the hotel is a short walk from the old town.",
         "Chỗ ở gồm bữa sáng, và khách sạn cách phố cổ một quãng đi bộ."),
        (2, 12, "hard", "photography", "/fəˈtɑːɡrəfi/", "nghệ thuật chụp ảnh", ["pho", "tog", "ra", "phy"], 1,
         "Photography is welcome in the garden, but it is not allowed inside the temple.",
         "Được chụp ảnh trong vườn, nhưng không được chụp bên trong đền."),
    ])
    add_blanks("tourism", "TOU", [
        (5, "easy", "map", "Tờ giấy chỉ đường.",
         "Before we walk, please take a ____ from the desk.",
         "a + danh từ đếm được."),
        (6, "easy", "beach", "Nơi có cát và nước biển.",
         "After lunch, the group walks to the ____.",
         "the + danh từ chỉ địa điểm."),
        (7, "easy", "ticket", "Giấy bạn đưa khi vào cổng.",
         "At the gate, show your ____ to the staff.",
         "tính từ sở hữu + danh từ."),
        (8, "medium", "luggage", "Va li và túi của khách.",
         "In the lobby, please watch your ____ carefully.",
         "tính từ sở hữu + danh từ không đếm được."),
        (9, "medium", "museum", "Nơi xem hiện vật và tranh.",
         "This afternoon, we visit the ____ before the market.",
         "the + danh từ chỉ nơi chốn."),
        (10, "hard", "brochure", "Tờ gấp giới thiệu điểm tham quan.",
         "If the rain starts, the guide will hand you a new ____.",
         "a + tính từ + danh từ đếm được."),
        (11, "hard", "boarding", "Lúc khách lên máy bay hoặc tàu.",
         "At gate four, ____ begins in twenty minutes.",
         "Danh từ không đếm được đứng đầu mệnh đề."),
        (12, "hard", "accommodation", "Khách sạn hoặc nhà nghỉ của đoàn.",
         "For three nights, our ____ is near the river.",
         "tính từ sở hữu + danh từ không đếm được."),
    ])
    add_talks("tourism", "TOU", [
        (5, "easy", "A visitor needs a map. What do you say?",
         "Du khách cần bản đồ. Bạn nói gì?",
         "Here is a map of the old town, and the hotel is on this street.",
         ["map", "hotel", "street"]),
        (6, "easy", "How do guests reach the beach from the hotel?",
         "Khách đi ra bãi biển từ khách sạn thế nào?",
         "Walk out of the hotel and turn left, and the beach is five minutes away.",
         ["hotel", "left", "beach"]),
        (7, "easy", "What should a tourist bring to the airport?",
         "Du khách nên mang gì ra sân bay?",
         "Please bring your passport, your ticket, and one small bag.",
         ["passport", "ticket", "bag"]),
        (8, "medium", "A guest cannot find their luggage. How do you help?",
         "Khách không thấy hành lý. Bạn giúp thế nào?",
         "Please wait here. I will check the lobby and call the airport desk.",
         ["wait", "lobby", "luggage"]),
        (9, "medium", "Describe the visit to the museum.",
         "Mô tả chuyến đi bảo tàng.",
         "We meet at nine, visit the museum, and return to the hotel before lunch.",
         ["meet", "museum", "hotel"]),
        (10, "medium", "The tour time changes. Tell the group.",
         "Giờ tour đổi. Hãy báo đoàn.",
         "Our departure is now at eight, so please be in the lobby at seven forty.",
         ["departure", "lobby", "please"]),
        (11, "hard", "Explain what this trip includes.",
         "Giải thích chuyến đi này gồm những gì.",
         "The price includes accommodation, breakfast, and one boat trip on the river.",
         ["includes", "accommodation", "breakfast"]),
        (12, "hard", "A guest wants photos inside a temple. What is the rule?",
         "Khách muốn chụp ảnh trong đền. Nội quy là gì?",
         "Photography is welcome in the garden, but please do not use a camera inside.",
         ["photography", "garden", "camera"]),
    ])

    # --- Kỹ thuật ---
    add_words("engineering", "ENG", [
        (1, 7, "easy", "tool", "/tuːl/", "dụng cụ", ["tool"], 0,
         "Put every tool back on the shelf after you finish the job in the workshop.",
         "Cất mọi dụng cụ lên kệ sau khi làm xong việc trong xưởng."),
        (1, 8, "easy", "motor", "/ˈmoʊtər/", "mô-tơ", ["mo", "tor"], 0,
         "The motor is loud, so wear ear protection before you start it.",
         "Mô-tơ kêu to, nên đeo bảo vệ tai trước khi khởi động."),
        (1, 9, "medium", "voltage", "/ˈvoʊltɪdʒ/", "điện áp", ["vol", "tage"], 0,
         "Check the voltage on the meter before you connect this cable to the machine.",
         "Kiểm tra điện áp trên đồng hồ trước khi nối dây này vào máy."),
        (1, 10, "medium", "welding", "/ˈweldɪŋ/", "hàn", ["weld", "ing"], 0,
         "Welding needs a mask and gloves, and you must keep the floor dry.",
         "Hàn cần mặt nạ và găng, và sàn phải khô."),
        (1, 11, "hard", "tolerance", "/ˈtɑːlərəns/", "dung sai", ["tol", "er", "ance"], 0,
         "The tolerance on this part is very small, so measure it twice before you cut.",
         "Dung sai của chi tiết này rất nhỏ, nên đo hai lần trước khi cắt."),
        (1, 12, "hard", "hydraulic", "/haɪˈdrɔːlɪk/", "thủy lực", ["hy", "drau", "lic"], 1,
         "The hydraulic pump lifts the heavy plate, and the technician watches the gauge.",
         "Bơm thủy lực nâng tấm nặng, và kỹ thuật viên theo dõi đồng hồ."),
        (2, 5, "easy", "helmet", "/ˈhelmɪt/", "mũ bảo hộ", ["hel", "met"], 0,
         "Wear a helmet in the workshop, and do not enter without safety glasses.",
         "Đội mũ bảo hộ trong xưởng, và đừng vào nếu không có kính an toàn."),
        (2, 6, "easy", "cable", "/ˈkeɪbəl/", "dây cáp", ["ca", "ble"], 0,
         "This cable is damaged, so stop the machine and call the technician.",
         "Dây cáp này hỏng, nên dừng máy và gọi kỹ thuật viên."),
        (2, 7, "easy", "gauge", "/ɡeɪdʒ/", "đồng hồ đo", ["gauge"], 0,
         "Read the gauge every hour, and write the number on the workshop sheet.",
         "Đọc đồng hồ đo mỗi giờ, và ghi số vào phiếu xưởng."),
        (2, 8, "easy", "filter", "/ˈfɪltər/", "bộ lọc", ["fil", "ter"], 0,
         "Clean the filter once a week, and never run the motor when it is blocked.",
         "Vệ sinh bộ lọc mỗi tuần, và đừng chạy mô-tơ khi lọc bị tắc."),
        (2, 9, "medium", "inspection", "/ɪnˈspekʃən/", "buổi kiểm tra", ["in", "spec", "tion"], 1,
         "The morning inspection takes ten minutes, and it starts before the first machine runs.",
         "Buổi kiểm tra buổi sáng mất mười phút, và làm trước khi máy đầu tiên chạy."),
        (2, 10, "medium", "component", "/kəmˈpoʊnənt/", "linh kiện", ["com", "po", "nent"], 1,
         "Label every component before you remove it, so you can fit it back correctly.",
         "Dán nhãn từng linh kiện trước khi tháo, để lắp lại cho đúng."),
        (2, 11, "hard", "specification", "/ˌspesɪfɪˈkeɪʃən/", "thông số kỹ thuật",
         ["spec", "i", "fi", "ca", "tion"], 3,
         "Read the specification on the drawing, and do not change a measure by yourself.",
         "Đọc thông số trên bản vẽ, và đừng tự đổi một kích thước."),
        (2, 12, "hard", "preventive", "/prɪˈventɪv/", "mang tính phòng ngừa", ["pre", "ven", "tive"], 1,
         "Preventive maintenance stops a small fault from becoming a dangerous breakdown later.",
         "Bảo dưỡng phòng ngừa ngăn một lỗi nhỏ thành sự cố nguy hiểm về sau."),
    ])
    add_blanks("engineering", "ENG", [
        (5, "easy", "tool", "Dụng cụ bạn dùng rồi phải cất lại.",
         "After the job, put every ____ back on the shelf.",
         "every + danh từ số ít."),
        (6, "easy", "helmet", "Mũ đội để bảo vệ đầu.",
         "Before you enter, put on a ____ and gloves.",
         "a + danh từ đếm được."),
        (7, "easy", "motor", "Bộ phận làm máy quay.",
         "If the sound is strange, stop the ____ at once.",
         "the + danh từ số ít."),
        (8, "medium", "voltage", "Mức điện bạn phải đo trước.",
         "On the meter, check the ____ before you connect the cable.",
         "the + danh từ không đếm được."),
        (9, "medium", "inspection", "Việc xem máy trước ca làm.",
         "Every morning, the ____ starts before the machines run.",
         "the + danh từ số ít."),
        (10, "hard", "tolerance", "Mức sai lệch cho phép khi gia công.",
         "On this drawing, the ____ is very small.",
         "the + danh từ số ít."),
        (11, "hard", "hydraulic", "Hệ thống dùng chất lỏng để nâng vật nặng.",
         "Under the bench, the ____ pump lifts the plate.",
         "tính từ đứng trước danh từ pump."),
        (12, "hard", "specification", "Bảng số liệu kỹ thuật trên bản vẽ.",
         "Before you cut, read the ____ twice.",
         "the + danh từ số ít."),
    ])
    add_talks("engineering", "ENG", [
        (5, "easy", "Which tools do you need for a simple repair?",
         "Sửa chữa đơn giản bạn cần dụng cụ gì?",
         "I need a wrench, a screwdriver, and safety gloves.",
         ["wrench", "gloves", "safety"]),
        (6, "easy", "Why do you wear a helmet in the workshop?",
         "Vì sao phải đội mũ bảo hộ trong xưởng?",
         "I wear a helmet because a falling part can hurt my head.",
         ["helmet", "because", "head"]),
        (7, "easy", "The motor sounds wrong. What do you do?",
         "Mô-tơ kêu lạ. Bạn làm gì?",
         "I stop the motor, switch off the power, and call the technician.",
         ["stop", "power", "technician"]),
        (8, "medium", "How do you check voltage safely?",
         "Bạn đo điện áp an toàn thế nào?",
         "I use the meter, keep my hands dry, and never touch a live cable.",
         ["meter", "dry", "cable"]),
        (9, "medium", "Describe the morning inspection.",
         "Mô tả buổi kiểm tra buổi sáng.",
         "I look at each gauge, check the filter, and write the result on the sheet.",
         ["gauge", "filter", "sheet"]),
        (10, "medium", "A cable is damaged. What is your first step?",
         "Dây cáp hỏng. Bước đầu của bạn là gì?",
         "I turn the machine off and tell the technician before anyone touches it.",
         ["turn off", "technician", "before"]),
        (11, "hard", "Explain tolerance to a new student.",
         "Giải thích dung sai cho sinh viên mới.",
         "Tolerance is the small difference the drawing allows, so we measure twice.",
         ["tolerance", "drawing", "measure"]),
        (12, "hard", "Why does a workshop need preventive maintenance?",
         "Vì sao xưởng cần bảo dưỡng phòng ngừa?",
         "Preventive maintenance finds a small fault early and keeps every machine safe.",
         ["preventive", "fault", "safe"]),
    ])

    # --- Y tế ---
    add_words("health", "HEA", [
        (1, 7, "easy", "fever", "/ˈfiːvər/", "sốt", ["fe", "ver"], 0,
         "If you have a fever, rest in bed and tell the nurse before you take medicine.",
         "Nếu bạn sốt, hãy nằm nghỉ và báo điều dưỡng trước khi uống thuốc."),
        (1, 8, "easy", "cough", "/kɔːf/", "ho", ["cough"], 0,
         "Cover your mouth when you cough, and wash your hands before you leave the room.",
         "Che miệng khi ho, và rửa tay trước khi rời phòng."),
        (1, 9, "medium", "bandage", "/ˈbændɪdʒ/", "băng gạc", ["ban", "dage"], 0,
         "The nurse puts a clean bandage on the cut and tells the patient to keep it dry.",
         "Điều dưỡng băng vết cắt và dặn bệnh nhân giữ cho khô."),
        (1, 10, "medium", "allergy", "/ˈælərdʒi/", "dị ứng", ["al", "ler", "gy"], 0,
         "Tell the doctor about any allergy before you take a new medicine.",
         "Nói với bác sĩ mọi dị ứng trước khi uống thuốc mới."),
        (1, 11, "hard", "diagnosis", "/ˌdaɪəɡˈnoʊsɪs/", "chẩn đoán", ["di", "ag", "no", "sis"], 2,
         "The diagnosis comes after the tests, and the doctor explains it in simple words.",
         "Chẩn đoán có sau các xét nghiệm, và bác sĩ giải thích bằng lời đơn giản."),
        (1, 12, "hard", "hygiene", "/ˈhaɪdʒiːn/", "vệ sinh", ["hy", "giene"], 0,
         "Good hygiene means clean hands, a clean bed, and fresh air in the room.",
         "Vệ sinh tốt nghĩa là tay sạch, giường sạch và phòng thoáng."),
        (2, 5, "easy", "doctor", "/ˈdɑːktər/", "bác sĩ", ["doc", "tor"], 0,
         "The doctor will see you at two, so please wait in the clinic chair.",
         "Bác sĩ sẽ khám lúc hai giờ, xin ngồi đợi ở phòng khám."),
        (2, 6, "easy", "tablet", "/ˈtæblət/", "viên thuốc", ["tab", "let"], 0,
         "Take one tablet after breakfast, and drink a full glass of water.",
         "Uống một viên sau bữa sáng, và uống một cốc nước đầy."),
        (2, 7, "easy", "pulse", "/pʌls/", "mạch", ["pulse"], 0,
         "The nurse checks your pulse and writes the number on the patient card.",
         "Điều dưỡng bắt mạch và ghi số vào phiếu bệnh nhân."),
        (2, 8, "easy", "injury", "/ˈɪndʒəri/", "chấn thương", ["in", "ju", "ry"], 0,
         "Do not move an injury, and call the nurse if the pain gets worse.",
         "Đừng cử động chỗ chấn thương, và gọi điều dưỡng nếu đau hơn."),
        (2, 9, "medium", "infection", "/ɪnˈfekʃən/", "nhiễm trùng", ["in", "fec", "tion"], 1,
         "An untreated infection can spread, so keep the bandage clean and dry.",
         "Nhiễm trùng không chữa có thể lan, nên giữ băng sạch và khô."),
        (2, 10, "medium", "recovery", "/rɪˈkʌvəri/", "quá trình hồi phục", ["re", "cov", "er", "y"], 1,
         "Recovery takes time, and the patient should rest and drink enough water.",
         "Hồi phục cần thời gian, và bệnh nhân nên nghỉ và uống đủ nước."),
        (2, 11, "hard", "vaccination", "/ˌvæksɪˈneɪʃən/", "tiêm chủng", ["vac", "ci", "na", "tion"], 2,
         "Vaccination protects the patient, and the clinic keeps a record of the date.",
         "Tiêm chủng bảo vệ bệnh nhân, và phòng khám lưu ngày tiêm."),
        (2, 12, "hard", "consultation", "/ˌkɑːnsəlˈteɪʃən/", "buổi khám", ["con", "sul", "ta", "tion"], 2,
         "The consultation lasts fifteen minutes, and you should describe every symptom clearly.",
         "Buổi khám kéo dài mười lăm phút, và bạn nên mô tả rõ mọi triệu chứng."),
    ])
    add_blanks("health", "HEA", [
        (5, "easy", "fever", "Người bệnh cảm thấy nóng và mệt.",
         "Since last night, she has had a ____.",
         "a + danh từ đếm được."),
        (6, "easy", "cough", "Tiếng từ cổ họng khi bị cảm.",
         "In the clinic, please cover your mouth when you ____.",
         "Động từ nguyên mẫu sau when you."),
        (7, "easy", "doctor", "Người khám và kê đơn.",
         "This afternoon, the ____ will see you at two.",
         "the + danh từ chỉ nghề."),
        (8, "medium", "bandage", "Miếng vải sạch bọc vết thương.",
         "After you wash the cut, the nurse puts on a ____.",
         "a + danh từ đếm được."),
        (9, "medium", "allergy", "Phản ứng xấu với một loại thuốc hoặc thức ăn.",
         "Before the medicine, tell us about any ____.",
         "any + danh từ đếm được số ít hoặc không đếm được."),
        (10, "hard", "diagnosis", "Kết luận của bác sĩ sau khi khám.",
         "After the tests, the doctor explains the ____.",
         "the + danh từ số ít."),
        (11, "hard", "hygiene", "Việc giữ tay, giường và phòng sạch.",
         "In this ward, good ____ protects every patient.",
         "tính từ + danh từ không đếm được."),
        (12, "hard", "vaccination", "Mũi tiêm giúp cơ thể chống bệnh.",
         "At the clinic, ____ is free for students.",
         "Danh từ không đếm được làm chủ ngữ."),
    ])
    add_talks("health", "HEA", [
        (5, "easy", "You feel hot and tired. What do you tell the nurse?",
         "Bạn nóng và mệt. Bạn nói gì với điều dưỡng?",
         "I have a fever and a cough, and I feel tired today.",
         ["fever", "cough", "tired"]),
        (6, "easy", "How do you take one tablet safely?",
         "Bạn uống một viên thuốc an toàn thế nào?",
         "I take one tablet after breakfast and drink a full glass of water.",
         ["tablet", "breakfast", "water"]),
        (7, "easy", "How do you ask for the doctor?",
         "Bạn xin gặp bác sĩ thế nào?",
         "Excuse me, I have an appointment with the doctor at two o'clock.",
         ["appointment", "doctor", "two"]),
        (8, "medium", "A patient has a small cut. What do you do?",
         "Bệnh nhân bị vết cắt nhỏ. Bạn làm gì?",
         "I wash my hands, cover the cut with a clean bandage, and call the nurse.",
         ["hands", "bandage", "nurse"]),
        (9, "medium", "Why must you mention an allergy?",
         "Vì sao phải nói mình bị dị ứng?",
         "An allergy can make a medicine dangerous, so I tell the doctor first.",
         ["allergy", "medicine", "doctor"]),
        (10, "medium", "What helps a patient during recovery?",
         "Điều gì giúp bệnh nhân hồi phục?",
         "Rest, water, and the right medicine help recovery, and the patient should not rush.",
         ["rest", "medicine", "recovery"]),
        (11, "hard", "Explain hygiene to a new patient.",
         "Giải thích vệ sinh cho bệnh nhân mới.",
         "Good hygiene means clean hands, a clean bed, and fresh air in the room.",
         ["hygiene", "hands", "clean"]),
        (12, "hard", "Why is vaccination useful?",
         "Vì sao tiêm chủng có ích?",
         "Vaccination protects you and the people around you from a serious infection.",
         ["vaccination", "protects", "infection"]),
    ])

    # --- Kinh doanh ---
    add_words("business", "BUS", [
        (1, 7, "easy", "receipt", "/rɪˈsiːt/", "biên lai", ["re", "ceipt"], 1,
         "Here is your receipt, and please keep it if you want to return the shirt.",
         "Đây là biên lai của bạn, xin giữ nếu muốn đổi áo."),
        (1, 8, "easy", "discount", "/ˈdɪskaʊnt/", "giảm giá", ["dis", "count"], 0,
         "This week the shop offers a small discount, and it ends on Sunday evening.",
         "Tuần này cửa hàng giảm giá nhẹ, và kết thúc tối Chủ nhật."),
        (1, 9, "medium", "supplier", "/səˈplaɪər/", "nhà cung cấp", ["sup", "pli", "er"], 1,
         "Our supplier delivers the goods every Monday, and we check the invoice the same day.",
         "Nhà cung cấp giao hàng mỗi thứ Hai, và chúng tôi kiểm hóa đơn ngay trong ngày."),
        (1, 10, "medium", "refund", "/ˈriːfʌnd/", "hoàn tiền", ["re", "fund"], 0,
         "A refund is possible within seven days if you bring the receipt and the product.",
         "Có thể hoàn tiền trong bảy ngày nếu bạn mang biên lai và sản phẩm."),
        (1, 11, "hard", "wholesale", "/ˈhoʊlseɪl/", "bán sỉ", ["whole", "sale"], 0,
         "The wholesale price is lower when the customer orders at least twenty units.",
         "Giá sỉ thấp hơn khi khách đặt ít nhất hai mươi đơn vị."),
        (1, 12, "hard", "revenue", "/ˈrevənuː/", "doanh thu", ["rev", "e", "nue"], 0,
         "Monthly revenue must cover the rent, the salaries, and the cost of new stock.",
         "Doanh thu tháng phải đủ tiền thuê, lương và hàng mới."),
        (2, 5, "easy", "cashier", "/kæˈʃɪr/", "thu ngân", ["cash", "ier"], 1,
         "The cashier counts the cash at the end of the day and locks the drawer.",
         "Thu ngân đếm tiền cuối ngày và khóa ngăn kéo."),
        (2, 6, "easy", "order", "/ˈɔːrdər/", "đơn hàng", ["or", "der"], 0,
         "Your order is ready, and you can pay at the counter or by phone.",
         "Đơn hàng của bạn đã sẵn, và bạn có thể trả tại quầy hoặc qua điện thoại."),
        (2, 7, "easy", "salary", "/ˈsæləri/", "lương", ["sal", "a", "ry"], 0,
         "The salary is paid on the fifth, and every staff member receives a payslip.",
         "Lương trả vào ngày mùng năm, và mỗi nhân viên nhận phiếu lương."),
        (2, 8, "easy", "retail", "/ˈriːteɪl/", "bán lẻ", ["re", "tail"], 0,
         "Our retail shop opens at eight, and the first customers usually arrive before nine.",
         "Cửa hàng bán lẻ mở lúc tám giờ, và khách đầu thường đến trước chín giờ."),
        (2, 9, "medium", "quotation", "/kwoʊˈteɪʃən/", "báo giá", ["quo", "ta", "tion"], 1,
         "I will send the quotation today, and it is valid for fourteen days.",
         "Tôi sẽ gửi báo giá hôm nay, và báo giá có hiệu lực mười bốn ngày."),
        (2, 10, "medium", "partnership", "/ˈpɑːrtnərʃɪp/", "quan hệ đối tác", ["part", "ner", "ship"], 0,
         "A fair partnership needs a clear contract and a budget both sides understand.",
         "Quan hệ đối tác công bằng cần hợp đồng rõ và ngân sách cả hai bên hiểu."),
        (2, 11, "hard", "profitability", "/ˌprɑːfɪtəˈbɪləti/", "khả năng sinh lời",
         ["prof", "it", "a", "bil", "i", "ty"], 3,
         "Profitability falls when the discount is too high and the rent keeps rising.",
         "Khả năng sinh lời giảm khi giảm giá quá sâu và tiền thuê tiếp tục tăng."),
        (2, 12, "hard", "negotiation", "/nɪˌɡoʊʃiˈeɪʃən/", "cuộc đàm phán",
         ["ne", "go", "ti", "a", "tion"], 3,
         "A calm negotiation can lower the price if the customer orders a larger quantity.",
         "Một cuộc đàm phán điềm tĩnh có thể hạ giá nếu khách đặt số lượng lớn."),
    ])
    add_blanks("business", "BUS", [
        (5, "easy", "receipt", "Tờ giấy chứng minh bạn đã trả tiền.",
         "After you pay, please keep the ____.",
         "the + danh từ số ít."),
        (6, "easy", "discount", "Phần giá được bớt.",
         "This week, the shop gives a small ____.",
         "a + tính từ + danh từ."),
        (7, "easy", "order", "Những món khách đã chọn.",
         "At the counter, your ____ is ready for collection.",
         "tính từ sở hữu + danh từ."),
        (8, "medium", "refund", "Việc trả lại tiền cho khách.",
         "With the receipt, a ____ is possible within seven days.",
         "a + danh từ đếm được."),
        (9, "medium", "quotation", "Bảng giá gửi cho khách trước khi chốt.",
         "Before Friday, I will email the ____.",
         "the + danh từ số ít."),
        (10, "hard", "wholesale", "Cách bán số lượng lớn với giá thấp hơn.",
         "For twenty units, we can offer a ____ price.",
         "tính từ đứng trước danh từ price."),
        (11, "hard", "revenue", "Tổng tiền bán được trong một kỳ.",
         "Each month, ____ must cover the rent and salaries.",
         "Danh từ không đếm được làm chủ ngữ."),
        (12, "hard", "profitability", "Mức cửa hàng kiếm được lời.",
         "If the discount is too deep, ____ falls quickly.",
         "Danh từ không đếm được làm chủ ngữ."),
    ])
    add_talks("business", "BUS", [
        (5, "easy", "The customer wants a receipt. What do you say?",
         "Khách muốn biên lai. Bạn nói gì?",
         "Here is your receipt. Please keep it with the product.",
         ["receipt", "keep", "product"]),
        (6, "easy", "Tell the customer about this week's discount.",
         "Nói với khách về giảm giá tuần này.",
         "This week we offer a small discount, and it ends on Sunday.",
         ["discount", "week", "Sunday"]),
        (7, "easy", "Where can the customer collect an order?",
         "Khách nhận đơn hàng ở đâu?",
         "Your order is ready, and you can collect it at the front counter.",
         ["order", "ready", "counter"]),
        (8, "medium", "A customer wants a refund. What do you ask for?",
         "Khách muốn hoàn tiền. Bạn xin gì?",
         "Please bring the receipt and the product, and we can refund you within seven days.",
         ["receipt", "product", "refund"]),
        (9, "medium", "How do you send a quotation?",
         "Bạn gửi báo giá thế nào?",
         "I email the quotation today, and the price is valid for fourteen days.",
         ["email", "quotation", "valid"]),
        (10, "medium", "What does a fair partnership need?",
         "Một quan hệ đối tác công bằng cần gì?",
         "It needs a clear contract, a shared budget, and honest monthly reports.",
         ["contract", "budget", "reports"]),
        (11, "hard", "Explain revenue in simple words.",
         "Giải thích doanh thu bằng lời đơn giản.",
         "Revenue is the money we receive from sales before we pay rent and salaries.",
         ["revenue", "sales", "salaries"]),
        (12, "hard", "How can a shop protect profitability?",
         "Cửa hàng bảo vệ khả năng sinh lời thế nào?",
         "We watch the discount, control the rent, and order only the stock we can sell.",
         ["profitability", "discount", "stock"]),
    ])

    # --- Logistics ---
    add_words("logistics", "LOG", [
        (1, 7, "easy", "label", "/ˈleɪbəl/", "nhãn hàng", ["la", "bel"], 0,
         "Put a clear label on every box, and write the customer name in large letters.",
         "Dán nhãn rõ trên mỗi thùng, và viết tên khách bằng chữ lớn."),
        (1, 8, "easy", "pallet", "/ˈpælət/", "tấm kê hàng", ["pal", "let"], 0,
         "Stack the boxes on the pallet, and do not stack them higher than the yellow line.",
         "Xếp thùng lên tấm kê, và đừng xếp cao hơn vạch vàng."),
        (1, 9, "medium", "freight", "/freɪt/", "hàng vận chuyển", ["freight"], 0,
         "This freight leaves tonight, so the documents must be signed before six o'clock.",
         "Lô hàng này đi tối nay, nên giấy tờ phải được ký trước sáu giờ."),
        (1, 10, "medium", "customs", "/ˈkʌstəmz/", "hải quan", ["cus", "toms"], 0,
         "Customs may open the container, so keep the invoice and the packing list ready.",
         "Hải quan có thể mở công-ten-nơ, nên chuẩn bị hóa đơn và phiếu đóng gói."),
        (1, 11, "hard", "consignee", "/ˌkɑːnsaɪˈniː/", "người nhận hàng", ["con", "sig", "nee"], 2,
         "The consignee must show an identity card before the warehouse releases the shipment.",
         "Người nhận hàng phải đưa giấy tờ tùy thân trước khi kho giao lô hàng."),
        (1, 12, "hard", "backorder", "/ˈbækɔːrdər/", "hàng đặt bù", ["back", "or", "der"], 0,
         "A backorder means the item is not in stock, and we will send it on the next truck.",
         "Hàng đặt bù nghĩa là kho hết món đó, và chúng tôi gửi bằng xe sau."),
        (2, 5, "easy", "driver", "/ˈdraɪvər/", "tài xế", ["dri", "ver"], 0,
         "The driver arrives at noon, and he needs the gate code before he enters.",
         "Tài xế đến lúc giữa trưa, và cần mã cổng trước khi vào."),
        (2, 6, "easy", "barcode", "/ˈbɑːrkoʊd/", "mã vạch", ["bar", "code"], 0,
         "Scan the barcode on each box, and stop if the number does not match the list.",
         "Quét mã vạch trên từng thùng, và dừng nếu số không khớp danh sách."),
        (2, 7, "easy", "forklift", "/ˈfɔːrklɪft/", "xe nâng", ["fork", "lift"], 0,
         "Only a trained worker may drive the forklift, and the aisle must stay clear.",
         "Chỉ người đã được đào tạo mới được lái xe nâng, và lối đi phải trống."),
        (2, 8, "easy", "deadline", "/ˈdedlaɪn/", "hạn chót", ["dead", "line"], 0,
         "The deadline is four o'clock, so the last truck must leave before three thirty.",
         "Hạn chót là bốn giờ, nên xe cuối phải rời trước ba giờ ba mươi."),
        (2, 9, "medium", "packaging", "/ˈpækɪdʒɪŋ/", "bao bì", ["pack", "ag", "ing"], 0,
         "Strong packaging keeps the cargo dry, and it must show the handling arrows.",
         "Bao bì chắc giúp hàng khô, và phải có mũi tên cách xếp."),
        (2, 10, "medium", "tracking", "/ˈtrækɪŋ/", "theo dõi vận đơn", ["track", "ing"], 0,
         "Tracking shows where the shipment is, and the customer can read it on the phone.",
         "Theo dõi vận đơn cho biết lô hàng ở đâu, và khách xem được trên điện thoại."),
        (2, 11, "hard", "consolidation", "/kənˌsɑːlɪˈdeɪʃən/", "gom hàng",
         ["con", "sol", "i", "da", "tion"], 3,
         "Consolidation puts small orders into one container and lowers the cost of the trip.",
         "Gom hàng đưa các đơn nhỏ vào một công-ten-nơ và giảm chi phí chuyến đi."),
        (2, 12, "hard", "documentation", "/ˌdɑːkjəmɛnˈteɪʃən/", "hồ sơ giấy tờ",
         ["doc", "u", "men", "ta", "tion"], 3,
         "Complete documentation means the invoice, the packing list, and the delivery note.",
         "Hồ sơ đầy đủ gồm hóa đơn, phiếu đóng gói và phiếu giao hàng."),
    ])
    add_blanks("logistics", "LOG", [
        (5, "easy", "label", "Tờ dán ghi tên và địa chỉ.",
         "Before the truck leaves, put a ____ on every box.",
         "a + danh từ đếm được."),
        (6, "easy", "driver", "Người lái xe tải.",
         "At noon, the ____ needs the gate code.",
         "the + danh từ chỉ người."),
        (7, "easy", "pallet", "Tấm gỗ hoặc nhựa để xếp thùng.",
         "In aisle three, stack these boxes on the ____.",
         "the + danh từ số ít."),
        (8, "medium", "freight", "Hàng đang được chở đi.",
         "Tonight, this ____ leaves only if the papers are signed.",
         "this + danh từ không đếm được."),
        (9, "medium", "tracking", "Cách khách xem hàng đang ở đâu.",
         "On your phone, ____ shows the shipment location.",
         "Danh từ không đếm được làm chủ ngữ."),
        (10, "hard", "consignee", "Người được ghi tên để nhận hàng.",
         "At the desk, the ____ must show an identity card.",
         "the + danh từ chỉ người."),
        (11, "hard", "backorder", "Đơn phải gửi sau vì kho hết hàng.",
         "If the item is missing, create a ____ for the next truck.",
         "a + danh từ đếm được."),
        (12, "hard", "documentation", "Bộ giấy tờ đi cùng lô hàng.",
         "Without complete ____, customs will not release the container.",
         "tính từ + danh từ không đếm được."),
    ])
    add_talks("logistics", "LOG", [
        (5, "easy", "What must be on every box?",
         "Mỗi thùng phải có gì?",
         "Every box needs a clear label with the customer name and the address.",
         ["label", "customer", "address"]),
        (6, "easy", "The driver is at the gate. What do you tell him?",
         "Tài xế đang ở cổng. Bạn nói gì?",
         "Please wait. I will open the gate and show you the warehouse door.",
         ["wait", "gate", "warehouse"]),
        (7, "easy", "How high can the team stack a pallet?",
         "Tổ được xếp tấm kê cao đến đâu?",
         "Stack the boxes on the pallet, but do not go above the yellow line.",
         ["stack", "pallet", "line"]),
        (8, "medium", "A barcode does not match. What do you do?",
         "Mã vạch không khớp. Bạn làm gì?",
         "I stop the line, check the label, and call the supervisor before the box leaves.",
         ["barcode", "label", "stop"]),
        (9, "medium", "The customer asks where the shipment is. How do you answer?",
         "Khách hỏi lô hàng ở đâu. Bạn trả lời thế nào?",
         "Tracking shows the truck is near Da Nang, and it should arrive before five.",
         ["tracking", "truck", "arrive"]),
        (10, "medium", "What is the deadline for the last truck?",
         "Hạn của xe cuối là khi nào?",
         "The deadline is four o'clock, so the last truck must leave before three thirty.",
         ["deadline", "truck", "leave"]),
        (11, "hard", "Who may collect a shipment?",
         "Ai được nhận lô hàng?",
         "Only the consignee can collect it, and they must show an identity card.",
         ["consignee", "collect", "card"]),
        (12, "hard", "Why does a shipment need complete documentation?",
         "Vì sao lô hàng cần đủ hồ sơ?",
         "Complete documentation lets customs and the warehouse release the container without delay.",
         ["documentation", "customs", "container"]),
    ])

    # The medium act-2 word "negotiation" already exists as R2-BUS-03.
    # R2-BUS-12 above repeats that word. Replace it with a different hard word.
    for row in rows:
        if row["id"] == "R2-BUS-12":
            row["word"] = "liability"
            row["keywords"] = ["liability"]
            row["ipa"] = "/ˌlaɪəˈbɪləti/"
            row["meaning"] = "trách nhiệm pháp lý"
            row["syllableBreakdown"] = ["li", "a", "bil", "i", "ty"]
            row["stressIndex"] = 2
            row["longSentence"] = "Liability in the contract says who pays if the goods are lost on the road."
            row["longSentenceVi"] = "Trách nhiệm pháp lý trong hợp đồng nói ai phải trả nếu hàng mất trên đường."
            row["pronunciationTip"] = "Nhấn âm tiết 3 «bil». Đọc /ˌlaɪəˈbɪləti/."
    return rows


def lengthen_existing(questions: list[dict]) -> int:
    changed = 0
    for q in questions:
        if q.get("topic") not in NEW:
            continue
        if q["act"] in (1, 2) and words(q.get("longSentence") or "") < 12:
            tail = TAIL[q["topic"]]
            tail_vi = TAIL_VI[q["topic"]]
            en = q["longSentence"].rstrip(".")
            vi = (q.get("longSentenceVi") or "").rstrip(".")
            q["longSentence"] = f"{en}, {tail}."
            q["longSentenceVi"] = f"{vi}, {tail_vi}."
            changed += 1
        if q["act"] == 3:
            sentence = q.get("blankSentence") or ""
            if "," not in sentence and words(sentence) < 14:
                q["blankSentence"] = f"{OPEN[q['topic']]} {sentence[:1].lower() + sentence[1:]}"
                q["sampleAnswer"] = q["blankSentence"].replace("____", q["answer"])
                changed += 1
    return changed


def main() -> None:
    data = json.loads(BANK.read_text(encoding="utf-8"))
    changed = lengthen_existing(data["questions"])
    have = {q["id"] for q in data["questions"]}
    fresh = extra_rows()
    ids = [q["id"] for q in fresh]
    if len(ids) != len(set(ids)):
        raise SystemExit("Duplicate ids in the fill pack")
    added = [q for q in fresh if q["id"] not in have]
    data["questions"].extend(added)

    bad = []
    counts: Counter = Counter()
    for q in data["questions"]:
        if q["topic"] not in NEW:
            continue
        counts[(q["topic"], q["act"], q["level"])] += 1
        if q["act"] in (1, 2):
            if words(q["longSentence"]) < 12:
                bad.append(("short", q["id"], words(q["longSentence"])))
            syl = q["syllableBreakdown"] or []
            if q["stressIndex"] is None or not (0 <= q["stressIndex"] < len(syl)):
                bad.append(("stress", q["id"]))
            if q["word"].lower() not in q["longSentence"].lower():
                bad.append(("missing-word", q["id"], q["word"]))
        if q["act"] == 3:
            if q["blankSentence"].count("____") != 1:
                bad.append(("blank", q["id"]))
            if q["answer"] not in q["sampleAnswer"]:
                bad.append(("sample", q["id"]))
            if "," not in q["blankSentence"] and words(q["blankSentence"]) < 14 and q["level"] != "hard":
                bad.append(("long-mode", q["id"]))
        if q["act"] == 4:
            if not q["situationVi"] or not q["sampleAnswer"] or len(q["hintKeywords"] or []) < 3:
                bad.append(("talk", q["id"]))
    for topic in sorted(NEW):
        for act in (1, 2, 3, 4):
            for level in ("easy", "medium", "hard"):
                if counts[(topic, act, level)] < 4:
                    bad.append(("count", topic, act, level, counts[(topic, act, level)]))
    if bad:
        for item in bad[:40]:
            print(item)
        raise SystemExit(f"{len(bad)} problems, bank not written")

    counts_act = {1: 0, 2: 0, 3: 0, 4: 0}
    for q in data["questions"]:
        counts_act[q["act"]] += 1
    data["meta"]["totalQuestions"] = len(data["questions"])
    names = {1: "Cổng Khởi Động", 2: "Tháp Nhịp Điệu", 3: "Phòng Giải Mã", 4: "Đấu Trường Studio"}
    skills = {1: "ipa", 2: "stress", 3: "context", 4: "communication"}
    points = {1: 10, 2: 20, 3: 30, 4: 40}
    maxima = {1: 40, 2: 80, 3: 120, 4: 160}
    for act in (1, 2, 3, 4):
        data["meta"]["acts"][str(act)] = {
            "name": names[act],
            "skill": skills[act],
            "count": counts_act[act],
            "pointsPerQuestion": points[act],
            "maxPoints": maxima[act],
        }
    BANK.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Rewrote {changed} short items. Added {len(added)}. Total {data['meta']['totalQuestions']}.")


if __name__ == "__main__":
    main()
