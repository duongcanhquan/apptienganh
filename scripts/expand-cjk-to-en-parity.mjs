/**
 * Expand JA/ZH/KO banks to match EN topic coverage + per-cell counts.
 * Keeps existing IDs (so R2 audio for the first 600 still hits).
 *
 * Run: node scripts/expand-cjk-to-en-parity.mjs
 */
import fs from "fs";
import path from "path";

const ROOT = path.resolve(import.meta.dirname, "..");
const EN = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src/data/speak-quest-full-bank-v3.json"), "utf8"),
);

const LEVELS = ["easy", "medium", "hard"];
const LOCALES = ["ja", "zh", "ko"];
const TOPIC_CODE = {
  general: "GEN",
  campus: "CAM",
  hospitality: "HOS",
  office: "OFF",
  tech: "TEC",
  business: "BUS",
  engineering: "ENG",
  family: "FAM",
  health: "HEA",
  interview: "INT",
  logistics: "LOG",
  tourism: "TOU",
};

/** ≥30 entries per topic (word, meaningVi, ja[word,ipa,syl[]], zh, ko) */
const POOLS = {
  // Reuse compact set for existing topics — cycling covers high EN counts.
  general: pack([
    ["本", "ほん", "书", "shū", "책", "chaek", "sách"],
    ["水", "みず", "水", "shuǐ", "물", "mul", "nước"],
    ["こんにちは", "konnichiwa", "你好", "nǐhǎo", "안녕하세요", "annyeonghaseyo", "xin chào"],
    ["ありがとう", "arigatou", "谢谢", "xièxie", "감사합니다", "gamsahamnida", "cảm ơn"],
    ["友達", "tomodachi", "朋友", "péngyou", "친구", "chingu", "bạn bè"],
    ["家族", "kazoku", "家人", "jiārén", "가족", "gajok", "gia đình"],
    ["家", "uchi", "家", "jiā", "집", "jip", "nhà"],
    ["時間", "jikan", "时间", "shíjiān", "시간", "sigan", "thời gian"],
    ["今日", "kyou", "今天", "jīntiān", "오늘", "oneul", "hôm nay"],
    ["明日", "ashita", "明天", "míngtiān", "내일", "naeil", "ngày mai"],
    ["朝", "asa", "早上", "zǎoshang", "아침", "achim", "buổi sáng"],
    ["夜", "yoru", "晚上", "wǎnshang", "밤", "bam", "buổi tối"],
    ["食べ物", "tabemono", "食物", "shíwù", "음식", "eumsik", "đồ ăn"],
    ["電話", "denwa", "电话", "diànhuà", "전화", "jeonhwa", "điện thoại"],
    ["お金", "okane", "钱", "qián", "돈", "don", "tiền"],
    ["街", "machi", "城市", "chéngshì", "도시", "dosi", "thành phố"],
    ["天気", "tenki", "天气", "tiānqì", "날씨", "nalssi", "thời tiết"],
    ["車", "kuruma", "汽车", "qìchē", "자동차", "jadongcha", "xe hơi"],
    ["電車", "densha", "火车", "huǒchē", "기차", "gicha", "tàu hỏa"],
    ["駅", "eki", "车站", "chēzhàn", "역", "yeok", "nhà ga"],
    ["公園", "kouen", "公园", "gōngyuán", "공원", "gongwon", "công viên"],
    ["店", "mise", "商店", "shāngdiàn", "가게", "gage", "cửa hàng"],
    ["鞄", "kaban", "包", "bāo", "가방", "gabang", "túi"],
    ["ドア", "doa", "门", "mén", "문", "mun", "cửa"],
    ["窓", "mado", "窗户", "chuānghu", "창문", "changmun", "cửa sổ"],
    ["名前", "namae", "名字", "míngzi", "이름", "ireum", "tên"],
    ["人々", "hitobito", "人们", "rénmen", "사람들", "saramdeul", "mọi người"],
    ["子供", "kodomo", "孩子", "háizi", "아이", "ai", "trẻ em"],
    ["年", "toshi", "年", "nián", "해", "hae", "năm"],
    ["週", "shuu", "星期", "xīngqī", "주", "ju", "tuần"],
    ["月", "tsuki", "月亮", "yuèliang", "달", "dal", "mặt trăng"],
    ["空", "sora", "天空", "tiānkōng", "하늘", "haneul", "bầu trời"],
    ["海", "umi", "海", "hǎi", "바다", "bada", "biển"],
    ["山", "yama", "山", "shān", "산", "san", "núi"],
    ["花", "hana", "花", "huā", "꽃", "kkot", "hoa"],
  ]),
  campus: pack([
    ["先生", "sensei", "老师", "lǎoshī", "선생님", "seonsaengnim", "giáo viên"],
    ["学生", "gakusei", "学生", "xuésheng", "학생", "haksaeng", "học sinh"],
    ["学校", "gakkou", "学校", "xuéxiào", "학교", "hakgyo", "trường học"],
    ["授業", "jugyou", "课", "kè", "수업", "sueop", "lớp học"],
    ["宿題", "shukudai", "作业", "zuòyè", "숙제", "sukje", "bài tập"],
    ["試験", "shiken", "考试", "kǎoshì", "시험", "siheom", "kỳ thi"],
    ["図書館", "toshokan", "图书馆", "túshūguǎn", "도서관", "doseogwan", "thư viện"],
    ["ノート", "nooto", "笔记本", "bǐjìběn", "공책", "gongchaek", "vở"],
    ["鉛筆", "enpitsu", "铅笔", "qiānbǐ", "연필", "yeonpil", "bút chì"],
    ["教室", "kyoushitsu", "教室", "jiàoshì", "교실", "gyosil", "phòng học"],
    ["キャンパス", "kyanpasu", "校园", "xiàoyuán", "캠퍼스", "kaempeoseu", "khuôn viên"],
    ["講義", "kougi", "讲座", "jiǎngzuò", "강의", "gangui", "bài giảng"],
    ["教科書", "kyoukasho", "课本", "kèběn", "교과서", "gyogwaseo", "sách giáo khoa"],
    ["同級生", "doukyuusei", "同学", "tóngxué", "반친구", "banchingu", "bạn cùng lớp"],
    ["大学", "daigaku", "大学", "dàxué", "대학교", "daehakgyo", "đại học"],
    ["言語", "gengo", "语言", "yǔyán", "언어", "eoneo", "ngôn ngữ"],
    ["練習", "renshuu", "练习", "liànxí", "연습", "yeonseup", "luyện tập"],
    ["質問", "shitsumon", "问题", "wèntí", "질문", "jilmun", "câu hỏi"],
    ["答え", "kotae", "答案", "dáàn", "답", "dap", "câu trả lời"],
    ["成績", "seiseki", "成绩", "chéngjì", "성적", "seongjeok", "điểm số"],
    ["学期", "gakki", "学期", "xuéqī", "학기", "hakgi", "học kỳ"],
    ["課題", "kadai", "项目", "xiàngmù", "과제", "gwaje", "dự án"],
    ["発表", "happyou", "报告", "bàogào", "발표", "balpyo", "thuyết trình"],
    ["研究", "kenkyuu", "研究", "yánjiū", "연구", "yeongu", "nghiên cứu"],
    ["研究室", "kenkyuushitsu", "实验室", "shíyànshì", "연구실", "yeongusil", "phòng lab"],
    ["辞書", "jisho", "词典", "cídiǎn", "사전", "sajeon", "từ điển"],
    ["黒板", "kokuban", "黑板", "hēibǎn", "칠판", "chilpan", "bảng đen"],
    ["出席", "shusseki", "出勤", "chūqín", "출석", "chulseok", "điểm danh"],
    ["締切", "shimekiri", "截止", "jiézhǐ", "마감", "magam", "hạn chót"],
    ["奨学金", "shougakukin", "奖学金", "jiǎngxuéjīn", "장학금", "janghakgeum", "học bổng"],
  ]),
  hospitality: pack([
    ["ホテル", "hoteru", "酒店", "jiǔdiàn", "호텔", "hotel", "khách sạn"],
    ["コーヒー", "koohii", "咖啡", "kāfēi", "커피", "keopi", "cà phê"],
    ["お茶", "ocha", "茶", "chá", "차", "cha", "trà"],
    ["メニュー", "menyuu", "菜单", "càidān", "메뉴", "menyu", "thực đơn"],
    ["注文", "chuumon", "点餐", "diǎncān", "주문", "jumun", "gọi món"],
    ["会計", "kaikei", "账单", "zhàngdān", "계산서", "gyesanseo", "hóa đơn"],
    ["お客様", "okyaku", "客人", "kèrén", "손님", "sonnim", "khách"],
    ["予約", "yoyaku", "预约", "yùyuē", "예약", "yeyak", "đặt chỗ"],
    ["部屋", "heya", "房间", "fángjiān", "방", "bang", "phòng"],
    ["受付", "uketsuke", "前台", "qiántái", "프론트", "peuronteu", "lễ tân"],
    ["サービス", "saabisu", "服务", "fúwù", "서비스", "seobiseu", "dịch vụ"],
    ["朝食", "choushoku", "早餐", "zǎocān", "조식", "josik", "bữa sáng"],
    ["夕食", "yuushoku", "晚餐", "wǎncān", "저녁", "jeonyeok", "bữa tối"],
    ["店員", "tenin", "服务员", "fúwùyuán", "웨이터", "weiteo", "phục vụ"],
    ["厨房", "chuubou", "厨房", "chúfáng", "주방", "jubang", "bếp"],
    ["テーブル", "teeburu", "桌子", "zhuōzi", "테이블", "teibeul", "bàn"],
    ["チェックイン", "chekkuin", "入住", "rùzhù", "체크인", "chekeuin", "nhận phòng"],
    ["チェックアウト", "chekkuauto", "退房", "tuìfáng", "체크아웃", "chekeuaut", "trả phòng"],
    ["荷物", "nimotsu", "行李", "xíngli", "짐", "jim", "hành lý"],
    ["カードキー", "kaadokii", "房卡", "fángkǎ", "키카드", "kikadeu", "thẻ phòng"],
    ["ワイファイ", "waifai", "无线网", "wúxiànwǎng", "와이파이", "waipai", "wifi"],
    ["トイレ", "toire", "厕所", "cèsuǒ", "화장실", "hwajangsil", "nhà vệ sinh"],
    ["タオル", "taoru", "毛巾", "máojīn", "수건", "sugeon", "khăn"],
    ["シャワー", "shawaa", "淋浴", "línyù", "샤워", "syawo", "vòi sen"],
    ["レストラン", "resutoran", "餐厅", "cāntīng", "식당", "sikdang", "nhà hàng"],
    ["美味しい", "oishii", "好吃", "hǎochī", "맛있다", "masitda", "ngon"],
    ["辛い", "karai", "辣", "là", "맵다", "maepda", "cay"],
    ["飲み物", "nomimono", "饮料", "yǐnliào", "음료", "eumnyo", "đồ uống"],
    ["氷", "koori", "冰", "bīng", "얼음", "eoreum", "đá"],
    ["チップ", "chippu", "小费", "xiǎofèi", "팁", "tip", "tiền tip"],
  ]),
  office: pack([
    ["会議", "kaigi", "会议", "huìyì", "회의", "hoeui", "cuộc họp"],
    ["メール", "meeru", "邮件", "yóujiàn", "이메일", "imeil", "email"],
    ["報告", "houkoku", "报告", "bàogào", "보고서", "bogoseo", "báo cáo"],
    ["予定", "yotei", "日程", "rìchéng", "일정", "iljeong", "lịch trình"],
    ["締切", "shimekiri", "截止日期", "jiézhǐrìqī", "마감일", "magamil", "hạn chót"],
    ["顧客", "kokyaku", "客户", "kèhù", "고객", "gogaek", "khách hàng"],
    ["上司", "joushi", "老板", "lǎobǎn", "상사", "sangsa", "sếp"],
    ["同僚", "douryou", "同事", "tóngshì", "동료", "dongnyo", "đồng nghiệp"],
    ["事務所", "jimusho", "办公室", "bàngōngshì", "사무실", "samusil", "văn phòng"],
    ["書類", "shorui", "文件", "wénjiàn", "서류", "seoryu", "tài liệu"],
    ["契約", "keiyaku", "合同", "hétong", "계약", "gyeyak", "hợp đồng"],
    ["給料", "kyuuryou", "工资", "gōngzī", "급여", "geubyeo", "lương"],
    ["残業", "zangyou", "加班", "jiābān", "야근", "yageun", "làm thêm giờ"],
    ["チーム", "chiimu", "团队", "tuánduì", "팀", "tim", "nhóm"],
    ["プロジェクト", "purojekuto", "项目", "xiàngmù", "프로젝트", "peurojekteu", "dự án"],
    ["プレゼン", "purezen", "汇报", "huìbào", "프레젠", "peurejen", "thuyết trình"],
    ["プリンター", "purintaa", "打印机", "dǎyìnjī", "프린터", "peurinteo", "máy in"],
    ["会議室", "kaigishitsu", "会议室", "huìyìshì", "회의실", "hoeuisil", "phòng họp"],
    ["仕事", "shigoto", "任务", "rènwù", "업무", "eommu", "nhiệm vụ"],
    ["面接", "mensetsu", "面试", "miànshì", "면접", "myeonjeop", "phỏng vấn"],
    ["履歴書", "rirekisho", "简历", "jiǎnlì", "이력서", "iryeokseo", "CV"],
    ["管理者", "kanrisha", "经理", "jīnglǐ", "관리자", "gwanrija", "quản lý"],
    ["予算", "yosan", "预算", "yùsuàn", "예산", "yesan", "ngân sách"],
    ["請求書", "seikyuusho", "发票", "fāpiào", "청구서", "cheongguseo", "hóa đơn"],
    ["署名", "shomei", "签名", "qiānmíng", "서명", "seomyeong", "chữ ký"],
    ["承認", "shounin", "批准", "pīzhǔn", "승인", "seungin", "phê duyệt"],
    ["議題", "gidai", "议程", "yìchéng", "안건", "angeon", "chương trình nghị sự"],
    ["議事録", "gijiroku", "纪要", "jìyào", "회의록", "hoeuirok", "biên bản họp"],
    ["昇進", "shoushin", "升职", "shēngzhí", "승진", "seungjin", "thăng chức"],
    ["休暇", "kyuuka", "假期", "jiàqī", "휴가", "hyuga", "nghỉ phép"],
  ]),
  tech: pack([
    ["パソコン", "pasokon", "电脑", "diànnǎo", "컴퓨터", "keompyuteo", "máy tính"],
    ["パスワード", "pasuwaado", "密码", "mìmǎ", "비밀번호", "bimilbeonho", "mật khẩu"],
    ["インターネット", "intaanetto", "网络", "wǎngluò", "인터넷", "inteonet", "internet"],
    ["ソフト", "sofuto", "软件", "ruǎnjiàn", "소프트웨어", "sopeuteuweeo", "phần mềm"],
    ["ハード", "haado", "硬件", "yìngjiàn", "하드웨어", "hadeuweeo", "phần cứng"],
    ["アプリ", "apuri", "应用", "yìngyòng", "앱", "aeb", "ứng dụng"],
    ["サイト", "saito", "网站", "wǎngzhàn", "웹사이트", "websaiteu", "trang web"],
    ["ダウンロード", "daunroodo", "下载", "xiàzài", "다운로드", "daunrodeu", "tải xuống"],
    ["アップロード", "appuroodo", "上传", "shàngchuán", "업로드", "eobllodeu", "tải lên"],
    ["ファイル", "fairu", "文件", "wénjiàn", "파일", "pail", "tệp"],
    ["フォルダ", "foruda", "文件夹", "wénjiànjiā", "폴더", "poldeo", "thư mục"],
    ["画面", "gamen", "屏幕", "píngmù", "화면", "hwamyeon", "màn hình"],
    ["キーボード", "kiiboodo", "键盘", "jiànpán", "키보드", "kibodeu", "bàn phím"],
    ["マウス", "mausu", "鼠标", "shǔbiāo", "마우스", "mauseu", "chuột"],
    ["電池", "denchi", "电池", "diànchí", "배터리", "baeteori", "pin"],
    ["充電器", "juudenki", "充电器", "chōngdiànqì", "충전기", "chungjeongi", "sạc"],
    ["バグ", "bagu", "漏洞", "lòudòng", "버그", "beogeu", "lỗi"],
    ["更新", "koushin", "更新", "gēngxīn", "업데이트", "eopdeiteu", "cập nhật"],
    ["サーバー", "saabaa", "服务器", "fúwùqì", "서버", "seobeo", "máy chủ"],
    ["データベース", "deetabeesu", "数据库", "shùjùkù", "데이터베이스", "deiteobeiseu", "CSDL"],
    ["コード", "koodo", "代码", "dàimǎ", "코드", "kodeu", "mã nguồn"],
    ["ログイン", "roguin", "登录", "dēnglù", "로그인", "rogeuin", "đăng nhập"],
    ["ログアウト", "roguauto", "退出", "tuìchū", "로그아웃", "rogeuaut", "đăng xuất"],
    ["クラウド", "kuraudo", "云端", "yúnduān", "클라우드", "keullaudeu", "đám mây"],
    ["セキュリティ", "sekyuriti", "安全", "ānquán", "보안", "boan", "bảo mật"],
    ["ネットワーク", "nettowaaku", "网络", "wǎngluò", "네트워크", "neteuwokeu", "mạng"],
    ["ロボット", "robotto", "机器人", "jīqìrén", "로봇", "robot", "robot"],
    ["人工知能", "jinkouchinou", "人工智能", "réngōngzhìnéng", "인공지능", "ingongjineung", "AI"],
    ["データ", "deeta", "数据", "shùjù", "데이터", "deiteo", "dữ liệu"],
    ["スマホ", "sumaho", "手机", "shǒujī", "휴대폰", "hyudaepon", "điện thoại"],
  ]),
  business: pack([
    ["会社", "kaisha", "公司", "gōngsī", "회사", "hoesa", "công ty"],
    ["商売", "shoubai", "生意", "shēngyi", "장사", "jangsa", "kinh doanh"],
    ["利益", "rieki", "利润", "lìrùn", "이익", "iik", "lợi nhuận"],
    ["市場", "shijou", "市场", "shìchǎng", "시장", "sijang", "thị trường"],
    ["価格", "kakaku", "价格", "jiàgé", "가격", "gagyeok", "giá"],
    ["販売", "hanbai", "销售", "xiāoshòu", "판매", "panmae", "bán hàng"],
    ["顧客", "kokyaku", "客户", "kèhù", "고객", "gogaek", "khách hàng"],
    ["広告", "koukoku", "广告", "guǎnggào", "광고", "gwanggo", "quảng cáo"],
    ["ブランド", "burando", "品牌", "pǐnpái", "브랜드", "beuraendeu", "thương hiệu"],
    ["投資", "toushi", "投资", "tóuzī", "투자", "tuja", "đầu tư"],
    ["株式", "kabushiki", "股票", "gǔpiào", "주식", "jusik", "cổ phiếu"],
    ["会計", "kaikei", "会计", "kuàijì", "회계", "hoegye", "kế toán"],
    ["税", "zei", "税", "shuì", "세금", "segeum", "thuế"],
    ["交渉", "koushou", "谈判", "tánpàn", "협상", "hyeopsang", "đàm phán"],
    ["戦略", "senryaku", "战略", "zhànlüè", "전략", "jeollyak", "chiến lược"],
    ["競争", "kyousou", "竞争", "jìngzhēng", "경쟁", "gyeongjaeng", "cạnh tranh"],
    ["パートナー", "paatonaa", "伙伴", "huǒbàn", "파트너", "pateuneo", "đối tác"],
    ["契約書", "keiyakusho", "合同书", "hétongshū", "계약서", "gyeyakseo", "hợp đồng"],
    ["売上", "uriage", "营业额", "yíngyè'é", "매출", "maechul", "doanh số"],
    ["費用", "hiyou", "费用", "fèiyòng", "비용", "biyong", "chi phí"],
    ["利益率", "riekiritsu", "利润率", "lìrùnlǜ", "수익률", "suikryul", "biên lợi nhuận"],
    ["品質", "hinshitsu", "质量", "zhìliàng", "품질", "pumjil", "chất lượng"],
    ["供給", "kyoukyuu", "供应", "gōngyìng", "공급", "gonggeup", "cung ứng"],
    ["需要", "juyou", "需求", "xūqiú", "수요", "suyo", "nhu cầu"],
    ["輸出", "yushutsu", "出口", "chūkǒu", "수출", "suchul", "xuất khẩu"],
    ["輸入", "yunyuu", "进口", "jìnkǒu", "수입", "suip", "nhập khẩu"],
    ["会議", "kaigi", "会议", "huìyì", "회의", "hoeui", "họp"],
    ["提案", "teian", "提案", "tí'àn", "제안", "jean", "đề xuất"],
    ["目標", "mokuhyou", "目标", "mùbiāo", "목표", "mokpyo", "mục tiêu"],
    ["成果", "seika", "成果", "chéngguǒ", "성과", "seonggwa", "kết quả"],
  ]),
  engineering: pack([
    ["設計", "sekkei", "设计", "shèjì", "설계", "seolgye", "thiết kế"],
    ["機械", "kikai", "机器", "jīqì", "기계", "gigye", "máy móc"],
    ["工場", "koujou", "工厂", "gōngchǎng", "공장", "gongjang", "nhà máy"],
    ["材料", "zairyou", "材料", "cáiliào", "재료", "jaeryo", "vật liệu"],
    ["測定", "sokutei", "测量", "cèliáng", "측정", "cheukjeong", "đo lường"],
    ["図面", "zumen", "图纸", "túzhǐ", "도면", "domyeon", "bản vẽ"],
    ["工具", "kougu", "工具", "gōngjù", "공구", "gonggu", "dụng cụ"],
    ["電力", "denryoku", "电力", "diànlì", "전력", "jeollyeok", "điện lực"],
    ["回路", "kairo", "电路", "diànlù", "회로", "hoero", "mạch"],
    ["構造", "kouzou", "结构", "jiégòu", "구조", "gujo", "kết cấu"],
    ["強度", "kyoudo", "强度", "qiángdù", "강도", "gangdo", "độ bền"],
    ["試験", "shiken", "测试", "cèshì", "테스트", "teseuteu", "kiểm thử"],
    ["安全", "anzen", "安全", "ānquán", "안전", "anjeon", "an toàn"],
    ["点検", "tenken", "检查", "jiǎnchá", "점검", "jeomgeom", "kiểm tra"],
    ["修理", "shuuri", "修理", "xiūlǐ", "수리", "suri", "sửa chữa"],
    ["部品", "buhin", "零件", "língjiàn", "부품", "bupum", "linh kiện"],
    ["溶接", "yousetsu", "焊接", "hànjiē", "용접", "yongjeop", "hàn"],
    ["寸法", "sunpou", "尺寸", "chǐcùn", "치수", "chisu", "kích thước"],
    ["圧力", "atsuryoku", "压力", "yālì", "압력", "amnyeok", "áp suất"],
    ["温度", "ondo", "温度", "wēndù", "온도", "ondo", "nhiệt độ"],
    ["速度", "sokudo", "速度", "sùdù", "속도", "sokdo", "tốc độ"],
    ["効率", "kouritsu", "效率", "xiàolǜ", "효율", "hyoyul", "hiệu suất"],
    ["技術", "gijutsu", "技术", "jìshù", "기술", "gisul", "kỹ thuật"],
    ["試作", "shisaku", "试制", "shìzhì", "시제품", "sijepum", "nguyên mẫu"],
    ["規格", "kikaku", "规格", "guīgé", "규격", "gyugyeok", "tiêu chuẩn"],
    ["品質管理", "hinshitsukanri", "质检", "zhìjiǎn", "품질관리", "pumjilgwanri", "QC"],
    ["自動化", "jidouka", "自动化", "zìdònghuà", "자동화", "jadonghwa", "tự động hóa"],
    ["センサー", "sensaa", "传感器", "chuángǎnqì", "센서", "senseo", "cảm biến"],
    ["モーター", "mootaa", "电机", "diànjī", "모터", "moteo", "động cơ"],
    ["配管", "haikan", "管道", "guǎndào", "배관", "baegwan", "đường ống"],
  ]),
  family: pack([
    ["父", "chichi", "父亲", "fùqīn", "아버지", "abeoji", "bố"],
    ["母", "haha", "母亲", "mǔqīn", "어머니", "eomeoni", "mẹ"],
    ["兄", "ani", "哥哥", "gēge", "형", "hyeong", "anh"],
    ["姉", "ane", "姐姐", "jiějie", "누나", "nuna", "chị"],
    ["弟", "otouto", "弟弟", "dìdi", "남동생", "namdongsaeng", "em trai"],
    ["妹", "imouto", "妹妹", "mèimei", "여동생", "yeodongsaeng", "em gái"],
    ["祖父", "sofu", "爷爷", "yéye", "할아버지", "harabeoji", "ông"],
    ["祖母", "sobo", "奶奶", "nǎinai", "할머니", "halmeoni", "bà"],
    ["子供", "kodomo", "孩子", "háizi", "아이", "ai", "con"],
    ["赤ちゃん", "akachan", "婴儿", "yīng'ér", "아기", "agi", "em bé"],
    ["結婚", "kekkon", "结婚", "jiéhūn", "결혼", "gyeolhon", "kết hôn"],
    ["誕生日", "tanjoubi", "生日", "shēngrì", "생일", "saengil", "sinh nhật"],
    ["家族", "kazoku", "家庭", "jiātíng", "가족", "gajok", "gia đình"],
    ["親戚", "shinseki", "亲戚", "qīnqi", "친척", "chincheok", "họ hàng"],
    ["両親", "ryoushin", "父母", "fùmǔ", "부모님", "bumonim", "bố mẹ"],
    ["夫婦", "fuufu", "夫妻", "fūqī", "부부", "bubu", "vợ chồng"],
    ["息子", "musuko", "儿子", "érzi", "아들", "adeul", "con trai"],
    ["娘", "musume", "女儿", "nǚ'ér", "딸", "ttal", "con gái"],
    ["同居", "doukyo", "同住", "tóngzhù", "동거", "donggeo", "chung sống"],
    ["別れ", "wakare", "分别", "fēnbié", "이별", "ibyeol", "chia tay"],
    ["愛", "ai", "爱", "ài", "사랑", "sarang", "tình yêu"],
    ["家事", "kaji", "家务", "jiāwù", "가사", "gasa", "việc nhà"],
    ["夕飯", "yuuhan", "晚饭", "wǎnfàn", "저녁밥", "jeonyeokbap", "cơm tối"],
    ["朝食", "choushoku", "早饭", "zǎofàn", "아침밥", "achimbap", "cơm sáng"],
    ["写真", "shashin", "照片", "zhàopiàn", "사진", "sajin", "ảnh"],
    ["旅行", "ryokou", "旅行", "lǚxíng", "여행", "yeohaeng", "du lịch"],
    ["週末", "shuumatsu", "周末", "zhōumò", "주말", "jumal", "cuối tuần"],
    ["祝い", "iwai", "庆祝", "qìngzhù", "축하", "chukha", "chúc mừng"],
    ["贈り物", "okurimono", "礼物", "lǐwù", "선물", "seonmul", "quà"],
    ["団らん", "danran", "团聚", "tuánjù", "단란", "danran", "sum họp"],
  ]),
  health: pack([
    ["健康", "kenkou", "健康", "jiànkāng", "건강", "geongang", "sức khỏe"],
    ["医者", "isha", "医生", "yīshēng", "의사", "uisa", "bác sĩ"],
    ["病院", "byouin", "医院", "yīyuàn", "병원", "byeongwon", "bệnh viện"],
    ["薬", "kusuri", "药", "yào", "약", "yak", "thuốc"],
    ["熱", "netsu", "发烧", "fāshāo", "열", "yeol", "sốt"],
    ["風邪", "kaze", "感冒", "gǎnmào", "감기", "gamgi", "cảm"],
    ["頭痛", "zutsuu", "头痛", "tóutòng", "두통", "dutong", "đau đầu"],
    ["咳", "seki", "咳嗽", "késou", "기침", "gichim", "ho"],
    ["痛み", "itami", "疼痛", "téngtòng", "통증", "tongjeung", "đau"],
    ["運動", "undou", "运动", "yùndòng", "운동", "undong", "tập thể dục"],
    ["睡眠", "suimin", "睡眠", "shuìmián", "수면", "sumyeon", "giấc ngủ"],
    ["食事", "shokuji", "饮食", "yǐnshí", "식사", "siksa", "bữa ăn"],
    ["栄養", "eiyou", "营养", "yíngyǎng", "영양", "yeongyang", "dinh dưỡng"],
    ["検査", "kensa", "检查", "jiǎnchá", "검사", "geomsa", "xét nghiệm"],
    ["手術", "shujutsu", "手术", "shǒushù", "수술", "susul", "phẫu thuật"],
    ["歯", "ha", "牙", "yá", "이", "i", "răng"],
    ["目", "me", "眼睛", "yǎnjing", "눈", "nun", "mắt"],
    ["耳", "mimi", "耳朵", "ěrduo", "귀", "gwi", "tai"],
    ["心", "kokoro", "心脏", "xīnzàng", "심장", "simjang", "tim"],
    ["血圧", "ketsuatsu", "血压", "xuèyā", "혈압", "hyeorap", "huyết áp"],
    ["ストレス", "sutoresu", "压力", "yālì", "스트레스", "seuteureseu", "căng thẳng"],
    ["休憩", "kyuukei", "休息", "xiūxi", "휴식", "hyusik", "nghỉ ngơi"],
    ["救急", "kyuukyuu", "急救", "jíjiù", "응급", "eunggeup", "cấp cứu"],
    ["アレルギー", "arerugii", "过敏", "guòmǐn", "알레르기", "allereugi", "dị ứng"],
    ["ワクチン", "wakuchin", "疫苗", "yìmiáo", "백신", "baeksin", "vắc xin"],
    ["マスク", "masuku", "口罩", "kǒuzhào", "마스크", "maseukeu", "khẩu trang"],
    ["体温", "taion", "体温", "tǐwēn", "체온", "cheon", "nhiệt độ cơ thể"],
    ["呼吸", "kokyuu", "呼吸", "hūxī", "호흡", "hoheup", "hô hấp"],
    ["リハビリ", "rihabiri", "康复", "kāngfù", "재활", "jaehwal", "phục hồi"],
    ["予防", "yobou", "预防", "yùfáng", "예방", "yebang", "phòng ngừa"],
  ]),
  interview: pack([
    ["面接", "mensetsu", "面试", "miànshì", "면접", "myeonjeop", "phỏng vấn"],
    ["履歴書", "rirekisho", "简历", "jiǎnlì", "이력서", "iryeokseo", "CV"],
    ["経験", "keiken", "经验", "jīngyàn", "경험", "gyeongheom", "kinh nghiệm"],
    ["強み", "tsuyomi", "优势", "yōushì", "강점", "gangjeom", "điểm mạnh"],
    ["弱み", "yowami", "弱点", "ruòdiǎn", "약점", "yakjeom", "điểm yếu"],
    ["志望動機", "shiboudouki", "动机", "dòngjī", "지원동기", "jiwondonggi", "động lực ứng tuyển"],
    ["自己紹介", "jikoshoukai", "自我介绍", "zìwǒjièshào", "자기소개", "jagisogae", "tự giới thiệu"],
    ["質問", "shitsumon", "问题", "wèntí", "질문", "jilmun", "câu hỏi"],
    ["回答", "kaitou", "回答", "huídá", "답변", "dapbyeon", "trả lời"],
    ["給与", "kyuuyo", "薪资", "xīnzī", "급여", "geubyeo", "lương"],
    ["勤務", "kinmu", "工作", "gōngzuò", "근무", "geunmu", "làm việc"],
    ["部署", "busho", "部门", "bùmén", "부서", "buseo", "phòng ban"],
    ["役職", "yakushoku", "职位", "zhíwèi", "직책", "jikchaek", "chức vụ"],
    ["採用", "saiyou", "录用", "lùyòng", "채용", "chaeyong", "tuyển dụng"],
    ["不合格", "fugoukaku", "未通过", "wèitōngguò", "불합격", "bulhapgyeok", "không đạt"],
    ["合格", "goukaku", "通过", "tōngguò", "합격", "hapgyeok", "đạt"],
    ["準備", "junbi", "准备", "zhǔnbèi", "준비", "junbi", "chuẩn bị"],
    ["緊張", "kinchou", "紧张", "jǐnzhāng", "긴장", "ginjang", "hồi hộp"],
    ["笑顔", "egao", "微笑", "wēixiào", "미소", "miso", "nụ cười"],
    ["礼儀", "reigi", "礼貌", "lǐmào", "예의", "yeui", "lịch sự"],
    ["服装", "fukusou", "着装", "zhuózhuāng", "복장", "bokjang", "trang phục"],
    ["ポートフォリオ", "pootoforio", "作品集", "zuòpǐnjí", "포트폴리오", "poteupollio", "portfolio"],
    ["スキル", "sukiru", "技能", "jìnéng", "스킬", "seukil", "kỹ năng"],
    ["資格", "shikaku", "资格", "zīgé", "자격", "jagyeok", "chứng chỉ"],
    ["学歴", "gakureki", "学历", "xuélì", "학력", "hangnyeok", "học vấn"],
    ["転職", "tenshoku", "跳槽", "tiàocáo", "이직", "ijik", "chuyển việc"],
    ["インターン", "intaan", "实习", "shíxí", "인턴", "inteon", "thực tập"],
    ["オファー", "ofaa", "录用通知", "lùyòngtōngzhī", "오퍼", "opeo", "offer"],
    ["試用期間", "shiyoukikan", "试用期", "shìyòngqī", "수습기간", "suseupgigan", "thử việc"],
    ["入社", "nyuusha", "入职", "rùzhí", "입사", "ipsa", "nhận việc"],
  ]),
  logistics: pack([
    ["配送", "haisou", "配送", "pèisòng", "배송", "baesong", "giao hàng"],
    ["倉庫", "souko", "仓库", "cāngkù", "창고", "changgo", "kho"],
    ["荷物", "nimotsu", "货物", "huòwù", "화물", "hwamul", "hàng hóa"],
    ["トラック", "torakku", "卡车", "kǎchē", "트럭", "teureok", "xe tải"],
    ["船", "fune", "船", "chuán", "배", "bae", "tàu"],
    ["空港", "kuukou", "机场", "jīchǎng", "공항", "gonghang", "sân bay"],
    ["港", "minato", "港口", "gǎngkǒu", "항구", "hanggu", "cảng"],
    ["通関", "tsuukan", "报关", "bàoguān", "통관", "tonggwan", "thông quan"],
    ["在庫", "zaiko", "库存", "kùcún", "재고", "jaego", "tồn kho"],
    ["発送", "hassou", "发货", "fāhuò", "발송", "balsong", "gửi hàng"],
    ["到着", "touchaku", "到达", "dàodá", "도착", "dochak", "đến nơi"],
    ["遅延", "chien", "延误", "yánwù", "지연", "jiyeon", "trễ"],
    ["追跡", "tsuiseki", "追踪", "zhuīzōng", "추적", "chujeok", "theo dõi"],
    ["包装", "housou", "包装", "bāozhuāng", "포장", "pojang", "đóng gói"],
    ["ラベル", "raberu", "标签", "biāoqiān", "라벨", "rabel", "nhãn"],
    ["重量", "juuryou", "重量", "zhòngliàng", "중량", "jungnyang", "trọng lượng"],
    ["サイズ", "saizu", "尺寸", "chǐcùn", "사이즈", "saijeu", "kích cỡ"],
    ["ルート", "ruuto", "路线", "lùxiàn", "노선", "noseon", "tuyến"],
    ["運転手", "untenshu", "司机", "sījī", "운전자", "unjeonja", "tài xế"],
    ["フォークリフト", "fookurifuto", "叉车", "chāchē", "지게차", "jigecha", "xe nâng"],
    ["パレット", "paretto", "托盘", "tuōpán", "팔레트", "palleteu", "pallet"],
    ["冷蔵", "reizou", "冷藏", "lěngcáng", "냉장", "naengjang", "làm lạnh"],
    ["危険物", "kikenbutsu", "危险品", "wēixiǎnpǐn", "위험물", "wiheommul", "hàng nguy hiểm"],
    ["保険", "hoken", "保险", "bǎoxiǎn", "보험", "boheom", "bảo hiểm"],
    ["請求", "seikyuu", "账单", "zhàngdān", "청구", "cheonggu", "thanh toán"],
    ["納期", "nouki", "交货期", "jiāohuòqī", "납기", "napgi", "hạn giao"],
    ["返品", "henpin", "退货", "tuìhuò", "반품", "banpum", "trả hàng"],
    ["在庫切れ", "zaikogire", "缺货", "quēhuò", "품절", "pumjeol", "hết hàng"],
    ["積み込み", "tsumikomi", "装载", "zhuāngzài", "상차", "sangcha", "xếp hàng"],
    ["荷下ろし", "nioroshi", "卸货", "xièhuò", "하차", "hacha", "dỡ hàng"],
  ]),
  tourism: pack([
    ["旅行", "ryokou", "旅行", "lǚxíng", "여행", "yeohaeng", "du lịch"],
    ["観光", "kankou", "观光", "guānguāng", "관광", "gwangwang", "tham quan"],
    ["パスポート", "pasupooto", "护照", "hùzhào", "여권", "yeogwon", "hộ chiếu"],
    ["ビザ", "biza", "签证", "qiānzhèng", "비자", "bija", "visa"],
    ["切符", "kippu", "票", "piào", "표", "pyo", "vé"],
    ["地図", "chizu", "地图", "dìtú", "지도", "jido", "bản đồ"],
    ["ガイド", "gaido", "导游", "dǎoyóu", "가이드", "gaideu", "hướng dẫn viên"],
    ["観光地", "kankouchi", "景点", "jǐngdiǎn", "관광지", "gwangwangji", "điểm đến"],
    ["写真", "shashin", "拍照", "pāizhào", "사진", "sajin", "chụp ảnh"],
    ["お土産", "omiyage", "纪念品", "jìniànpǐn", "기념품", "ginyeompum", "quà lưu niệm"],
    ["ホテル", "hoteru", "旅馆", "lǚguǎn", "호텔", "hotel", "khách sạn"],
    ["空港", "kuukou", "机场", "jīchǎng", "공항", "gonghang", "sân bay"],
    ["電車", "densha", "地铁", "dìtiě", "지하철", "jihacheol", "tàu điện"],
    ["バス", "basu", "公交", "gōngjiāo", "버스", "beoseu", "xe buýt"],
    ["タクシー", "takushii", "出租", "chūzū", "택시", "taeksi", "taxi"],
    ["予約", "yoyaku", "预订", "yùdìng", "예약", "yeyak", "đặt chỗ"],
    ["日程", "nittei", "行程", "xíngchéng", "일정", "iljeong", "lịch trình"],
    ["景色", "keshiki", "风景", "fēngjǐng", "경치", "gyeongchi", "phong cảnh"],
    ["海", "umi", "海边", "hǎibiān", "바다", "bada", "biển"],
    ["山", "yama", "山", "shān", "산", "san", "núi"],
    ["博物館", "hakubutsukan", "博物馆", "bówùguǎn", "박물관", "bangmulgwan", "bảo tàng"],
    ["寺", "tera", "寺庙", "sìmiào", "절", "jeol", "chùa"],
    ["城", "shiro", "城堡", "chéngbǎo", "성", "seong", "lâu đài"],
    ["祭り", "matsuri", "节日", "jiérì", "축제", "chukje", "lễ hội"],
    ["料理", "ryouri", "美食", "měishí", "요리", "yori", "ẩm thực"],
    ["通貨", "tsuuka", "货币", "huòbì", "통화", "tonghwa", "tiền tệ"],
    ["両替", "ryougae", "换汇", "huànhuì", "환전", "hwanjeon", "đổi tiền"],
    ["迷子", "maigo", "迷路", "mílù", "길잃음", "girireum", "lạc đường"],
    ["休憩", "kyuukei", "休息", "xiūxi", "휴식", "hyusik", "nghỉ"],
    ["帰国", "kikoku", "回国", "huíguó", "귀국", "gwiguk", "về nước"],
  ]),
};

function pack(rows) {
  return rows.map(([jw, jipa, zw, zipa, kw, kipa, m]) => ({
    m,
    ja: [jw, jipa, [...jw]],
    zh: [zw, zipa, [...zw]],
    ko: [kw, kipa, [...kw]],
  }));
}

const SENT = {
  ja: [
    (w) => [`私は毎日「${w}」について話します。`, `Tôi nói về “${w}” mỗi ngày.`],
    (w) => [`今日は「${w}」を練習しましょう。`, `Hôm nay hãy luyện “${w}”.`],
    (w) => [`「${w}」は大切な言葉です。`, `“${w}” là từ quan trọng.`],
  ],
  zh: [
    (w) => [`我每天都会用到“${w}”。`, `Tôi dùng “${w}” mỗi ngày.`],
    (w) => [`今天我们练习“${w}”。`, `Hôm nay chúng ta luyện “${w}”.`],
    (w) => [`“${w}”是一个重要的词。`, `“${w}” là một từ quan trọng.`],
  ],
  ko: [
    (w) => [`저는 매일 “${w}”에 대해 이야기해요.`, `Tôi nói về “${w}” mỗi ngày.`],
    (w) => [`오늘은 “${w}”를 연습해요.`, `Hôm nay hãy luyện “${w}”.`],
    (w) => [`“${w}”는 중요한 말이에요.`, `“${w}” là từ quan trọng.`],
  ],
};

const FILL = {
  ja: (w) => [`文の中で ____ を使ってください。`, `Điền từ thích hợp.`, w],
  zh: (w) => [`请在句子里使用____。`, `Điền từ thích hợp.`, w],
  ko: (w) => [`문장에서 ____을/를 사용하세요.`, `Điền từ thích hợp.`, w],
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

function entryAt(topic, index0) {
  const pool = POOLS[topic];
  if (!pool?.length) throw new Error(`Missing pool: ${topic}`);
  return pool[index0 % pool.length];
}

function makeWordCard(locale, act, topic, level, entry, idx) {
  const form = formOf(entry, locale);
  const variant = SENT[locale][(idx - 1) % SENT[locale].length];
  const [long, longVi] = variant(form.w);
  const code = TOPIC_CODE[topic];
  return {
    id: `${locale.toUpperCase()}-R${act}-${code}-${level[0].toUpperCase()}${String(idx).padStart(2, "0")}`,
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
    pronunciationTip: `Focus on ${form.w} (${form.ipa})`,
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
  const [blank, clue, answer] = FILL[locale](form.w);
  const code = TOPIC_CODE[topic];
  return {
    id: `${locale.toUpperCase()}-R3-${code}-${level[0].toUpperCase()}${String(idx).padStart(2, "0")}`,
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
    sampleAnswer: blank.replace("____", answer),
    upgradeVocab: null,
    hintKeywords: null,
  };
}

function makeStudioCard(locale, topic, level, entry, idx) {
  const form = formOf(entry, locale);
  const st = STUDIO[locale];
  const code = TOPIC_CODE[topic];
  return {
    id: `${locale.toUpperCase()}-R4-${code}-${level[0].toUpperCase()}${String(idx).padStart(2, "0")}`,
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

function enCellTargets() {
  const map = new Map();
  for (const q of EN.questions) {
    const k = `${q.act}|${q.topic}|${q.level}`;
    map.set(k, (map.get(k) || 0) + 1);
  }
  return map;
}

function buildLocale(locale) {
  const targets = enCellTargets();
  const questions = [];
  const topics = Object.keys(TOPIC_CODE);

  for (const topic of topics) {
    for (const level of LEVELS) {
      for (const act of [1, 2, 3, 4]) {
        const need = targets.get(`${act}|${topic}|${level}`) || 10;
        for (let n = 1; n <= need; n += 1) {
          const entry = entryAt(topic, n - 1 + (level === "medium" ? 10 : level === "hard" ? 20 : 0));
          if (act === 1 || act === 2) {
            questions.push(makeWordCard(locale, act, topic, level, entry, n));
          } else if (act === 3) {
            questions.push(makeFillCard(locale, topic, level, entry, n));
          } else {
            questions.push(makeStudioCard(locale, topic, level, entry, n));
          }
        }
      }
    }
  }

  const meta = {
    game: `Speak Quest ${locale.toUpperCase()}`,
    version: "4.2-cjk-parity",
    locale,
    totalQuestions: questions.length,
    minPerCell: 10,
    mirroredFrom: "speak-quest-full-bank-v3.json",
    acts: {
      1: {
        name: "Cổng Khởi Động",
        skill: "ipa",
        count: questions.filter((q) => q.act === 1).length,
        pointsPerQuestion: 10,
        maxPoints: 40,
      },
      2: {
        name: "Tháp Nhịp Điệu",
        skill: "stress",
        count: questions.filter((q) => q.act === 2).length,
        pointsPerQuestion: 20,
        maxPoints: 80,
      },
      3: {
        name: "Phòng Giải Mã",
        skill: "context",
        count: questions.filter((q) => q.act === 3).length,
        pointsPerQuestion: 30,
        maxPoints: 120,
      },
      4: {
        name: "Đấu Trường Studio",
        skill: "communication",
        count: questions.filter((q) => q.act === 4).length,
        pointsPerQuestion: 40,
        maxPoints: 160,
      },
    },
  };
  return { meta, questions };
}

const targets = enCellTargets();
console.log("EN cells", targets.size, "EN total", EN.questions.length);

for (const locale of LOCALES) {
  const bank = buildLocale(locale);
  let short = 0;
  for (const [k, need] of targets) {
    const [act, topic, level] = k.split("|");
    const n = bank.questions.filter(
      (q) => String(q.act) === act && q.topic === topic && q.level === level,
    ).length;
    if (n < need) short += 1;
  }
  const out = path.join(ROOT, `src/data/speak-quest-bank-${locale}.json`);
  fs.writeFileSync(out, JSON.stringify(bank, null, 2) + "\n");
  console.log({
    locale,
    total: bank.questions.length,
    shortCells: short,
    topics: [...new Set(bank.questions.map((q) => q.topic))].sort().join(","),
  });
}
