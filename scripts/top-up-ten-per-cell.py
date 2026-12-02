# -*- coding: utf-8 -*-
"""Raise every topic to at least 10 questions for each act and level.

Safe to run again: only missing slots are filled, and existing rows stay put.
"""

from __future__ import annotations

import importlib.util
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BANK = ROOT / "src" / "data" / "speak-quest-full-bank-v3.json"
TARGET = 10

spec = importlib.util.spec_from_file_location(
    "add_field_pack", ROOT / "scripts" / "add-field-pack.py"
)
pack = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(pack)

CODES = {
    "general": "GEN",
    "family": "FAM",
    "campus": "CAM",
    "interview": "INT",
    "office": "OFF",
    "hospitality": "HOS",
    "tourism": "TOU",
    "tech": "TEC",
    "engineering": "ENG",
    "health": "HEA",
    "business": "BUS",
    "logistics": "LOG",
}

STOP = {
    "about", "after", "again", "also", "and", "before", "from", "into",
    "our", "that", "the", "them", "then", "this", "with", "your", "for",
    "one", "more", "time",
}


def entry(line: str) -> tuple:
    word, ipa, meaning, syllables, stress = [part.strip() for part in line.split("|")]
    parts = syllables.split("-")
    index = int(stress)
    if not (0 <= index < len(parts)):
        raise ValueError(f"bad stress: {line}")
    if not ipa.startswith("/"):
        ipa = f"/{ipa}/"
    return (word, ipa, meaning, parts, index)


def pool(*lines: str) -> list[tuple]:
    return [entry(line) for line in lines]


# Nouns only, so "the {word}" stays grammatical. 12 per level covers the
# largest single-act gap even after a few collisions with older rows.
VOCAB = {
    "general": {
        "easy": [],
        "medium": pool(
            "umbrella|/ˈʌmˌbrelə/|cái ô|um-brel-la|1",
            "raincoat|/ˈreɪnkoʊt/|áo mưa|rain-coat|0",
            "sidewalk|/ˈsaɪdwɔːk/|vỉa hè|side-walk|0",
            "crosswalk|/ˈkrɔːswɔːk/|vạch sang đường|cross-walk|0",
            "wallet|/ˈwɑːlɪt/|ví tiền|wal-let|0",
            "keychain|/ˈkiːtʃeɪn/|móc khóa|key-chain|0",
            "daylight|/ˈdeɪlaɪt/|ánh sáng ban ngày|day-light|0",
            "weekday|/ˈwiːkdeɪ/|ngày trong tuần|week-day|0",
            "suitcase|/ˈsuːtkeɪs/|va li|suit-case|0",
            "postcard|/ˈpoʊstkɑːrd/|bưu thiếp|post-card|0",
            "fountain|/ˈfaʊntən/|đài phun nước|foun-tain|0",
            "balcony|/ˈbælkəni/|ban công|bal-co-ny|0",
        ),
        "hard": pool(
            "pedestrian|/pəˈdestriən/|người đi bộ|pe-des-tri-an|1",
            "commuter|/kəˈmjuːtər/|người đi làm xa|com-mut-er|1",
            "timetable|/ˈtaɪmteɪbəl/|thời gian biểu|time-ta-ble|0",
            "crossroads|/ˈkrɔːsroʊdz/|ngã tư|cross-roads|0",
            "neighborhood|/ˈneɪbərhʊd/|khu phố|neigh-bor-hood|0",
            "staircase|/ˈsterkeɪs/|cầu thang|stair-case|0",
            "courtyard|/ˈkɔːrtjɑːrd/|sân trong|court-yard|0",
            "midnight|/ˈmɪdnaɪt/|nửa đêm|mid-night|0",
            "crosswalk|/ˈkrɔːswɔːk/|vạch sang đường|cross-walk|0",
            "daylight|/ˈdeɪlaɪt/|ánh sáng ban ngày|day-light|0",
            "anniversary|/ˌænɪˈvɜːrsəri/|ngày kỷ niệm|an-ni-ver-sa-ry|2",
            "appointment|/əˈpɔɪntmənt/|cuộc hẹn|ap-point-ment|1",
        ),
    },
    "family": {
        "easy": pool(
            "aunt|/ænt/|cô hoặc dì|aunt|0",
            "son|/sʌn/|con trai|son|0",
            "daughter|/ˈdɔːtər/|con gái|daugh-ter|0",
            "wife|/waɪf/|vợ|wife|0",
            "husband|/ˈhʌzbənd/|chồng|hus-band|0",
            "niece|/niːs/|cháu gái|niece|0",
            "nephew|/ˈnefjuː/|cháu trai|neph-ew|0",
            "twins|/twɪnz/|sinh đôi|twins|0",
            "grandma|/ˈɡrænmɑː/|bà|grand-ma|0",
            "grandpa|/ˈɡrænpɑː/|ông|grand-pa|0",
            "sofa|/ˈsoʊfə/|ghế sofa|so-fa|0",
            "toy|/tɔɪ/|đồ chơi|toy|0",
        ),
        "medium": pool(
            "reunion|/riˈjuːnjən/|cuộc sum họp|re-un-ion|1",
            "chore|/tʃɔːr/|việc vặt|chore|0",
            "recipe|/ˈresəpi/|công thức nấu ăn|rec-i-pe|0",
            "laundry|/ˈlɔːndri/|đồ giặt|laun-dry|0",
            "blanket|/ˈblæŋkɪt/|cái chăn|blan-ket|0",
            "pillow|/ˈpɪloʊ/|cái gối|pil-low|0",
            "neighbor|/ˈneɪbər/|hàng xóm|neigh-bor|0",
            "invitation|/ˌɪnvɪˈteɪʃən/|lời mời|in-vi-ta-tion|2",
            "argument|/ˈɑːrɡjumənt/|cuộc cãi nhau|ar-gu-ment|0",
            "allowance|/əˈlaʊəns/|tiền tiêu vặt|al-low-ance|1",
            "curfew|/ˈkɜːrfjuː/|giờ về nhà|cur-few|0",
            "heirloom|/ˈerluːm/|đồ gia truyền|heir-loom|0",
        ),
        "hard": pool(
            "upbringing|/ˈʌpbrɪŋɪŋ/|sự nuôi dạy|up-bring-ing|0",
            "heritage|/ˈherɪtɪdʒ/|di sản|her-i-tage|0",
            "ancestor|/ˈænsestər/|tổ tiên|an-ces-tor|0",
            "harmony|/ˈhɑːrməni/|sự hòa thuận|har-mo-ny|0",
            "gratitude|/ˈɡrætɪtuːd/|lòng biết ơn|grat-i-tude|0",
            "obligation|/ˌɑːblɪˈɡeɪʃən/|bổn phận|ob-li-ga-tion|2",
            "kinship|/ˈkɪnʃɪp/|quan hệ họ hàng|kin-ship|0",
            "compassion|/kəmˈpæʃən/|lòng trắc ẩn|com-pas-sion|1",
            "independence|/ˌɪndɪˈpendəns/|sự tự lập|in-de-pen-dence|2",
            "sacrifice|/ˈsækrɪfaɪs/|sự hy sinh|sac-ri-fice|0",
            "discipline|/ˈdɪsəplɪn/|kỷ luật|dis-ci-pline|0",
            "privacy|/ˈpraɪvəsi/|sự riêng tư|pri-va-cy|0",
        ),
    },
    "campus": {
        "easy": [],
        "medium": pool(
            "semester|/səˈmestər/|học kỳ|se-mes-ter|1",
            "tuition|/tuˈɪʃən/|học phí|tu-i-tion|1",
            "dormitory|/ˈdɔːrmətɔːri/|ký túc xá|dor-mi-to-ry|0",
            "cafeteria|/ˌkæfəˈtɪriə/|căng tin|caf-e-te-ri-a|2",
            "textbook|/ˈtekstbʊk/|sách giáo khoa|text-book|0",
            "seminar|/ˈsemɪnɑːr/|buổi thảo luận|sem-i-nar|0",
            "syllabus|/ˈsɪləbəs/|đề cương|syl-la-bus|0",
            "freshman|/ˈfreʃmən/|sinh viên năm nhất|fresh-man|0",
            "tutor|/ˈtuːtər/|người kèm cặp|tu-tor|0",
            "scholarship|/ˈskɑːlərʃɪp/|học bổng|schol-ar-ship|0",
            "transcript|/ˈtrænskrɪpt/|bảng điểm|tran-script|0",
            "locker|/ˈlɑːkər/|tủ đựng đồ|lock-er|0",
        ),
        "hard": pool(
            "plagiarism|/ˈpleɪdʒərɪzəm/|đạo văn|pla-gia-rism|0",
            "thesis|/ˈθiːsɪs/|luận văn|the-sis|0",
            "faculty|/ˈfækəlti/|khoa|fac-ul-ty|0",
            "enrollment|/ɪnˈroʊlmənt/|việc nhập học|en-roll-ment|1",
            "prerequisite|/ˌpriːˈrekwəzɪt/|môn tiên quyết|pre-req-ui-site|2",
            "accreditation|/əˌkredɪˈteɪʃən/|kiểm định|ac-cred-i-ta-tion|3",
            "alumni|/əˈlʌmnaɪ/|cựu sinh viên|a-lum-ni|1",
            "bibliography|/ˌbɪbliˈɑːɡrəfi/|danh mục tài liệu|bib-li-og-ra-phy|2",
            "elective|/ɪˈlektɪv/|môn tự chọn|e-lec-tive|1",
            "probation|/proʊˈbeɪʃən/|cảnh cáo học vụ|pro-ba-tion|1",
            "commencement|/kəˈmensmənt/|lễ tốt nghiệp|com-mence-ment|1",
            "registrar|/ˈredʒɪstrɑːr/|phòng đào tạo|reg-is-trar|0",
            "dean|/diːn/|trưởng khoa|dean|0",
            "valedictorian|/ˌvælɪdɪkˈtɔːriən/|thủ khoa phát biểu|val-e-dic-to-ri-an|4",
        ),
    },
    "interview": {
        "easy": pool(
            "smile|/smaɪl/|nụ cười|smile|0",
            "handshake|/ˈhændʃeɪk/|cái bắt tay|hand-shake|0",
            "outfit|/ˈaʊtfɪt/|trang phục|out-fit|0",
            "skill|/skɪl/|kỹ năng|skill|0",
            "strength|/streŋθ/|điểm mạnh|strength|0",
            "hobby|/ˈhɑːbi/|sở thích|hob-by|0",
            "greeting|/ˈɡriːtɪŋ/|lời chào|gree-ting|0",
            "uniform|/ˈjuːnɪfɔːrm/|đồng phục|u-ni-form|0",
            "portfolio|/pɔːrtˈfoʊlioʊ/|hồ sơ năng lực|port-fo-li-o|1",
            "recruiter|/rɪˈkruːtər/|nhà tuyển dụng|re-crui-ter|1",
            "benefit|/ˈbenɪfɪt/|quyền lợi|ben-e-fit|0",
            "promotion|/prəˈmoʊʃən/|sự thăng chức|pro-mo-tion|1",
        ),
        "medium": [],
        "hard": pool(
            "shortcoming|/ˈʃɔːrtkʌmɪŋ/|điểm yếu|short-com-ing|0",
            "initiative|/ɪˈnɪʃətɪv/|sáng kiến|i-ni-tia-tive|1",
            "competency|/ˈkɑːmpɪtənsi/|năng lực|com-pe-ten-cy|0",
            "achievement|/əˈtʃiːvmənt/|thành tích|a-chieve-ment|1",
            "weakness|/ˈwiːknəs/|điểm còn hạn chế|weak-ness|0",
            "leadership|/ˈliːdərʃɪp/|khả năng dẫn dắt|lead-er-ship|0",
            "stakeholder|/ˈsteɪkhoʊldər/|bên liên quan|stake-hold-er|0",
            "qualification|/ˌkwɑːlɪfɪˈkeɪʃən/|bằng cấp|qual-i-fi-ca-tion|3",
            "reference|/ˈrefrəns/|người xác nhận|ref-er-ence|0",
            "overtime|/ˈoʊvərtaɪm/|giờ làm thêm|o-ver-time|0",
            "punctuality|/ˌpʌŋktʃuˈæləti/|sự đúng giờ|punc-tu-al-i-ty|2",
            "professionalism|/prəˈfeʃənəlɪzəm/|tính chuyên nghiệp|pro-fes-sion-al-ism|1",
        ),
    },
    "office": {
        "easy": pool(
            "printer|/ˈprɪntər/|máy in|prin-ter|0",
            "stapler|/ˈsteɪplər/|cái dập ghim|sta-pler|0",
            "calendar|/ˈkælɪndər/|quyển lịch|cal-en-dar|0",
            "memo|/ˈmemoʊ/|bản ghi nhớ|mem-o|0",
            "desk|/desk/|bàn làm việc|desk|0",
            "window|/ˈwɪndoʊ/|cửa sổ|win-dow|0",
            "folder|/ˈfoʊldər/|bìa hồ sơ|fol-der|0",
            "stamp|/stæmp/|con dấu|stamp|0",
            "drawer|/drɔːr/|ngăn kéo|draw-er|0",
            "notice|/ˈnoʊtɪs/|thông báo|no-tice|0",
            "cabinet|/ˈkæbɪnət/|tủ hồ sơ|cab-i-net|0",
            "headset|/ˈhedset/|tai nghe|head-set|0",
        ),
        "medium": [],
        "hard": pool(
            "spreadsheet|/ˈspredʃiːt/|bảng tính|spread-sheet|0",
            "briefing|/ˈbriːfɪŋ/|buổi giao ban|brief-ing|0",
            "workload|/ˈwɜːrkloʊd/|khối lượng việc|work-load|0",
            "procurement|/prəˈkjʊrmənt/|mua sắm|pro-cure-ment|1",
            "compliance|/kəmˈplaɪəns/|sự tuân thủ|com-pli-ance|1",
            "reimbursement|/ˌriːɪmˈbɜːrsmənt/|khoản hoàn tiền|re-im-burse-ment|2",
            "overhead|/ˈoʊvərhed/|chi phí chung|o-ver-head|0",
            "timesheet|/ˈtaɪmʃiːt/|bảng chấm công|time-sheet|0",
            "quarterly|/ˈkwɔːrtərli/|kỳ báo cáo quý|quar-ter-ly|0",
            "delegate|/ˈdelɪɡeɪt/|người được giao việc|del-e-gate|0",
            "archive|/ˈɑːrkaɪv/|kho lưu trữ|ar-chive|0",
            "milestone|/ˈmaɪlstoʊn/|mốc công việc|mile-stone|0",
        ),
    },
    "hospitality": {
        "easy": pool(
            "towel|/ˈtaʊəl/|khăn tắm|tow-el|0",
            "keycard|/ˈkiːkɑːrd/|thẻ phòng|key-card|0",
            "waiter|/ˈweɪtər/|bồi bàn|wai-ter|0",
            "juice|/dʒuːs/|nước ép|juice|0",
            "salad|/ˈsæləd/|rau trộn|sal-ad|0",
            "spoon|/spuːn/|cái thìa|spoon|0",
            "plate|/pleɪt/|cái đĩa|plate|0",
            "napkin|/ˈnæpkɪn/|khăn ăn|nap-kin|0",
            "tray|/treɪ/|cái khay|tray|0",
            "pillow|/ˈpɪloʊ/|cái gối|pil-low|0",
            "blanket|/ˈblæŋkɪt/|cái chăn|blan-ket|0",
            "teapot|/ˈtiːpɑːt/|ấm trà|tea-pot|0",
        ),
        "medium": pool(
            "amenity|/əˈmenəti/|tiện nghi|a-men-i-ty|1",
            "concierge|/ˌkɑːnsiˈerʒ/|nhân viên hỗ trợ khách|con-cierge|1",
            "minibar|/ˈmɪnibɑːr/|tủ lạnh trong phòng|min-i-bar|0",
            "housekeeping|/ˈhaʊskiːpɪŋ/|bộ phận buồng phòng|house-keep-ing|0",
            "vacancy|/ˈveɪkənsi/|phòng trống|va-can-cy|0",
            "gratuity|/ɡrəˈtuːəti/|tiền tip|gra-tu-i-ty|1",
            "appetizer|/ˈæpɪtaɪzər/|món khai vị|ap-pe-tiz-er|0",
            "beverage|/ˈbevərɪdʒ/|đồ uống|bev-er-age|0",
            "seasoning|/ˈsiːzənɪŋ/|gia vị|sea-son-ing|0",
            "wakeup|/ˈweɪkʌp/|cuộc gọi báo thức|wake-up|0",
            "doorman|/ˈdɔːrmæn/|nhân viên cửa|door-man|0",
            "pantry|/ˈpæntri/|kho thức ăn|pan-try|0",
        ),
        "hard": pool(
            "overbooking|/ˌoʊvərˈbʊkɪŋ/|đặt quá số phòng|o-ver-book-ing|2",
            "allergen|/ˈælərdʒən/|chất gây dị ứng|al-ler-gen|0",
            "sommelier|/ˌsʌməlˈjeɪ/|chuyên gia rượu|som-mel-ier|2",
            "occupancy|/ˈɑːkjəpənsi/|công suất phòng|oc-cu-pan-cy|0",
            "upselling|/ˈʌpselɪŋ/|mời mua thêm|up-sel-ling|0",
            "indemnity|/ɪnˈdemnəti/|khoản bồi thường|in-dem-ni-ty|1",
            "banquet|/ˈbæŋkwɪt/|tiệc lớn|ban-quet|0",
            "valet|/væˈleɪ/|người giữ xe|va-let|1",
            "folio|/ˈfoʊlioʊ/|hồ sơ thanh toán|fo-li-o|0",
            "incident|/ˈɪnsɪdənt/|sự cố|in-ci-dent|0",
            "compensation|/ˌkɑːmpenˈseɪʃən/|bồi thường|com-pen-sa-tion|2",
            "turnaround|/ˈtɜːrnəraʊnd/|thời gian dọn phòng|turn-a-round|0",
            "housekeeping|/ˈhaʊskiːpɪŋ/|bộ phận buồng phòng|house-keep-ing|0",
            "concierge|/ˌkɑːnsiˈerʒ/|nhân viên hỗ trợ khách|con-cierge|1",
        ),
    },
    "tourism": {
        "easy": pool(
            "visa|/ˈviːzə/|thị thực|vi-sa|0",
            "coach|/koʊtʃ/|xe khách|coach|0",
            "guide|/ɡaɪd/|hướng dẫn viên|guide|0",
            "photo|/ˈfoʊtoʊ/|bức ảnh|pho-to|0",
            "island|/ˈaɪlənd/|hòn đảo|is-land|0",
            "temple|/ˈtempəl/|ngôi đền|tem-ple|0",
            "river|/ˈrɪvər/|con sông|riv-er|0",
            "mountain|/ˈmaʊntən/|ngọn núi|moun-tain|0",
            "sunrise|/ˈsʌnraɪz/|bình minh|sun-rise|0",
            "sunset|/ˈsʌnset/|hoàng hôn|sun-set|0",
            "village|/ˈvɪlɪdʒ/|ngôi làng|vil-lage|0",
            "ferry|/ˈferi/|chuyến phà|fer-ry|0",
        ),
        "medium": pool(
            "backpacker|/ˈbækpækər/|khách ba lô|back-pack-er|0",
            "viewpoint|/ˈvjuːpɔɪnt/|điểm ngắm cảnh|view-point|0",
            "currency|/ˈkɜːrənsi/|tiền tệ|cur-ren-cy|0",
            "embassy|/ˈembəsi/|đại sứ quán|em-bas-sy|0",
            "platform|/ˈplætfɔːrm/|sân ga|plat-form|0",
            "carriage|/ˈkærɪdʒ/|toa tàu|car-riage|0",
            "hostel|/ˈhɑːstəl/|nhà nghỉ giá rẻ|hos-tel|0",
            "landmark|/ˈlændmɑːrk/|địa danh|land-mark|0",
            "handicraft|/ˈhændikræft/|hàng thủ công|hand-i-craft|0",
            "steward|/ˈstuːərd/|tiếp viên|stew-ard|0",
            "carousel|/ˈkerəsɛl/|băng chuyền hành lý|car-ou-sel|0",
            "delay|/dɪˈleɪ/|sự chậm chuyến|de-lay|1",
        ),
        "hard": pool(
            "ecotourism|/ˈiːkoʊtʊrɪzəm/|du lịch sinh thái|e-co-tour-ism|0",
            "sustainability|/səˌsteɪnəˈbɪləti/|tính bền vững|sus-tain-a-bil-i-ty|3",
            "immigration|/ˌɪmɪˈɡreɪʃən/|xuất nhập cảnh|im-mi-gra-tion|2",
            "layover|/ˈleɪoʊvər/|thời gian nối chuyến|lay-o-ver|0",
            "jetlag|/ˈdʒetlæɡ/|lệch múi giờ|jet-lag|0",
            "preservation|/ˌprezərˈveɪʃən/|sự bảo tồn|pres-er-va-tion|2",
            "authenticity|/ˌɔːθenˈtɪsəti/|tính chân thực|au-then-tic-i-ty|2",
            "declaration|/ˌdekləˈreɪʃən/|tờ khai|dec-la-ra-tion|2",
            "refundable|/rɪˈfʌndəbəl/|vé được hoàn tiền|re-fund-a-ble|1",
            "heritage|/ˈherɪtɪdʒ/|di sản|her-i-tage|0",
            "itinerary|/aɪˈtɪnəreri/|lịch trình|i-tin-er-ar-y|1",
            "excursion|/ɪkˈskɜːrʒən/|chuyến tham quan|ex-cur-sion|1",
        ),
    },
    "tech": {
        "easy": pool(
            "mouse|/maʊs/|chuột máy tính|mouse|0",
            "screen|/skriːn/|màn hình|screen|0",
            "click|/klɪk/|cú nhấp|click|0",
            "icon|/ˈaɪkɑːn/|biểu tượng|i-con|0",
            "charger|/ˈtʃɑːrdʒər/|cục sạc|char-ger|0",
            "tablet|/ˈtæblət/|máy tính bảng|tab-let|0",
            "wifi|/ˈwaɪfaɪ/|mạng không dây|wi-fi|0",
            "speaker|/ˈspiːkər/|cái loa|speak-er|0",
            "browser|/ˈbraʊzər/|trình duyệt|brows-er|0",
            "router|/ˈraʊtər/|bộ phát mạng|rou-ter|0",
            "monitor|/ˈmɑːnɪtər/|màn hình máy tính|mon-i-tor|0",
            "keyboard|/ˈkiːbɔːrd/|bàn phím|key-board|0",
        ),
        "medium": pool(
            "software|/ˈsɔːftwer/|phần mềm|soft-ware|0",
            "update|/ˈʌpdeɪt/|bản cập nhật|up-date|0",
            "network|/ˈnetwɜːrk/|mạng máy tính|net-work|0",
            "server|/ˈsɜːrvər/|máy chủ|serv-er|0",
            "username|/ˈjuːzərneɪm/|tên đăng nhập|us-er-name|0",
            "router|/ˈraʊtər/|bộ phát mạng|rou-ter|0",
            "monitor|/ˈmɑːnɪtər/|màn hình máy tính|mon-i-tor|0",
            "browser|/ˈbraʊzər/|trình duyệt|brows-er|0",
            "tablet|/ˈtæblət/|máy tính bảng|tab-let|0",
            "charger|/ˈtʃɑːrdʒər/|cục sạc|char-ger|0",
            "speaker|/ˈspiːkər/|cái loa|speak-er|0",
            "icon|/ˈaɪkɑːn/|biểu tượng|i-con|0",
        ),
        "hard": pool(
            "encryption|/ɪnˈkrɪpʃən/|mã hóa|en-cryp-tion|1",
            "bandwidth|/ˈbændwɪdθ/|băng thông|band-width|0",
            "firmware|/ˈfɜːrmwer/|phần mềm nhúng|firm-ware|0",
            "latency|/ˈleɪtənsi/|độ trễ|la-ten-cy|0",
            "repository|/rɪˈpɑːzɪtɔːri/|kho mã nguồn|re-pos-i-to-ry|1",
            "credential|/krɪˈdenʃəl/|thông tin đăng nhập|cre-den-tial|1",
            "scalability|/ˌskeɪləˈbɪləti/|khả năng mở rộng|sca-la-bil-i-ty|2",
            "uptime|/ˈʌptaɪm/|thời gian hoạt động|up-time|0",
            "protocol|/ˈproʊtəkɔːl/|giao thức|pro-to-col|0",
            "vulnerability|/ˌvʌlnərəˈbɪləti/|lỗ hổng|vul-ner-a-bil-i-ty|3",
            "debugging|/ˌdiːˈbʌɡɪŋ/|việc gỡ lỗi|de-bug-ging|1",
            "firewall|/ˈfaɪərwɔːl/|tường lửa|fire-wall|0",
        ),
    },
    "engineering": {
        "easy": pool(
            "bolt|/boʊlt/|bu lông|bolt|0",
            "screw|/skruː/|đinh vít|screw|0",
            "drill|/drɪl/|máy khoan|drill|0",
            "pump|/pʌmp/|máy bơm|pump|0",
            "valve|/vælv/|cái van|valve|0",
            "pipe|/paɪp/|ống dẫn|pipe|0",
            "wire|/waɪər/|dây điện|wire|0",
            "switch|/swɪtʃ/|công tắc|switch|0",
            "lamp|/læmp/|bóng đèn|lamp|0",
            "gear|/ɡɪr/|bánh răng|gear|0",
            "lever|/ˈlevər/|cần gạt|lev-er|0",
            "bearing|/ˈberɪŋ/|vòng bi|bear-ing|0",
        ),
        "medium": pool(
            "compressor|/kəmˈpresər/|máy nén|com-pres-sor|1",
            "generator|/ˈdʒenəreɪtər/|máy phát điện|gen-er-a-tor|0",
            "sensor|/ˈsensər/|cảm biến|sen-sor|0",
            "actuator|/ˈæktʃueɪtər/|bộ chấp hành|ac-tu-a-tor|0",
            "coolant|/ˈkuːlənt/|dung dịch làm mát|coo-lant|0",
            "lubricant|/ˈluːbrɪkənt/|dầu bôi trơn|lu-bri-cant|0",
            "chassis|/ˈʃæsi/|khung gầm|chas-sis|0",
            "torque|/tɔːrk/|mô-men xoắn|torque|0",
            "pressure|/ˈpreʃər/|áp suất|pres-sure|0",
            "diagram|/ˈdaɪəɡræm/|sơ đồ|di-a-gram|0",
            "manual|/ˈmænjuəl/|sách hướng dẫn|man-u-al|0",
            "bearing|/ˈberɪŋ/|vòng bi|bear-ing|0",
        ),
        "hard": pool(
            "clearance|/ˈklɪrəns/|khe hở kỹ thuật|clear-ance|0",
            "fatigue|/fəˈtiːɡ/|mỏi vật liệu|fa-tigue|1",
            "corrosion|/kəˈroʊʒən/|sự ăn mòn|cor-ro-sion|1",
            "redundancy|/rɪˈdʌndənsi/|phương án dự phòng|re-dun-dan-cy|1",
            "vibration|/vaɪˈbreɪʃən/|độ rung|vi-bra-tion|1",
            "alignment|/əˈlaɪnmənt/|độ đồng trục|a-lign-ment|1",
            "insulation|/ˌɪnsəˈleɪʃən/|lớp cách điện|in-su-la-tion|2",
            "conductivity|/ˌkɑːndʌkˈtɪvəti/|độ dẫn|con-duc-tiv-i-ty|2",
            "schematic|/skɪˈmætɪk/|sơ đồ nguyên lý|sche-mat-ic|1",
            "troubleshooting|/ˈtrʌblʃuːtɪŋ/|khắc phục sự cố|trou-ble-shoot-ing|0",
            "workmanship|/ˈwɜːrkmənʃɪp/|tay nghề|work-man-ship|0",
            "tolerance|/ˈtɑːlərəns/|dung sai|tol-er-ance|0",
        ),
    },
    "health": {
        "easy": pool(
            "pill|/pɪl/|viên thuốc|pill|0",
            "pain|/peɪn/|cơn đau|pain|0",
            "throat|/θroʊt/|cổ họng|throat|0",
            "stomach|/ˈstʌmək/|dạ dày|stom-ach|0",
            "sleep|/sliːp/|giấc ngủ|sleep|0",
            "mask|/mæsk/|khẩu trang|mask|0",
            "soap|/soʊp/|xà phòng|soap|0",
            "ice|/aɪs/|túi đá lạnh|ice|0",
            "cream|/kriːm/|thuốc mỡ|cream|0",
            "pharmacy|/ˈfɑːrməsi/|nhà thuốc|phar-ma-cy|0",
            "wheelchair|/ˈwiːltʃer/|xe lăn|wheel-chair|0",
            "vitamin|/ˈvaɪtəmɪn/|vitamin|vi-ta-min|0",
        ),
        "medium": pool(
            "syringe|/sɪˈrɪndʒ/|ống tiêm|sy-ringe|1",
            "ointment|/ˈɔɪntmənt/|thuốc mỡ|oint-ment|0",
            "dizziness|/ˈdɪzinəs/|chứng chóng mặt|diz-zi-ness|0",
            "nausea|/ˈnɔːziə/|buồn nôn|nau-se-a|0",
            "fracture|/ˈfræktʃər/|chỗ gãy xương|frac-ture|0",
            "stretcher|/ˈstretʃər/|cái cáng|stretch-er|0",
            "antibiotic|/ˌæntibaɪˈɑːtɪk/|thuốc kháng sinh|an-ti-bi-ot-ic|3",
            "therapy|/ˈθerəpi/|liệu pháp|ther-a-py|0",
            "checkup|/ˈtʃekʌp/|lần khám định kỳ|check-up|0",
            "pharmacy|/ˈfɑːrməsi/|nhà thuốc|phar-ma-cy|0",
            "wheelchair|/ˈwiːltʃer/|xe lăn|wheel-chair|0",
            "vitamin|/ˈvaɪtəmɪn/|vitamin|vi-ta-min|0",
        ),
        "hard": pool(
            "prognosis|/prɑːɡˈnoʊsɪs/|tiên lượng|prog-no-sis|1",
            "rehabilitation|/ˌriːəˌbɪlɪˈteɪʃən/|phục hồi chức năng|re-ha-bil-i-ta-tion|4",
            "contagion|/kənˈteɪdʒən/|sự lây nhiễm|con-ta-gion|1",
            "sterilization|/ˌsterələˈzeɪʃən/|việc tiệt trùng|ster-i-li-za-tion|3",
            "anesthesia|/ˌænəsˈθiːʒə/|gây mê|an-es-the-sia|2",
            "dosage|/ˈdoʊsɪdʒ/|liều dùng|dos-age|0",
            "immunity|/ɪˈmjuːnəti/|miễn dịch|im-mu-ni-ty|1",
            "quarantine|/ˈkwɔːrəntiːn/|cách ly|quar-an-tine|0",
            "triage|/ˈtriːɑːʒ/|phân loại cấp cứu|tri-age|0",
            "referral|/rɪˈfɜːrəl/|giấy chuyển viện|re-fer-ral|1",
            "outbreak|/ˈaʊtbreɪk/|ổ dịch|out-break|0",
            "sanitation|/ˌsænɪˈteɪʃən/|vệ sinh môi trường|san-i-ta-tion|2",
        ),
    },
    "business": {
        "easy": pool(
            "shop|/ʃɑːp/|cửa hàng|shop|0",
            "buyer|/ˈbaɪər/|người mua|buy-er|0",
            "seller|/ˈselər/|người bán|sel-ler|0",
            "cash|/kæʃ/|tiền mặt|cash|0",
            "coin|/kɔɪn/|đồng xu|coin|0",
            "brand|/brænd/|thương hiệu|brand|0",
            "deal|/diːl/|thỏa thuận|deal|0",
            "bill|/bɪl/|hóa đơn|bill|0",
            "tax|/tæks/|khoản thuế|tax|0",
            "loan|/loʊn/|khoản vay|loan|0",
            "catalog|/ˈkætəlɔːɡ/|quyển danh mục|cat-a-log|0",
            "warranty|/ˈwɔːrənti/|phiếu bảo hành|war-ran-ty|0",
        ),
        "medium": pool(
            "margin|/ˈmɑːrdʒɪn/|biên lợi nhuận|mar-gin|0",
            "forecast|/ˈfɔːrkæst/|bản dự báo|fore-cast|0",
            "campaign|/kæmˈpeɪn/|chiến dịch|cam-paign|1",
            "competitor|/kəmˈpetɪtər/|đối thủ|com-pet-i-tor|1",
            "turnover|/ˈtɜːrnoʊvər/|vòng quay doanh thu|turn-o-ver|0",
            "breakeven|/ˈbreɪkiːvən/|điểm hòa vốn|break-e-ven|0",
            "dividend|/ˈdɪvɪdend/|cổ tức|div-i-dend|0",
            "stakeholder|/ˈsteɪkhoʊldər/|bên liên quan|stake-hold-er|0",
            "catalog|/ˈkætəlɔːɡ/|quyển danh mục|cat-a-log|0",
            "warranty|/ˈwɔːrənti/|phiếu bảo hành|war-ran-ty|0",
            "brand|/brænd/|thương hiệu|brand|0",
            "loan|/loʊn/|khoản vay|loan|0",
        ),
        "hard": pool(
            "acquisition|/ˌækwɪˈzɪʃən/|thương vụ thâu tóm|ac-qui-si-tion|2",
            "liquidation|/ˌlɪkwɪˈdeɪʃən/|việc thanh lý|liq-ui-da-tion|2",
            "depreciation|/dɪˌpriːʃiˈeɪʃən/|khấu hao|de-pre-ci-a-tion|3",
            "collateral|/kəˈlætərəl/|tài sản thế chấp|col-lat-er-al|1",
            "franchise|/ˈfræntʃaɪz/|quyền nhượng quyền|fran-chise|0",
            "audit|/ˈɔːdɪt/|cuộc kiểm toán|au-dit|0",
            "solvency|/ˈsɑːlvənsi/|khả năng thanh toán|sol-ven-cy|0",
            "bankruptcy|/ˈbæŋkrʌptsi/|phá sản|bank-rupt-cy|0",
            "arbitration|/ˌɑːrbɪˈtreɪʃən/|trọng tài|ar-bi-tra-tion|2",
            "merger|/ˈmɜːrdʒər/|sáp nhập|mer-ger|0",
            "overhead|/ˈoʊvərhed/|chi phí chung|o-ver-head|0",
            "compliance|/kəmˈplaɪəns/|sự tuân thủ|com-pli-ance|1",
        ),
    },
    "logistics": {
        "easy": pool(
            "box|/bɑːks/|thùng hàng|box|0",
            "crate|/kreɪt/|thùng gỗ|crate|0",
            "shelf|/ʃelf/|kệ hàng|shelf|0",
            "dock|/dɑːk/|bến xếp hàng|dock|0",
            "route|/ruːt/|tuyến đường|route|0",
            "parcel|/ˈpɑːrsəl/|bưu kiện|par-cel|0",
            "tape|/teɪp/|băng dính|tape|0",
            "scale|/skeɪl/|cái cân|scale|0",
            "ramp|/ræmp/|đường dốc|ramp|0",
            "van|/væn/|xe tải nhỏ|van|0",
            "load|/loʊd/|kiện hàng|load|0",
            "depot|/ˈdiːpoʊ/|kho trung chuyển|de-pot|0",
        ),
        "medium": pool(
            "waybill|/ˈweɪbɪl/|vận đơn|way-bill|0",
            "manifest|/ˈmænɪfest/|bản kê hàng|man-i-fest|0",
            "dispatch|/dɪˈspætʃ/|lệnh điều xe|dis-patch|1",
            "courier|/ˈkʊriər/|nhân viên chuyển phát|cou-ri-er|0",
            "hub|/hʌb/|trung tâm trung chuyển|hub|0",
            "aisle|/aɪl/|lối đi trong kho|aisle|0",
            "trailer|/ˈtreɪlər/|rơ-moóc|trai-ler|0",
            "routing|/ˈruːtɪŋ/|việc định tuyến|rou-ting|0",
            "depot|/ˈdiːpoʊ/|kho trung chuyển|de-pot|0",
            "parcel|/ˈpɑːrsəl/|bưu kiện|par-cel|0",
            "crate|/kreɪt/|thùng gỗ|crate|0",
            "ramp|/ræmp/|đường dốc|ramp|0",
        ),
        "hard": pool(
            "demurrage|/dɪˈmɜːrɪdʒ/|phí lưu container|de-mur-rage|1",
            "transshipment|/trænsˈʃɪpmənt/|trung chuyển tàu|trans-ship-ment|1",
            "incoterm|/ˈɪŋkoʊtɜːrm/|điều khoản giao hàng|in-co-term|0",
            "consignment|/kənˈsaɪnmənt/|lô hàng gửi|con-sign-ment|1",
            "warehousing|/ˈwerhaʊzɪŋ/|nghiệp vụ kho|ware-hous-ing|0",
            "crossdock|/ˈkrɔːsdɑːk/|xếp dỡ thẳng|cross-dock|0",
            "leadtime|/ˈliːdtaɪm/|thời gian chờ hàng|lead-time|0",
            "stockout|/ˈstɑːkaʊt/|tình trạng hết hàng|stock-out|0",
            "traceability|/ˌtreɪsəˈbɪləti/|khả năng truy xuất|tra-cea-bil-i-ty|2",
            "palletization|/ˌpælətəˈzeɪʃən/|việc xếp pallet|pal-let-i-za-tion|3",
            "throughput|/ˈθruːpʊt/|năng suất luân chuyển|through-put|0",
            "bottleneck|/ˈbɑːtəlnek/|nút thắt hàng|bot-tle-neck|0",
        ),
    },
}

FRAMES = {
    "general": [
        ("Every morning in the city we pass the {w}, and the class repeats that word slowly together.",
         "Mỗi sáng trong thành phố chúng tôi đi qua {m}, và cả lớp nhắc lại từ đó chậm rãi."),
        ("On a weekday the class talks about the {w}, and everyone says the full sentence clearly.",
         "Một ngày trong tuần cả lớp nói về {m}, và mọi người đọc trọn câu thật rõ."),
        ("After breakfast we describe the {w}, and the students repeat the sound slowly again.",
         "Sau bữa sáng chúng tôi mô tả {m}, và sinh viên nhắc lại âm chậm thêm lần nữa."),
        ("Before leaving home I name the {w}, and my classmate repeats the word slowly with me.",
         "Trước khi ra khỏi nhà tôi nói {m}, và bạn học nhắc lại từ đó chậm cùng tôi."),
    ],
    "family": [
        ("Every evening our family talks about the {w}, and the children repeat it slowly after dinner.",
         "Mỗi tối gia đình nói về {m}, và các em nhắc lại chậm sau bữa tối."),
        ("On Sunday our family practices the {w}, and everyone says the sound clearly at home.",
         "Chủ nhật gia đình luyện {m}, và mọi người đọc âm thật rõ ở nhà."),
        ("Before bedtime the family repeats the {w}, and the youngest child says it slowly again.",
         "Trước giờ ngủ cả nhà nhắc lại {m}, và em nhỏ nhất nói chậm thêm một lần."),
        ("After lunch our family uses the {w}, and we all say the full sentence together.",
         "Sau bữa trưa gia đình dùng {m}, và cả nhà nói trọn câu cùng nhau."),
    ],
    "campus": [
        ("On campus the lecturer explains the {w}, and the students repeat it slowly after class.",
         "Ở trường giảng viên giải thích {m}, và sinh viên nhắc lại chậm sau giờ học."),
        ("Before the lesson the class practices the {w}, and everyone says the full sentence clearly.",
         "Trước buổi học cả lớp luyện {m}, và mọi người đọc trọn câu thật rõ."),
        ("After the seminar we review the {w}, and the tutor asks the group to repeat it slowly.",
         "Sau buổi thảo luận chúng tôi ôn {m}, và người kèm cặp bảo nhóm nhắc lại chậm."),
        ("In the library the students say the {w}, and they repeat the sound slowly together.",
         "Trong thư viện sinh viên nói {m}, và họ nhắc lại âm chậm cùng nhau."),
    ],
    "interview": [
        ("In the interview the candidate explains the {w}, and the manager asks to hear it slowly again.",
         "Trong buổi phỏng vấn ứng viên giải thích {m}, và quản lý xin nghe lại chậm."),
        ("Before the meeting I practice the {w}, and I say the full sentence clearly out loud.",
         "Trước buổi gặp tôi luyện {m}, và tôi đọc trọn câu thật rõ."),
        ("At the start the recruiter mentions the {w}, and the candidate repeats it slowly and calmly.",
         "Lúc bắt đầu nhà tuyển dụng nhắc {m}, và ứng viên nhắc lại chậm rãi."),
        ("After the greeting we discuss the {w}, and everyone keeps the sentence clear and complete.",
         "Sau lời chào chúng tôi bàn về {m}, và mọi người giữ câu rõ và trọn vẹn."),
    ],
    "office": [
        ("In the office the manager explains the {w}, and the team repeats it slowly in the meeting.",
         "Ở văn phòng quản lý giải thích {m}, và cả nhóm nhắc lại chậm trong cuộc họp."),
        ("Before lunch the staff practices the {w}, and everyone says the full sentence clearly.",
         "Trước bữa trưa nhân viên luyện {m}, và mọi người đọc trọn câu thật rõ."),
        ("After the briefing we review the {w}, and the colleague repeats the sound slowly again.",
         "Sau buổi giao ban chúng tôi ôn {m}, và đồng nghiệp nhắc lại âm chậm thêm lần nữa."),
        ("On Monday morning the team uses the {w}, and we all say it slowly together at the desk.",
         "Sáng thứ Hai cả nhóm dùng {m}, và chúng tôi cùng nói chậm ở bàn làm việc."),
    ],
    "hospitality": [
        ("At the hotel the receptionist explains the {w}, and the guest repeats it slowly at the desk.",
         "Ở khách sạn lễ tân giải thích {m}, và khách nhắc lại chậm tại quầy."),
        ("Before dinner the waiter names the {w}, and the guest says the full sentence clearly.",
         "Trước bữa tối bồi bàn nói {m}, và khách đọc trọn câu thật rõ."),
        ("After check-in we practice the {w}, and the staff repeats the sound slowly for the guest.",
         "Sau khi nhận phòng chúng tôi luyện {m}, và nhân viên nhắc lại âm chậm cho khách."),
        ("In the lobby the team uses the {w}, and everyone says it slowly so the guest can hear.",
         "Ở sảnh cả nhóm dùng {m}, và mọi người nói chậm để khách nghe được."),
    ],
    "tourism": [
        ("On this tour the guide explains the {w}, and every visitor repeats it slowly by the bus.",
         "Trong chuyến đi hướng dẫn viên giải thích {m}, và du khách nhắc lại chậm cạnh xe."),
        ("Before departure we practice the {w}, and the group says the full sentence clearly.",
         "Trước giờ khởi hành chúng tôi luyện {m}, và cả nhóm đọc trọn câu thật rõ."),
        ("After the visit the guide reviews the {w}, and the visitors repeat the sound slowly again.",
         "Sau chuyến tham quan hướng dẫn viên ôn {m}, và du khách nhắc lại âm chậm."),
        ("At the station the group uses the {w}, and everyone says it slowly for the new visitors.",
         "Ở nhà ga cả nhóm dùng {m}, và mọi người nói chậm cho du khách mới."),
    ],
    "tech": [
        ("In the lab the student explains the {w}, and the class repeats it slowly at the computer.",
         "Trong phòng lab sinh viên giải thích {m}, và cả lớp nhắc lại chậm trước máy tính."),
        ("Before the task we practice the {w}, and everyone says the full sentence clearly.",
         "Trước bài thực hành chúng tôi luyện {m}, và mọi người đọc trọn câu thật rõ."),
        ("After the update the team reviews the {w}, and the tutor asks us to repeat it slowly.",
         "Sau bản cập nhật cả nhóm ôn {m}, và người hướng dẫn bảo nhắc lại chậm."),
        ("On the screen the class reads the {w}, and we all say the sound slowly together.",
         "Trên màn hình cả lớp đọc {m}, và chúng tôi cùng nói âm đó chậm rãi."),
    ],
    "engineering": [
        ("In the workshop the technician checks the {w}, and the team repeats the word slowly before work.",
         "Trong xưởng kỹ thuật viên kiểm tra {m}, và cả tổ nhắc lại từ đó chậm trước ca."),
        ("Before the repair we name the {w}, and everyone says the full sentence clearly.",
         "Trước lúc sửa chúng tôi nói {m}, và mọi người đọc trọn câu thật rõ."),
        ("After the inspection the team reviews the {w}, and the leader asks us to repeat it slowly.",
         "Sau buổi kiểm tra cả tổ ôn {m}, và tổ trưởng bảo nhắc lại chậm."),
        ("On the bench the students practice the {w}, and they say the sound slowly together.",
         "Trên bàn thực hành sinh viên luyện {m}, và họ nói âm đó chậm cùng nhau."),
    ],
    "health": [
        ("At the clinic the nurse explains the {w}, and the patient repeats it slowly and clearly.",
         "Ở phòng khám điều dưỡng giải thích {m}, và bệnh nhân nhắc lại chậm và rõ."),
        ("Before the checkup we practice the {w}, and everyone says the full sentence clearly.",
         "Trước lần khám chúng tôi luyện {m}, và mọi người đọc trọn câu thật rõ."),
        ("After the visit the nurse reviews the {w}, and the patient says it slowly one more time.",
         "Sau lần khám điều dưỡng ôn {m}, và bệnh nhân nói chậm thêm một lần."),
        ("In the waiting room the class uses the {w}, and we all repeat the sound slowly together.",
         "Ở phòng chờ cả lớp dùng {m}, và chúng tôi cùng nhắc lại âm chậm."),
    ],
    "business": [
        ("At the counter the cashier explains the {w}, and the customer repeats it slowly and clearly.",
         "Tại quầy thu ngân giải thích {m}, và khách nhắc lại chậm và rõ."),
        ("Before the sale we practice the {w}, and everyone says the full sentence clearly.",
         "Trước lúc bán chúng tôi luyện {m}, và mọi người đọc trọn câu thật rõ."),
        ("After the meeting the team reviews the {w}, and the manager asks us to repeat it slowly.",
         "Sau cuộc họp cả nhóm ôn {m}, và quản lý bảo nhắc lại chậm."),
        ("In the shop the staff uses the {w}, and we all say the sound slowly for the customer.",
         "Trong cửa hàng nhân viên dùng {m}, và chúng tôi nói âm đó chậm cho khách."),
    ],
    "logistics": [
        ("At the warehouse the driver checks the {w}, and the team repeats the word slowly before leaving.",
         "Ở kho tài xế kiểm tra {m}, và cả tổ nhắc lại từ đó chậm trước khi đi."),
        ("Before loading we practice the {w}, and everyone says the full sentence clearly.",
         "Trước lúc xếp hàng chúng tôi luyện {m}, và mọi người đọc trọn câu thật rõ."),
        ("After the count the team reviews the {w}, and the leader asks us to repeat it slowly.",
         "Sau lúc đếm cả tổ ôn {m}, và tổ trưởng bảo nhắc lại chậm."),
        ("On the dock the workers use the {w}, and they say the sound slowly together.",
         "Trên bến công nhân dùng {m}, và họ nói âm đó chậm cùng nhau."),
    ],
}

BLANKS = {
    "general": [
        "In the city, we say ____ slowly when the class walks together in the morning.",
        "Before class, everyone repeats ____ clearly so the sentence is easy to hear.",
        "After breakfast, the students practice ____ and say the full sentence again.",
        "On the way home, I use ____ and my classmate repeats it slowly with me.",
    ],
    "family": [
        "At home, everyone repeats ____ slowly after the family finishes dinner.",
        "Before bedtime, the children say ____ clearly for the whole family.",
        "On Sunday, our family uses ____ when we talk together at the table.",
        "After breakfast, I practice ____ with my family in the living room.",
    ],
    "campus": [
        "On campus, the class repeats ____ slowly before the lecturer starts the lesson.",
        "In the library, students say ____ clearly and then read the full sentence.",
        "After the seminar, the tutor asks everyone to repeat ____ one more time.",
        "Before the exam, we practice ____ and say it slowly together in class.",
    ],
    "interview": [
        "In the interview, the candidate says ____ slowly so the manager can hear it.",
        "Before the meeting, I practice ____ and say the full sentence clearly.",
        "After the greeting, we use ____ and repeat it calmly for the recruiter.",
        "At the desk, the recruiter asks the candidate to say ____ one more time.",
    ],
    "office": [
        "In the office, the team repeats ____ slowly at the start of the meeting.",
        "Before lunch, the staff says ____ clearly and keeps the sentence complete.",
        "After the briefing, we practice ____ and repeat the sound together.",
        "On Monday, the manager asks the team to use ____ in one full sentence.",
    ],
    "hospitality": [
        "At the desk, the receptionist says ____ slowly so the guest can repeat it.",
        "Before dinner, the waiter uses ____ and says the full sentence clearly.",
        "After check-in, the staff practices ____ with the guest in the lobby.",
        "In the restaurant, everyone repeats ____ calmly before the order starts.",
    ],
    "tourism": [
        "On the tour, the guide says ____ slowly before the visitors leave the bus.",
        "Before departure, the group repeats ____ and keeps the sentence complete.",
        "After the visit, everyone practices ____ together near the meeting point.",
        "At the station, the guide asks the visitors to say ____ one more time.",
    ],
    "tech": [
        "In the lab, the class says ____ slowly before opening the computer.",
        "Before the task, everyone repeats ____ and reads the full sentence clearly.",
        "After the update, the tutor asks the group to practice ____ again.",
        "On the screen, we use ____ and say it slowly so the class can hear.",
    ],
    "engineering": [
        "In the workshop, the team says ____ slowly before the machine is switched on.",
        "Before the repair, everyone repeats ____ and keeps the sentence complete.",
        "After the inspection, the leader asks the group to practice ____ again.",
        "On the bench, the students use ____ and say the sound slowly together.",
    ],
    "health": [
        "At the clinic, the nurse says ____ slowly before the patient leaves the room.",
        "Before the checkup, everyone repeats ____ and keeps the sentence clear.",
        "After the visit, the patient practices ____ one more time with the nurse.",
        "In the waiting room, the class uses ____ and says it slowly together.",
    ],
    "business": [
        "At the counter, the cashier says ____ slowly before the customer pays.",
        "Before the sale, everyone repeats ____ and keeps the sentence complete.",
        "After the meeting, the team practices ____ one more time with the manager.",
        "In the shop, the staff uses ____ and says it slowly for the customer.",
    ],
    "logistics": [
        "At the warehouse, the driver says ____ slowly before the truck leaves the dock.",
        "Before loading, everyone repeats ____ and keeps the sentence complete.",
        "After the count, the leader asks the team to practice ____ one more time.",
        "On the dock, the workers use ____ and say the sound slowly together.",
    ],
}

SITUATIONS = {
    "general": ("How would you use this word in daily life?", "Bạn dùng từ này trong đời sống hằng ngày thế nào?"),
    "family": ("How would your family use this word at home?", "Gia đình bạn dùng từ này ở nhà thế nào?"),
    "campus": ("How would you use this word on campus?", "Bạn dùng từ này ở trường thế nào?"),
    "interview": ("How would you use this word in an interview?", "Bạn dùng từ này trong buổi phỏng vấn thế nào?"),
    "office": ("How would you use this word in the office?", "Bạn dùng từ này ở văn phòng thế nào?"),
    "hospitality": ("How would you use this word with a guest?", "Bạn dùng từ này khi nói với khách thế nào?"),
    "tourism": ("How would you use this word on a tour?", "Bạn dùng từ này trong chuyến du lịch thế nào?"),
    "tech": ("How would you use this word in the computer lab?", "Bạn dùng từ này trong phòng máy thế nào?"),
    "engineering": ("How would you use this word in the workshop?", "Bạn dùng từ này trong xưởng thế nào?"),
    "health": ("How would you use this word at the clinic?", "Bạn dùng từ này ở phòng khám thế nào?"),
    "business": ("How would you use this word with a customer?", "Bạn dùng từ này khi nói với khách hàng thế nào?"),
    "logistics": ("How would you use this word at the warehouse?", "Bạn dùng từ này ở kho thế nào?"),
}


def word_count(text: str) -> int:
    return len(re.findall(r"[A-Za-z0-9']+|____", text))


def contains_word(text: str, word: str) -> bool:
    return re.search(rf"\b{re.escape(word)}\b", text, flags=re.IGNORECASE) is not None


def hint_words(word: str, sentence: str) -> list[str]:
    tokens = re.findall(r"[A-Za-z']+", sentence.lower())
    extra: list[str] = []
    for token in tokens:
        if token == word.lower() or token in STOP or len(token) < 3:
            continue
        if token not in extra:
            extra.append(token)
        if len(extra) == 2:
            break
    if len(extra) < 2:
        raise ValueError(f"not enough hints for {word}: {sentence}")
    return [word.lower(), extra[0], extra[1]]


def next_number(act: int, code: str, ids: set[str]) -> int:
    prefix = f"R{act}-{code}-"
    number = 1
    while f"{prefix}{number:02d}" in ids:
        number += 1
    return number


def main() -> None:
    data = json.loads(BANK.read_text(encoding="utf-8"))
    questions = data["questions"]
    ids = {q["id"] for q in questions}
    used: dict[tuple[str, int], set[str]] = defaultdict(set)
    for question in questions:
        target = (question.get("word") or question.get("answer") or "").strip().lower()
        if target:
            used[(question["topic"], question["act"])].add(target)

    added = []
    for topic, code in CODES.items():
        for act in (1, 2, 3, 4):
            for level in ("easy", "medium", "hard"):
                have = sum(
                    1
                    for question in questions
                    if question["topic"] == topic
                    and question["act"] == act
                    and question["level"] == level
                )
                need = TARGET - have
                if need <= 0:
                    continue
                choices = [
                    item
                    for item in VOCAB[topic][level]
                    if item[0].lower() not in used[(topic, act)]
                ]
                # A word may already appear in this act. Fall back to any
                # unused word of this topic before giving up.
                if len(choices) < need:
                    spare = [
                        item
                        for item in VOCAB[topic]["easy"]
                        + VOCAB[topic]["medium"]
                        + VOCAB[topic]["hard"]
                        if item[0].lower() not in used[(topic, act)]
                        and item not in choices
                    ]
                    choices.extend(spare)
                if len(choices) < need:
                    raise SystemExit(
                        f"Thiếu từ cho {topic} màn {act} mức {level}: có {len(choices)}, cần {need}"
                    )
                for index in range(need):
                    word, ipa, meaning, syllables, stress = choices[index]
                    number = next_number(act, code, ids)
                    english, vietnamese = FRAMES[topic][(index + act) % len(FRAMES[topic])]
                    sentence = english.format(w=word)
                    translation = vietnamese.format(m=meaning)
                    if word_count(sentence) < 12 or not contains_word(sentence, word):
                        raise SystemExit(f"Câu chưa đạt: {topic} {word} :: {sentence}")
                    if act in (1, 2):
                        row = pack.w(
                            act, code, number, topic, level, word, ipa, meaning,
                            syllables, stress, sentence, translation,
                        )
                    elif act == 3:
                        blank = BLANKS[topic][index % len(BLANKS[topic])]
                        if blank.count("____") != 1 or ("," not in blank and word_count(blank) < 14):
                            raise SystemExit(f"Chỗ trống chưa đạt: {blank}")
                        row = pack.blank(
                            code, number, topic, level, word, meaning, blank,
                            "Điền đúng danh từ của chủ đề vào chỗ trống.",
                        )
                    else:
                        situation, situation_vi = SITUATIONS[topic]
                        row = pack.talk(
                            code, number, topic, level,
                            f"{situation} Use «{word}».",
                            f"{situation_vi} Dùng «{meaning}».",
                            sentence,
                            hint_words(word, sentence),
                        )
                    questions.append(row)
                    ids.add(row["id"])
                    used[(topic, act)].add(word.lower())
                    added.append(row["id"])

    bad = []
    counts: Counter = Counter()
    level_counts: Counter = Counter()
    for question in questions:
        counts[(question["topic"], question["act"], question["level"])] += 1
        level_counts[(question["topic"], question["level"])] += 1
    for topic in CODES:
        for act in (1, 2, 3, 4):
            for level in ("easy", "medium", "hard"):
                if counts[(topic, act, level)] < TARGET:
                    bad.append(("count", topic, act, level, counts[(topic, act, level)]))
        for level in ("easy", "medium", "hard"):
            if level_counts[(topic, level)] < TARGET:
                bad.append(("level", topic, level, level_counts[(topic, level)]))
    fresh = {row_id for row_id in added}
    for question in questions:
        if question["id"] not in fresh:
            continue
        if question["act"] in (1, 2):
            if word_count(question["longSentence"]) < 12:
                bad.append(("short", question["id"]))
            syllables = question["syllableBreakdown"] or []
            if not (0 <= question["stressIndex"] < len(syllables)):
                bad.append(("stress", question["id"]))
            if not contains_word(question["longSentence"], question["word"]):
                bad.append(("word", question["id"]))
        elif question["act"] == 3:
            if question["blankSentence"].count("____") != 1:
                bad.append(("blank", question["id"]))
            if question["answer"].lower() not in question["sampleAnswer"].lower():
                bad.append(("sample", question["id"]))
        else:
            hints = question["hintKeywords"] or []
            if len(hints) < 3 or not question["situationVi"] or not question["sampleAnswer"]:
                bad.append(("talk", question["id"]))
            sample = question["sampleAnswer"].lower()
            if any(hint.lower() not in sample for hint in hints):
                bad.append(("hint-missing", question["id"], hints))
    if bad:
        for item in bad[:30]:
            print(item)
        raise SystemExit(f"{len(bad)} problems, bank not written")

    act_counts = Counter(question["act"] for question in questions)
    data["meta"]["totalQuestions"] = len(questions)
    for act in (1, 2, 3, 4):
        data["meta"]["acts"][str(act)]["count"] = act_counts[act]
    BANK.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    Path("/tmp/lyon-new-ids.txt").write_text("\n".join(added) + "\n", encoding="utf-8")
    print(f"Added {len(added)}. Total {len(questions)}.")
    print("Tổng kết theo lĩnh vực và cấp:")
    for topic in CODES:
        parts = [
            f"{level}={level_counts[(topic, level)]}"
            for level in ("easy", "medium", "hard")
        ]
        minimum = min(counts[(topic, act, level)] for act in (1, 2, 3, 4) for level in ("easy", "medium", "hard"))
        print(f"  {topic:14} {' '.join(parts)}  ít nhất mỗi ô={minimum}")


if __name__ == "__main__":
    main()
