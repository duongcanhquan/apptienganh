/**
 * Build JA/ZH/KO banks with ≥10 questions per act×topic×level
 * for topics: general, campus, hospitality, office, tech.
 */
import fs from "fs";

const TOPICS = ["general", "campus", "hospitality", "office", "tech"];
const LEVELS = ["easy", "medium", "hard"];
const TARGET = 10;
const LOCALES = ["ja", "zh", "ko"];

/** 30 entries per topic — enough for 3 levels × 10 after reuse across acts */
const POOLS = {
  general: [
    { key: "book", m: "sách", ja: ["本", "ほん", ["ほ", "ん"]], zh: ["书", "shū", ["书"]], ko: ["책", "chaek", ["책"]] },
    { key: "water", m: "nước", ja: ["水", "みず", ["み", "ず"]], zh: ["水", "shuǐ", ["水"]], ko: ["물", "mul", ["물"]] },
    { key: "hello", m: "xin chào", ja: ["こんにちは", "konnichiwa", ["こ", "ん", "に", "ち", "は"]], zh: ["你好", "nǐhǎo", ["你", "好"]], ko: ["안녕하세요", "annyeonghaseyo", ["안", "녕", "하", "세", "요"]] },
    { key: "thanks", m: "cảm ơn", ja: ["ありがとう", "arigatou", ["あ", "り", "が", "と", "う"]], zh: ["谢谢", "xièxie", ["谢", "谢"]], ko: ["감사합니다", "gamsahamnida", ["감", "사", "합", "니", "다"]] },
    { key: "friend", m: "bạn bè", ja: ["友達", "tomodachi", ["と", "も", "だ", "ち"]], zh: ["朋友", "péngyou", ["朋", "友"]], ko: ["친구", "chingu", ["친", "구"]] },
    { key: "family", m: "gia đình", ja: ["家族", "kazoku", ["か", "ぞ", "く"]], zh: ["家人", "jiārén", ["家", "人"]], ko: ["가족", "gajok", ["가", "족"]] },
    { key: "home", m: "nhà", ja: ["家", "uchi", ["う", "ち"]], zh: ["家", "jiā", ["家"]], ko: ["집", "jip", ["집"]] },
    { key: "time", m: "thời gian", ja: ["時間", "jikan", ["じ", "か", "ん"]], zh: ["时间", "shíjiān", ["时", "间"]], ko: ["시간", "sigan", ["시", "간"]] },
    { key: "today", m: "hôm nay", ja: ["今日", "kyou", ["きょ", "う"]], zh: ["今天", "jīntiān", ["今", "天"]], ko: ["오늘", "oneul", ["오", "늘"]] },
    { key: "tomorrow", m: "ngày mai", ja: ["明日", "ashita", ["あ", "し", "た"]], zh: ["明天", "míngtiān", ["明", "天"]], ko: ["내일", "naeil", ["내", "일"]] },
    { key: "morning", m: "buổi sáng", ja: ["朝", "asa", ["あ", "さ"]], zh: ["早上", "zǎoshang", ["早", "上"]], ko: ["아침", "achim", ["아", "침"]] },
    { key: "night", m: "buổi tối", ja: ["夜", "yoru", ["よ", "る"]], zh: ["晚上", "wǎnshang", ["晚", "上"]], ko: ["밤", "bam", ["밤"]] },
    { key: "food", m: "đồ ăn", ja: ["食べ物", "tabemono", ["た", "べ", "も", "の"]], zh: ["食物", "shíwù", ["食", "物"]], ko: ["음식", "eumsik", ["음", "식"]] },
    { key: "phone", m: "điện thoại", ja: ["電話", "denwa", ["で", "ん", "わ"]], zh: ["电话", "diànhuà", ["电", "话"]], ko: ["전화", "jeonhwa", ["전", "화"]] },
    { key: "money", m: "tiền", ja: ["お金", "okane", ["お", "か", "ね"]], zh: ["钱", "qián", ["钱"]], ko: ["돈", "don", ["돈"]] },
    { key: "city", m: "thành phố", ja: ["街", "machi", ["ま", "ち"]], zh: ["城市", "chéngshì", ["城", "市"]], ko: ["도시", "dosi", ["도", "시"]] },
    { key: "weather", m: "thời tiết", ja: ["天気", "tenki", ["て", "ん", "き"]], zh: ["天气", "tiānqì", ["天", "气"]], ko: ["날씨", "nalssi", ["날", "씨"]] },
    { key: "car", m: "xe hơi", ja: ["車", "kuruma", ["く", "る", "ま"]], zh: ["汽车", "qìchē", ["汽", "车"]], ko: ["자동차", "jadongcha", ["자", "동", "차"]] },
    { key: "train", m: "tàu hỏa", ja: ["電車", "densha", ["で", "ん", "しゃ"]], zh: ["火车", "huǒchē", ["火", "车"]], ko: ["기차", "gicha", ["기", "차"]] },
    { key: "station", m: "nhà ga", ja: ["駅", "eki", ["え", "き"]], zh: ["车站", "chēzhàn", ["车", "站"]], ko: ["역", "yeok", ["역"]] },
    { key: "park", m: "công viên", ja: ["公園", "kouen", ["こ", "う", "え", "ん"]], zh: ["公园", "gōngyuán", ["公", "园"]], ko: ["공원", "gongwon", ["공", "원"]] },
    { key: "shop", m: "cửa hàng", ja: ["店", "mise", ["み", "せ"]], zh: ["商店", "shāngdiàn", ["商", "店"]], ko: ["가게", "gage", ["가", "게"]] },
    { key: "bag", m: "túi", ja: ["鞄", "kaban", ["か", "ば", "ん"]], zh: ["包", "bāo", ["包"]], ko: ["가방", "gabang", ["가", "방"]] },
    { key: "door", m: "cửa", ja: ["ドア", "doa", ["ド", "ア"]], zh: ["门", "mén", ["门"]], ko: ["문", "mun", ["문"]] },
    { key: "window", m: "cửa sổ", ja: ["窓", "mado", ["ま", "ど"]], zh: ["窗户", "chuānghu", ["窗", "户"]], ko: ["창문", "changmun", ["창", "문"]] },
    { key: "name", m: "tên", ja: ["名前", "namae", ["な", "ま", "え"]], zh: ["名字", "míngzi", ["名", "字"]], ko: ["이름", "ireum", ["이", "름"]] },
    { key: "people", m: "mọi người", ja: ["人々", "hitobito", ["ひ", "と", "び", "と"]], zh: ["人们", "rénmen", ["人", "们"]], ko: ["사람들", "saramdeul", ["사", "람", "들"]] },
    { key: "child", m: "trẻ em", ja: ["子供", "kodomo", ["こ", "ど", "も"]], zh: ["孩子", "háizi", ["孩", "子"]], ko: ["아이", "ai", ["아", "이"]] },
    { key: "year", m: "năm", ja: ["年", "toshi", ["と", "し"]], zh: ["年", "nián", ["年"]], ko: ["해", "hae", ["해"]] },
    { key: "week", m: "tuần", ja: ["週", "shuu", ["しゅ", "う"]], zh: ["星期", "xīngqī", ["星", "期"]], ko: ["주", "ju", ["주"]] },
  ],
  campus: [
    { key: "teacher", m: "giáo viên", ja: ["先生", "sensei", ["せ", "ん", "せ", "い"]], zh: ["老师", "lǎoshī", ["老", "师"]], ko: ["선생님", "seonsaengnim", ["선", "생", "님"]] },
    { key: "student", m: "học sinh", ja: ["学生", "gakusei", ["が", "く", "せ", "い"]], zh: ["学生", "xuésheng", ["学", "生"]], ko: ["학생", "haksaeng", ["학", "생"]] },
    { key: "school", m: "trường học", ja: ["学校", "gakkou", ["がっ", "こ", "う"]], zh: ["学校", "xuéxiào", ["学", "校"]], ko: ["학교", "hakgyo", ["학", "교"]] },
    { key: "class", m: "lớp học", ja: ["授業", "jugyou", ["じゅ", "ぎょ", "う"]], zh: ["课", "kè", ["课"]], ko: ["수업", "sueop", ["수", "업"]] },
    { key: "homework", m: "bài tập", ja: ["宿題", "shukudai", ["しゅ", "く", "だ", "い"]], zh: ["作业", "zuòyè", ["作", "业"]], ko: ["숙제", "sukje", ["숙", "제"]] },
    { key: "exam", m: "kỳ thi", ja: ["試験", "shiken", ["し", "け", "ん"]], zh: ["考试", "kǎoshì", ["考", "试"]], ko: ["시험", "siheom", ["시", "험"]] },
    { key: "library", m: "thư viện", ja: ["図書館", "toshokan", ["と", "しょ", "か", "ん"]], zh: ["图书馆", "túshūguǎn", ["图", "书", "馆"]], ko: ["도서관", "doseogwan", ["도", "서", "관"]] },
    { key: "notebook", m: "vở", ja: ["ノート", "nooto", ["ノー", "ト"]], zh: ["笔记本", "bǐjìběn", ["笔", "记", "本"]], ko: ["공책", "gongchaek", ["공", "책"]] },
    { key: "pencil", m: "bút chì", ja: ["鉛筆", "enpitsu", ["え", "ん", "ぴ", "つ"]], zh: ["铅笔", "qiānbǐ", ["铅", "笔"]], ko: ["연필", "yeonpil", ["연", "필"]] },
    { key: "classroom", m: "phòng học", ja: ["教室", "kyoushitsu", ["きょ", "う", "し", "つ"]], zh: ["教室", "jiàoshì", ["教", "室"]], ko: ["교실", "gyosil", ["교", "실"]] },
    { key: "campus", m: "khuôn viên", ja: ["キャンパス", "kyanpasu", ["キャ", "ン", "パ", "ス"]], zh: ["校园", "xiàoyuán", ["校", "园"]], ko: ["캠퍼스", "kaempeoseu", ["캠", "퍼", "스"]] },
    { key: "lecture", m: "bài giảng", ja: ["講義", "kougi", ["こ", "う", "ぎ"]], zh: ["讲座", "jiǎngzuò", ["讲", "座"]], ko: ["강의", "gangui", ["강", "의"]] },
    { key: "textbook", m: "sách giáo khoa", ja: ["教科書", "kyoukasho", ["きょ", "う", "か", "しょ"]], zh: ["课本", "kèběn", ["课", "本"]], ko: ["교과서", "gyogwaseo", ["교", "과", "서"]] },
    { key: "classmate", m: "bạn cùng lớp", ja: ["同級生", "doukyuusei", ["ど", "う", "きゅ", "う", "せ", "い"]], zh: ["同学", "tóngxué", ["同", "学"]], ko: ["반친구", "banchingu", ["반", "친", "구"]] },
    { key: "university", m: "đại học", ja: ["大学", "daigaku", ["だ", "い", "が", "く"]], zh: ["大学", "dàxué", ["大", "学"]], ko: ["대학교", "daehakgyo", ["대", "학", "교"]] },
    { key: "language", m: "ngôn ngữ", ja: ["言語", "gengo", ["げ", "ん", "ご"]], zh: ["语言", "yǔyán", ["语", "言"]], ko: ["언어", "eoneo", ["언", "어"]] },
    { key: "practice", m: "luyện tập", ja: ["練習", "renshuu", ["れ", "ん", "しゅ", "う"]], zh: ["练习", "liànxí", ["练", "习"]], ko: ["연습", "yeonseup", ["연", "습"]] },
    { key: "question", m: "câu hỏi", ja: ["質問", "shitsumon", ["し", "つ", "も", "ん"]], zh: ["问题", "wèntí", ["问", "题"]], ko: ["질문", "jilmun", ["질", "문"]] },
    { key: "answer", m: "câu trả lời", ja: ["答え", "kotae", ["こ", "た", "え"]], zh: ["答案", "dá'àn", ["答", "案"]], ko: ["답", "dap", ["답"]] },
    { key: "grade", m: "điểm số", ja: ["成績", "seiseki", ["せ", "い", "せ", "き"]], zh: ["成绩", "chéngjì", ["成", "绩"]], ko: ["성적", "seongjeok", ["성", "적"]] },
    { key: "semester", m: "học kỳ", ja: ["学期", "gakki", ["がっ", "き"]], zh: ["学期", "xuéqī", ["学", "期"]], ko: ["학기", "hakgi", ["학", "기"]] },
    { key: "project", m: "dự án", ja: ["課題", "kadai", ["か", "だ", "い"]], zh: ["项目", "xiàngmù", ["项", "目"]], ko: ["과제", "gwaje", ["과", "제"]] },
    { key: "presentation", m: "thuyết trình", ja: ["発表", "happyou", ["はっ", "ぴょ", "う"]], zh: ["报告", "bàogào", ["报", "告"]], ko: ["발표", "balpyo", ["발", "표"]] },
    { key: "research", m: "nghiên cứu", ja: ["研究", "kenkyuu", ["け", "ん", "きゅ", "う"]], zh: ["研究", "yánjiū", ["研", "究"]], ko: ["연구", "yeongu", ["연", "구"]] },
    { key: "lab", m: "phòng thí nghiệm", ja: ["研究室", "kenkyuushitsu", ["け", "ん", "きゅ", "う", "し", "つ"]], zh: ["实验室", "shíyànshì", ["实", "验", "室"]], ko: ["연구실", "yeongusil", ["연", "구", "실"]] },
    { key: "dictionary", m: "từ điển", ja: ["辞書", "jisho", ["じ", "しょ"]], zh: ["词典", "cídiǎn", ["词", "典"]], ko: ["사전", "sajeon", ["사", "전"]] },
    { key: "blackboard", m: "bảng đen", ja: ["黒板", "kokuban", ["こ", "く", "ば", "ん"]], zh: ["黑板", "hēibǎn", ["黑", "板"]], ko: ["칠판", "chilpan", ["칠", "판"]] },
    { key: "attendance", m: "điểm danh", ja: ["出席", "shusseki", ["しゅっ", "せ", "き"]], zh: ["出勤", "chūqín", ["出", "勤"]], ko: ["출석", "chulseok", ["출", "석"]] },
    { key: "deadline", m: "hạn chót", ja: ["締切", "shimekiri", ["し", "め", "き", "り"]], zh: ["截止", "jiézhǐ", ["截", "止"]], ko: ["마감", "magam", ["마", "감"]] },
    { key: "scholarship", m: "học bổng", ja: ["奨学金", "shougakukin", ["しょ", "う", "が", "く", "き", "ん"]], zh: ["奖学金", "jiǎngxuéjīn", ["奖", "学", "金"]], ko: ["장학금", "janghakgeum", ["장", "학", "금"]] },
  ],
  hospitality: [
    { key: "hotel", m: "khách sạn", ja: ["ホテル", "hoteru", ["ホ", "テ", "ル"]], zh: ["酒店", "jiǔdiàn", ["酒", "店"]], ko: ["호텔", "hotel", ["호", "텔"]] },
    { key: "coffee", m: "cà phê", ja: ["コーヒー", "koohii", ["コー", "ヒー"]], zh: ["咖啡", "kāfēi", ["咖", "啡"]], ko: ["커피", "keopi", ["커", "피"]] },
    { key: "tea", m: "trà", ja: ["お茶", "ocha", ["お", "ちゃ"]], zh: ["茶", "chá", ["茶"]], ko: ["차", "cha", ["차"]] },
    { key: "menu", m: "thực đơn", ja: ["メニュー", "menyuu", ["メ", "ニュー"]], zh: ["菜单", "càidān", ["菜", "单"]], ko: ["메뉴", "menyu", ["메", "뉴"]] },
    { key: "order", m: "gọi món", ja: ["注文", "chuumon", ["ちゅ", "う", "も", "ん"]], zh: ["点餐", "diǎncān", ["点", "餐"]], ko: ["주문", "jumun", ["주", "문"]] },
    { key: "bill", m: "hóa đơn", ja: ["会計", "kaikei", ["かい", "けい"]], zh: ["账单", "zhàngdān", ["账", "单"]], ko: ["계산서", "gyesanseo", ["계", "산", "서"]] },
    { key: "guest", m: "khách", ja: ["お客様", "okyaku", ["お", "きゃ", "く"]], zh: ["客人", "kèrén", ["客", "人"]], ko: ["손님", "sonnim", ["손", "님"]] },
    { key: "reservation", m: "đặt chỗ", ja: ["予約", "yoyaku", ["よ", "や", "く"]], zh: ["预约", "yùyuē", ["预", "约"]], ko: ["예약", "yeyak", ["예", "약"]] },
    { key: "room", m: "phòng", ja: ["部屋", "heya", ["へ", "や"]], zh: ["房间", "fángjiān", ["房", "间"]], ko: ["방", "bang", ["방"]] },
    { key: "reception", m: "lễ tân", ja: ["受付", "uketsuke", ["う", "け", "つ", "け"]], zh: ["前台", "qiántái", ["前", "台"]], ko: ["프론트", "peuronteu", ["프", "론", "트"]] },
    { key: "service", m: "dịch vụ", ja: ["サービス", "saabisu", ["サー", "ビ", "ス"]], zh: ["服务", "fúwù", ["服", "务"]], ko: ["서비스", "seobiseu", ["서", "비", "스"]] },
    { key: "breakfast", m: "bữa sáng", ja: ["朝食", "choushoku", ["ちょ", "う", "しょ", "く"]], zh: ["早餐", "zǎocān", ["早", "餐"]], ko: ["조식", "josik", ["조", "식"]] },
    { key: "dinner", m: "bữa tối", ja: ["夕食", "yuushoku", ["ゆ", "う", "しょ", "く"]], zh: ["晚餐", "wǎncān", ["晚", "餐"]], ko: ["저녁", "jeonyeok", ["저", "녁"]] },
    { key: "waiter", m: "phục vụ", ja: ["店員", "tenin", ["て", "ん", "い", "ん"]], zh: ["服务员", "fúwùyuán", ["服", "务", "员"]], ko: ["웨이터", "weiteo", ["웨", "이", "터"]] },
    { key: "kitchen", m: "bếp", ja: ["厨房", "chuuou", ["ちゅ", "う", "ぼ", "う"]], zh: ["厨房", "chúfáng", ["厨", "房"]], ko: ["주방", "jubang", ["주", "방"]] },
    { key: "table", m: "bàn", ja: ["テーブル", "teeburu", ["テー", "ブ", "ル"]], zh: ["桌子", "zhuōzi", ["桌", "子"]], ko: ["테이블", "teibeul", ["테", "이", "블"]] },
    { key: "checkin", m: "nhận phòng", ja: ["チェックイン", "chekkuin", ["チェッ", "ク", "イン"]], zh: ["入住", "rùzhù", ["入", "住"]], ko: ["체크인", "chekeuin", ["체", "크", "인"]] },
    { key: "checkout", m: "trả phòng", ja: ["チェックアウト", "chekkuauto", ["チェッ", "ク", "アウ", "ト"]], zh: ["退房", "tuìfáng", ["退", "房"]], ko: ["체크아웃", "chekeuaut", ["체", "크", "아", "웃"]] },
    { key: "luggage", m: "hành lý", ja: ["荷物", "nimotsu", ["に", "も", "つ"]], zh: ["行李", "xíngli", ["行", "李"]], ko: ["짐", "jim", ["짐"]] },
    { key: "keycard", m: "thẻ phòng", ja: ["カードキー", "kaadokii", ["カー", "ド", "キー"]], zh: ["房卡", "fángkǎ", ["房", "卡"]], ko: ["키카드", "kikadeu", ["키", "카", "드"]] },
    { key: "wifi", m: "wifi", ja: ["ワイファイ", "waifai", ["ワイ", "ファ", "イ"]], zh: ["无线网", "wúxiànwǎng", ["无", "线", "网"]], ko: ["와이파이", "waipai", ["와", "이", "파", "이"]] },
    { key: "toilet", m: "nhà vệ sinh", ja: ["トイレ", "toire", ["ト", "イ", "レ"]], zh: ["厕所", "cèsuǒ", ["厕", "所"]], ko: ["화장실", "hwajangsil", ["화", "장", "실"]] },
    { key: "towel", m: "khăn", ja: ["タオル", "taoru", ["タ", "オ", "ル"]], zh: ["毛巾", "máojīn", ["毛", "巾"]], ko: ["수건", "sugeon", ["수", "건"]] },
    { key: "shower", m: "vòi sen", ja: ["シャワー", "shawaa", ["シャ", "ワー"]], zh: ["淋浴", "línyù", ["淋", "浴"]], ko: ["샤워", "syawo", ["샤", "워"]] },
    { key: "restaurant", m: "nhà hàng", ja: ["レストラン", "resutoran", ["レ", "スト", "ラン"]], zh: ["餐厅", "cāntīng", ["餐", "厅"]], ko: ["식당", "sikdang", ["식", "당"]] },
    { key: "delicious", m: "ngon", ja: ["美味しい", "oishii", ["お", "い", "し", "い"]], zh: ["好吃", "hǎochī", ["好", "吃"]], ko: ["맛있다", "masitda", ["맛", "있", "다"]] },
    { key: "spicy", m: "cay", ja: ["辛い", "karai", ["か", "ら", "い"]], zh: ["辣", "là", ["辣"]], ko: ["맵다", "maepda", ["맵", "다"]] },
    { key: "drink", m: "đồ uống", ja: ["飲み物", "nomimono", ["の", "み", "も", "の"]], zh: ["饮料", "yǐnliào", ["饮", "料"]], ko: ["음료", "eumnyo", ["음", "료"]] },
    { key: "ice", m: "đá", ja: ["氷", "koori", ["こ", "お", "り"]], zh: ["冰", "bīng", ["冰"]], ko: ["얼음", "eoreum", ["얼", "음"]] },
    { key: "tip", m: "tiền tip", ja: ["チップ", "chippu", ["チッ", "プ"]], zh: ["小费", "xiǎofèi", ["小", "费"]], ko: ["팁", "tip", ["팁"]] },
  ],
  office: [
    { key: "meeting", m: "cuộc họp", ja: ["会議", "kaigi", ["かい", "ぎ"]], zh: ["会议", "huìyì", ["会", "议"]], ko: ["회의", "hoeui", ["회", "의"]] },
    { key: "email", m: "email", ja: ["メール", "meeru", ["メー", "ル"]], zh: ["邮件", "yóujiàn", ["邮", "件"]], ko: ["이메일", "imeil", ["이", "메", "일"]] },
    { key: "report", m: "báo cáo", ja: ["報告", "houkoku", ["ほ", "う", "こ", "く"]], zh: ["报告", "bàogào", ["报", "告"]], ko: ["보고서", "bogoseo", ["보", "고", "서"]] },
    { key: "schedule", m: "lịch trình", ja: ["予定", "yotei", ["よ", "て", "い"]], zh: ["日程", "rìchéng", ["日", "程"]], ko: ["일정", "iljeong", ["일", "정"]] },
    { key: "deadline", m: "hạn chót", ja: ["締切", "shimekiri", ["し", "め", "き", "り"]], zh: ["截止日期", "jiézhǐrìqī", ["截", "止", "日", "期"]], ko: ["마감일", "magamil", ["마", "감", "일"]] },
    { key: "client", m: "khách hàng", ja: ["顧客", "kokyaku", ["こ", "きゃ", "く"]], zh: ["客户", "kèhù", ["客", "户"]], ko: ["고객", "gogaek", ["고", "객"]] },
    { key: "boss", m: "sếp", ja: ["上司", "joushi", ["じょう", "し"]], zh: ["老板", "lǎobǎn", ["老", "板"]], ko: ["상사", "sangsa", ["상", "사"]] },
    { key: "colleague", m: "đồng nghiệp", ja: ["同僚", "douryou", ["ど", "う", "りょ", "う"]], zh: ["同事", "tóngshì", ["同", "事"]], ko: ["동료", "dongnyo", ["동", "료"]] },
    { key: "office", m: "văn phòng", ja: ["事務所", "jimusho", ["じ", "む", "しょ"]], zh: ["办公室", "bàngōngshì", ["办", "公", "室"]], ko: ["사무실", "samusil", ["사", "무", "실"]] },
    { key: "document", m: "tài liệu", ja: ["書類", "shorui", ["しょ", "る", "い"]], zh: ["文件", "wénjiàn", ["文", "件"]], ko: ["서류", "seoryu", ["서", "류"]] },
    { key: "contract", m: "hợp đồng", ja: ["契約", "keiyaku", ["け", "い", "や", "く"]], zh: ["合同", "hétong", ["合", "同"]], ko: ["계약", "gyeyak", ["계", "약"]] },
    { key: "salary", m: "lương", ja: ["給料", "kyuuryou", ["きゅ", "う", "りょ", "う"]], zh: ["工资", "gōngzī", ["工", "资"]], ko: ["급여", "geubyeo", ["급", "여"]] },
    { key: "overtime", m: "làm thêm giờ", ja: ["残業", "zangyou", ["ざ", "ん", "ぎょ", "う"]], zh: ["加班", "jiābān", ["加", "班"]], ko: ["야근", "yageun", ["야", "근"]] },
    { key: "team", m: "nhóm", ja: ["チーム", "chiimu", ["チー", "ム"]], zh: ["团队", "tuánduì", ["团", "队"]], ko: ["팀", "tim", ["팀"]] },
    { key: "project", m: "dự án", ja: ["プロジェクト", "purojekuto", ["プロ", "ジェ", "クト"]], zh: ["项目", "xiàngmù", ["项", "目"]], ko: ["프로젝트", "peurojekteu", ["프", "로", "젝", "트"]] },
    { key: "presentation", m: "thuyết trình", ja: ["プレゼン", "purezen", ["プレ", "ゼン"]], zh: ["汇报", "huìbào", ["汇", "报"]], ko: ["프레젠", "peurejen", ["프", "레", "젠"]] },
    { key: "printer", m: "máy in", ja: ["プリンター", "purintaa", ["プリン", "ター"]], zh: ["打印机", "dǎyìnjī", ["打", "印", "机"]], ko: ["프린터", "peurinteo", ["프", "린", "터"]] },
    { key: "meetingroom", m: "phòng họp", ja: ["会議室", "kaigishitsu", ["かい", "ぎ", "し", "つ"]], zh: ["会议室", "huìyìshì", ["会", "议", "室"]], ko: ["회의실", "hoeuisil", ["회", "의", "실"]] },
    { key: "task", m: "nhiệm vụ", ja: ["仕事", "shigoto", ["し", "ご", "と"]], zh: ["任务", "rènwù", ["任", "务"]], ko: ["업무", "eommu", ["업", "무"]] },
    { key: "interview", m: "phỏng vấn", ja: ["面接", "mensetsu", ["め", "ん", "せ", "つ"]], zh: ["面试", "miànshì", ["面", "试"]], ko: ["면접", "myeonjeop", ["면", "접"]] },
    { key: "resume", m: "CV", ja: ["履歴書", "rirekisho", ["り", "れ", "き", "しょ"]], zh: ["简历", "jiǎnlì", ["简", "历"]], ko: ["이력서", "iryeokseo", ["이", "력", "서"]] },
    { key: "manager", m: "quản lý", ja: ["管理者", "kanrisha", ["か", "ん", "り", "しゃ"]], zh: ["经理", "jīnglǐ", ["经", "理"]], ko: ["관리자", "gwanrija", ["관", "리", "자"]] },
    { key: "budget", m: "ngân sách", ja: ["予算", "yosan", ["よ", "さ", "ん"]], zh: ["预算", "yùsuàn", ["预", "算"]], ko: ["예산", "yesan", ["예", "산"]] },
    { key: "invoice", m: "hóa đơn", ja: ["請求書", "seikyuusho", ["せい", "きゅ", "う", "しょ"]], zh: ["发票", "fāpiào", ["发", "票"]], ko: ["청구서", "cheongguseo", ["청", "구", "서"]] },
    { key: "signature", m: "chữ ký", ja: ["署名", "shomei", ["しょ", "め", "い"]], zh: ["签名", "qiānmíng", ["签", "名"]], ko: ["서명", "seomyeong", ["서", "명"]] },
    { key: "approval", m: "phê duyệt", ja: ["承認", "shounin", ["しょ", "う", "に", "ん"]], zh: ["批准", "pīzhǔn", ["批", "准"]], ko: ["승인", "seungin", ["승", "인"]] },
    { key: "agenda", m: "chương trình nghị sự", ja: ["議題", "gidai", ["ぎ", "だ", "い"]], zh: ["议程", "yìchéng", ["议", "程"]], ko: ["안건", "angeon", ["안", "건"]] },
    { key: "minutes", m: "biên bản họp", ja: ["議事録", "gijiroku", ["ぎ", "じ", "ろ", "く"]], zh: ["纪要", "jìyào", ["纪", "要"]], ko: ["회의록", "hoeuirok", ["회", "의", "록"]] },
    { key: "promotion", m: "thăng chức", ja: ["昇進", "shoushin", ["しょ", "う", "しん"]], zh: ["升职", "shēngzhí", ["升", "职"]], ko: ["승진", "seungjin", ["승", "진"]] },
    { key: "vacation", m: "nghỉ phép", ja: ["休暇", "kyuuka", ["きゅ", "う", "か"]], zh: ["假期", "jiàqī", ["假", "期"]], ko: ["휴가", "hyuga", ["휴", "가"]] },
  ],
  tech: [
    { key: "computer", m: "máy tính", ja: ["パソコン", "pasokon", ["パ", "ソ", "コン"]], zh: ["电脑", "diànnǎo", ["电", "脑"]], ko: ["컴퓨터", "keompyuteo", ["컴", "퓨", "터"]] },
    { key: "password", m: "mật khẩu", ja: ["パスワード", "pasuwaado", ["パス", "ワード"]], zh: ["密码", "mìmǎ", ["密", "码"]], ko: ["비밀번호", "bimilbeonho", ["비", "밀", "번", "호"]] },
    { key: "internet", m: "internet", ja: ["インターネット", "intaanetto", ["イン", "ター", "ネット"]], zh: ["网络", "wǎngluò", ["网", "络"]], ko: ["인터넷", "inteonet", ["인", "터", "넷"]] },
    { key: "software", m: "phần mềm", ja: ["ソフト", "sofuto", ["ソフ", "ト"]], zh: ["软件", "ruǎnjiàn", ["软", "件"]], ko: ["소프트웨어", "sopeuteuweeo", ["소", "프", "트", "웨", "어"]] },
    { key: "hardware", m: "phần cứng", ja: ["ハード", "haado", ["ハー", "ド"]], zh: ["硬件", "yìngjiàn", ["硬", "件"]], ko: ["하드웨어", "hadeuweeo", ["하", "드", "웨", "어"]] },
    { key: "app", m: "ứng dụng", ja: ["アプリ", "apuri", ["ア", "プ", "リ"]], zh: ["应用", "yìngyòng", ["应", "用"]], ko: ["앱", "aeb", ["앱"]] },
    { key: "website", m: "trang web", ja: ["サイト", "saito", ["サ", "イト"]], zh: ["网站", "wǎngzhàn", ["网", "站"]], ko: ["웹사이트", "websaiteu", ["웹", "사", "이", "트"]] },
    { key: "download", m: "tải xuống", ja: ["ダウンロード", "daunroodo", ["ダウン", "ロード"]], zh: ["下载", "xiàzài", ["下", "载"]], ko: ["다운로드", "daunrodeu", ["다", "운", "로", "드"]] },
    { key: "upload", m: "tải lên", ja: ["アップロード", "appuroodo", ["アップ", "ロード"]], zh: ["上传", "shàngchuán", ["上", "传"]], ko: ["업로드", "eobllodeu", ["업", "로", "드"]] },
    { key: "file", m: "tệp", ja: ["ファイル", "fairu", ["ファ", "イル"]], zh: ["文件", "wénjiàn", ["文", "件"]], ko: ["파일", "pail", ["파", "일"]] },
    { key: "folder", m: "thư mục", ja: ["フォルダ", "foruda", ["フォ", "ル", "ダ"]], zh: ["文件夹", "wénjiànjiā", ["文", "件", "夹"]], ko: ["폴더", "poldeo", ["폴", "더"]] },
    { key: "screen", m: "màn hình", ja: ["画面", "gamen", ["が", "め", "ん"]], zh: ["屏幕", "píngmù", ["屏", "幕"]], ko: ["화면", "hwamyeon", ["화", "면"]] },
    { key: "keyboard", m: "bàn phím", ja: ["キーボード", "kiiboodo", ["キー", "ボード"]], zh: ["键盘", "jiànpán", ["键", "盘"]], ko: ["키보드", "kibodeu", ["키", "보", "드"]] },
    { key: "mouse", m: "chuột máy tính", ja: ["マウス", "mausu", ["マ", "ウス"]], zh: ["鼠标", "shǔbiāo", ["鼠", "标"]], ko: ["마우스", "mauseu", ["마", "우", "스"]] },
    { key: "battery", m: "pin", ja: ["電池", "denchi", ["で", "ん", "ち"]], zh: ["电池", "diànchí", ["电", "池"]], ko: ["배터리", "baeteori", ["배", "터", "리"]] },
    { key: "charger", m: "sạc", ja: ["充電器", "juudenki", ["じゅう", "で", "ん", "き"]], zh: ["充电器", "chōngdiànqì", ["充", "电", "器"]], ko: ["충전기", "chungjeongi", ["충", "전", "기"]] },
    { key: "wifi", m: "wifi", ja: ["ワイファイ", "waifai", ["ワイ", "ファ", "이"]], zh: ["无线", "wúxiàn", ["无", "线"]], ko: ["와이파이", "waipai", ["와", "이", "파", "이"]] },
    { key: "bug", m: "lỗi phần mềm", ja: ["バグ", "bagu", ["バ", "グ"]], zh: ["漏洞", "lòudòng", ["漏", "洞"]], ko: ["버그", "beogeu", ["버", "그"]] },
    { key: "update", m: "cập nhật", ja: ["更新", "koushin", ["こ", "う", "しん"]], zh: ["更新", "gēngxīn", ["更", "新"]], ko: ["업데이트", "eopdeiteu", ["업", "데", "이", "트"]] },
    { key: "server", m: "máy chủ", ja: ["サーバー", "saabaa", ["サー", "バー"]], zh: ["服务器", "fúwùqì", ["服", "务", "器"]], ko: ["서버", "seobeo", ["서", "버"]] },
    { key: "database", m: "cơ sở dữ liệu", ja: ["データベース", "deetabeesu", ["デー", "タ", "ベース"]], zh: ["数据库", "shùjùkù", ["数", "据", "库"]], ko: ["데이터베이스", "deiteobeiseu", ["데", "이", "터", "베", "이", "스"]] },
    { key: "code", m: "mã nguồn", ja: ["コード", "koodo", ["コー", "ド"]], zh: ["代码", "dàimǎ", ["代", "码"]], ko: ["코드", "kodeu", ["코", "드"]] },
    { key: "login", m: "đăng nhập", ja: ["ログイン", "roguin", ["ロ", "グ", "イン"]], zh: ["登录", "dēnglù", ["登", "录"]], ko: ["로그인", "rogeuin", ["로", "그", "인"]] },
    { key: "logout", m: "đăng xuất", ja: ["ログアウト", "roguauto", ["ロ", "グ", "アウ", "ト"]], zh: ["退出", "tuìchū", ["退", "出"]], ko: ["로그아웃", "rogeuaut", ["로", "그", "아", "웃"]] },
    { key: "cloud", m: "đám mây", ja: ["クラウド", "kuraudo", ["クラ", "ウ", "ド"]], zh: ["云端", "yúnduān", ["云", "端"]], ko: ["클라우드", "keullaudeu", ["클", "라", "우", "드"]] },
    { key: "security", m: "bảo mật", ja: ["セキュリティ", "sekyuriti", ["セ", "キュ", "リティ"]], zh: ["安全", "ānquán", ["安", "全"]], ko: ["보안", "boan", ["보", "안"]] },
    { key: "network", m: "mạng", ja: ["ネットワーク", "nettowaaku", ["ネット", "ワーク"]], zh: ["网络", "wǎngluò", ["网", "络"]], ko: ["네트워크", "neteuwokeu", ["네", "트", "워", "크"]] },
    { key: "robot", m: "robot", ja: ["ロボット", "robotto", ["ロ", "ボッ", "ト"]], zh: ["机器人", "jīqìrén", ["机", "器", "人"]], ko: ["로봇", "robot", ["로", "봇"]] },
    { key: "ai", m: "trí tuệ nhân tạo", ja: ["人工知能", "jinkouchinou", ["じん", "こ", "う", "ち", "の", "う"]], zh: ["人工智能", "réngōngzhìnéng", ["人", "工", "智", "能"]], ko: ["인공지능", "ingongjineung", ["인", "공", "지", "능"]] },
    { key: "data", m: "dữ liệu", ja: ["データ", "deeta", ["デー", "タ"]], zh: ["数据", "shùjù", ["数", "据"]], ko: ["데이터", "deiteo", ["데", "이", "터"]] },
  ],
};

const SENT = {
  ja: (w) => [`私は毎日「${w}」について話します。`, `Tôi nói về “${w}” mỗi ngày.`],
  zh: (w) => [`我每天都会用到“${w}”。`, `Tôi dùng “${w}” mỗi ngày.`],
  ko: (w) => [`저는 매일 “${w}”에 대해 이야기해요.`, `Tôi nói về “${w}” mỗi ngày.`],
};

const FILL = {
  ja: (w) => [`文の中で ____ を使ってください。`, `Điền từ thích hợp.`, w, `文の中で ${w} を使ってください。`],
  zh: (w) => [`请在句子里使用____。`, `Điền từ thích hợp.`, w, `请在句子里使用${w}。`],
  ko: (w) => [`문장에서 ____을/를 사용하세요.`, `Điền từ thích hợp.`, w, `문장에서 ${w}을/를 사용하세요.`],
};

const STUDIO = {
  ja: {
    ask: (w) => `「${w}」について短く話してください。`,
    askVi: (m) => `Hãy nói ngắn về “${m}”.`,
    sample: (w) => `はい。私は仕事や生活で「${w}」をよく使います。`,
    formula: "はい。私は〜をよく使います。",
    hints: (w) => [w, "はい", "使います"],
  },
  zh: {
    ask: (w) => `请简单说说“${w}”。`,
    askVi: (m) => `Hãy nói ngắn về “${m}”.`,
    sample: (w) => `好的。我在工作和生活中经常用到“${w}”。`,
    formula: "好的。我经常用到〜。",
    hints: (w) => [w, "经常", "用到"],
  },
  ko: {
    ask: (w) => `“${w}”에 대해 짧게 말해 주세요.`,
    askVi: (m) => `Hãy nói ngắn về “${m}”.`,
    sample: (w) => `네. 저는 일과 생활에서 “${w}”를 자주 써요.`,
    formula: "네. 저는 〜를 자주 써요.",
    hints: (w) => [w, "자주", "써요"],
  },
};

function formOf(entry, locale) {
  const [w, ipa, syl] = entry[locale];
  return { w, ipa, syl };
}

function makeWordCard(locale, act, topic, level, entry, idx) {
  const form = formOf(entry, locale);
  const [long, longVi] = SENT[locale](form.w);
  const prefix = locale.toUpperCase();
  const tip = `Focus on ${form.w} (${form.ipa})`;
  return {
    id: `${prefix}-R${act}-${topic.slice(0, 3).toUpperCase()}-${level[0].toUpperCase()}${String(idx).padStart(2, "0")}`,
    act,
    round: act,
    topic,
    level,
    points: act === 1 ? 10 : 20,
    keywords: [form.w],
    word: form.w,
    ipa: form.ipa,
    meaning: entry.m,
    syllableBreakdown: form.syl,
    stressIndex: Math.min(1, Math.max(0, form.syl.length - 1)),
    longSentence: long,
    longSentenceVi: longVi,
    pronunciationTip: tip,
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

function makeFillCard(locale, topic, level, entry, idx) {
  const form = formOf(entry, locale);
  const [blank, clue, answer, sample] = FILL[locale](form.w);
  const prefix = locale.toUpperCase();
  return {
    id: `${prefix}-R3-${topic.slice(0, 3).toUpperCase()}-${level[0].toUpperCase()}${String(idx).padStart(2, "0")}`,
    act: 3,
    round: 3,
    topic,
    level,
    points: 30,
    keywords: [answer],
    word: answer,
    ipa: form.ipa,
    meaning: entry.m,
    syllableBreakdown: form.syl,
    stressIndex: 0,
    longSentence: null,
    longSentenceVi: null,
    pronunciationTip: null,
    blankSentence: blank,
    clue,
    answer,
    grammarNote: "Đọc cả câu hoàn chỉnh, nhấn từ khóa.",
    questionType: null,
    situation: null,
    situationVi: null,
    structureFormula: null,
    sampleAnswer: sample,
    upgradeVocab: null,
    hintKeywords: null,
  };
}

function makeStudioCard(locale, topic, level, entry, idx) {
  const form = formOf(entry, locale);
  const st = STUDIO[locale];
  const prefix = locale.toUpperCase();
  return {
    id: `${prefix}-R4-${topic.slice(0, 3).toUpperCase()}-${level[0].toUpperCase()}${String(idx).padStart(2, "0")}`,
    act: 4,
    round: 4,
    topic,
    level,
    points: 40,
    keywords: st.hints(form.w),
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
    questionType: "topic-talk",
    situation: st.ask(form.w),
    situationVi: st.askVi(entry.m),
    structureFormula: st.formula,
    sampleAnswer: st.sample(form.w),
    upgradeVocab: st.hints(form.w),
    hintKeywords: st.hints(form.w),
  };
}

function buildLocale(locale) {
  const questions = [];
  for (const topic of TOPICS) {
    const pool = POOLS[topic];
    if (pool.length < TARGET) {
      throw new Error(`${topic} pool too small: ${pool.length}`);
    }
    for (const level of LEVELS) {
      // Rotate starting offset so levels get different slices
      const offset =
        level === "easy" ? 0 : level === "medium" ? 10 : 20;
      const slice = [];
      for (let i = 0; i < TARGET; i += 1) {
        slice.push(pool[(offset + i) % pool.length]);
      }
      slice.forEach((entry, i) => {
        const n = i + 1;
        questions.push(makeWordCard(locale, 1, topic, level, entry, n));
        questions.push(makeWordCard(locale, 2, topic, level, entry, n));
        questions.push(makeFillCard(locale, topic, level, entry, n));
        questions.push(makeStudioCard(locale, topic, level, entry, n));
      });
    }
  }

  const meta = {
    game: `Speak Quest ${locale.toUpperCase()}`,
    version: "4.1-cjk",
    locale,
    totalQuestions: questions.length,
    minPerCell: TARGET,
    acts: {
      1: { name: "Cổng Khởi Động", skill: "ipa", count: questions.filter((q) => q.act === 1).length, pointsPerQuestion: 10, maxPoints: 40 },
      2: { name: "Tháp Nhịp Điệu", skill: "stress", count: questions.filter((q) => q.act === 2).length, pointsPerQuestion: 20, maxPoints: 80 },
      3: { name: "Phòng Giải Mã", skill: "context", count: questions.filter((q) => q.act === 3).length, pointsPerQuestion: 30, maxPoints: 120 },
      4: { name: "Đấu Trường Studio", skill: "communication", count: questions.filter((q) => q.act === 4).length, pointsPerQuestion: 40, maxPoints: 160 },
    },
  };
  return { meta, questions };
}

for (const locale of LOCALES) {
  const bank = buildLocale(locale);
  const path = `src/data/speak-quest-bank-${locale}.json`;
  fs.writeFileSync(path, JSON.stringify(bank, null, 2) + "\n");
  // verify cells
  let short = 0;
  for (const act of [1, 2, 3, 4]) {
    for (const topic of TOPICS) {
      for (const level of LEVELS) {
        const n = bank.questions.filter(
          (q) => q.act === act && q.topic === topic && q.level === level,
        ).length;
        if (n < TARGET) short += 1;
      }
    }
  }
  console.log({
    locale,
    total: bank.questions.length,
    shortCells: short,
    sample: bank.questions[0].id,
  });
}
