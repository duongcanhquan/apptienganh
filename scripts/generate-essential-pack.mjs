/**
 * Generates Speak Quest essential vocab + sample-sentence pack
 * and merges into speak-quest-full-bank-v3.json (keeps original IDs).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const bankPath = path.join(root, "src/data/speak-quest-full-bank-v3.json");

const TOPICS = [
  "general",
  "campus",
  "interview",
  "office",
  "hospitality",
  "tech",
];

/** [word, ipa, meaningVi, syllables[], stressIndex, topic, level] */
const VOCAB = [
  // Everyday essentials
  ["hello", "/həˈləʊ/", "xin chào", ["hel", "lo"], 1, "general", "easy"],
  ["goodbye", "/ˌɡʊdˈbaɪ/", "tạm biệt", ["good", "bye"], 1, "general", "easy"],
  ["please", "/pliːz/", "làm ơn", ["please"], 0, "general", "easy"],
  ["thanks", "/θæŋks/", "cảm ơn", ["thanks"], 0, "general", "easy"],
  ["sorry", "/ˈsɒri/", "xin lỗi", ["sor", "ry"], 0, "general", "easy"],
  ["yes", "/jes/", "có", ["yes"], 0, "general", "easy"],
  ["no", "/nəʊ/", "không", ["no"], 0, "general", "easy"],
  ["help", "/help/", "giúp đỡ", ["help"], 0, "general", "easy"],
  ["name", "/neɪm/", "tên", ["name"], 0, "general", "easy"],
  ["friend", "/frend/", "bạn bè", ["friend"], 0, "general", "easy"],
  ["family", "/ˈfæməli/", "gia đình", ["fam", "i", "ly"], 0, "general", "easy"],
  ["home", "/həʊm/", "nhà", ["home"], 0, "general", "easy"],
  ["time", "/taɪm/", "thời gian", ["time"], 0, "general", "easy"],
  ["today", "/təˈdeɪ/", "hôm nay", ["to", "day"], 1, "general", "easy"],
  ["tomorrow", "/təˈmɒrəʊ/", "ngày mai", ["to", "mor", "row"], 1, "general", "medium"],
  ["yesterday", "/ˈjestədeɪ/", "hôm qua", ["yes", "ter", "day"], 0, "general", "medium"],
  ["morning", "/ˈmɔːnɪŋ/", "buổi sáng", ["mor", "ning"], 0, "general", "easy"],
  ["afternoon", "/ˌɑːftəˈnuːn/", "buổi chiều", ["af", "ter", "noon"], 2, "general", "medium"],
  ["evening", "/ˈiːvnɪŋ/", "buổi tối", ["eve", "ning"], 0, "general", "easy"],
  ["night", "/naɪt/", "đêm", ["night"], 0, "general", "easy"],
  ["week", "/wiːk/", "tuần", ["week"], 0, "general", "easy"],
  ["month", "/mʌnθ/", "tháng", ["month"], 0, "general", "easy"],
  ["year", "/jɪə/", "năm", ["year"], 0, "general", "easy"],
  ["money", "/ˈmʌni/", "tiền", ["mon", "ey"], 0, "general", "easy"],
  ["price", "/praɪs/", "giá", ["price"], 0, "general", "easy"],
  ["food", "/fuːd/", "thức ăn", ["food"], 0, "general", "easy"],
  ["drink", "/drɪŋk/", "đồ uống", ["drink"], 0, "general", "easy"],
  ["water", "/ˈwɔːtə/", "nước", ["wa", "ter"], 0, "general", "easy"],
  ["coffee", "/ˈkɒfi/", "cà phê", ["cof", "fee"], 0, "hospitality", "easy"],
  ["tea", "/tiː/", "trà", ["tea"], 0, "hospitality", "easy"],
  ["breakfast", "/ˈbrekfəst/", "bữa sáng", ["break", "fast"], 0, "general", "easy"],
  ["lunch", "/lʌntʃ/", "bữa trưa", ["lunch"], 0, "general", "easy"],
  ["dinner", "/ˈdɪnə/", "bữa tối", ["din", "ner"], 0, "general", "easy"],
  ["phone", "/fəʊn/", "điện thoại", ["phone"], 0, "tech", "easy"],
  ["message", "/ˈmesɪdʒ/", "tin nhắn", ["mes", "sage"], 0, "tech", "easy"],
  ["email", "/ˈiːmeɪl/", "email", ["e", "mail"], 0, "office", "easy"],
  ["internet", "/ˈɪntənet/", "internet", ["in", "ter", "net"], 0, "tech", "easy"],
  ["password", "/ˈpɑːswɜːd/", "mật khẩu", ["pass", "word"], 0, "tech", "medium"],
  ["computer", "/kəmˈpjuːtə/", "máy tính", ["com", "pu", "ter"], 1, "tech", "easy"],
  ["laptop", "/ˈlæptɒp/", "máy tính xách tay", ["lap", "top"], 0, "tech", "easy"],
  ["website", "/ˈwebsaɪt/", "trang web", ["web", "site"], 0, "tech", "easy"],
  ["software", "/ˈsɒftweə/", "phần mềm", ["soft", "ware"], 0, "tech", "medium"],
  ["update", "/ʌpˈdeɪt/", "cập nhật", ["up", "date"], 1, "tech", "medium"],
  ["download", "/ˌdaʊnˈləʊd/", "tải xuống", ["down", "load"], 1, "tech", "medium"],
  ["upload", "/ˌʌpˈləʊd/", "tải lên", ["up", "load"], 1, "tech", "medium"],
  ["account", "/əˈkaʊnt/", "tài khoản", ["ac", "count"], 1, "tech", "medium"],
  ["login", "/ˈlɒɡɪn/", "đăng nhập", ["log", "in"], 0, "tech", "easy"],
  ["offline", "/ˌɒfˈlaɪn/", "ngoại tuyến", ["off", "line"], 1, "tech", "medium"],
  ["online", "/ˌɒnˈlaɪn/", "trực tuyến", ["on", "line"], 1, "tech", "easy"],
  // Campus
  ["student", "/ˈstjuːdənt/", "sinh viên", ["stu", "dent"], 0, "campus", "easy"],
  ["teacher", "/ˈtiːtʃə/", "giáo viên", ["tea", "cher"], 0, "campus", "easy"],
  ["class", "/klɑːs/", "lớp học", ["class"], 0, "campus", "easy"],
  ["lesson", "/ˈlesən/", "bài học", ["les", "son"], 0, "campus", "easy"],
  ["homework", "/ˈhəʊmwɜːk/", "bài tập về nhà", ["home", "work"], 0, "campus", "easy"],
  ["exam", "/ɪɡˈzæm/", "kỳ thi", ["ex", "am"], 1, "campus", "easy"],
  ["test", "/test/", "bài kiểm tra", ["test"], 0, "campus", "easy"],
  ["grade", "/ɡreɪd/", "điểm số", ["grade"], 0, "campus", "easy"],
  ["subject", "/ˈsʌbdʒɪkt/", "môn học", ["sub", "ject"], 0, "campus", "easy"],
  ["library", "/ˈlaɪbrəri/", "thư viện", ["li", "bra", "ry"], 0, "campus", "medium"],
  ["campus", "/ˈkæmpəs/", "khuôn viên trường", ["cam", "pus"], 0, "campus", "easy"],
  ["lecture", "/ˈlektʃə/", "bài giảng", ["lec", "ture"], 0, "campus", "medium"],
  ["assignment", "/əˈsaɪnmənt/", "bài tập lớn", ["as", "sign", "ment"], 1, "campus", "medium"],
  ["deadline", "/ˈdedlaɪn/", "hạn chót", ["dead", "line"], 0, "campus", "medium"],
  ["scholarship", "/ˈskɒləʃɪp/", "học bổng", ["schol", "ar", "ship"], 0, "campus", "hard"],
  ["semester", "/sɪˈmestə/", "học kỳ", ["se", "mes", "ter"], 1, "campus", "medium"],
  ["presentation", "/ˌprezənˈteɪʃən/", "thuyết trình", ["pre", "sen", "ta", "tion"], 2, "campus", "hard"],
  ["project", "/ˈprɒdʒekt/", "dự án", ["proj", "ect"], 0, "campus", "medium"],
  ["research", "/rɪˈsɜːtʃ/", "nghiên cứu", ["re", "search"], 1, "campus", "hard"],
  ["notebook", "/ˈnəʊtbʊk/", "vở ghi", ["note", "book"], 0, "campus", "easy"],
  ["pen", "/pen/", "bút", ["pen"], 0, "campus", "easy"],
  ["bag", "/bæɡ/", "túi/cặp", ["bag"], 0, "campus", "easy"],
  ["break", "/breɪk/", "giờ nghỉ", ["break"], 0, "campus", "easy"],
  ["attendance", "/əˈtendəns/", "điểm danh", ["at", "ten", "dance"], 1, "campus", "hard"],
  ["certificate", "/səˈtɪfɪkət/", "chứng chỉ", ["cer", "tif", "i", "cate"], 1, "campus", "hard"],
  // Interview / career
  ["interview", "/ˈɪntəvjuː/", "phỏng vấn", ["in", "ter", "view"], 0, "interview", "medium"],
  ["resume", "/ˈrezjumeɪ/", "CV", ["re", "su", "me"], 0, "interview", "medium"],
  ["skill", "/skɪl/", "kỹ năng", ["skill"], 0, "interview", "easy"],
  ["experience", "/ɪkˈspɪəriəns/", "kinh nghiệm", ["ex", "pe", "ri", "ence"], 1, "interview", "hard"],
  ["strength", "/streŋθ/", "điểm mạnh", ["strength"], 0, "interview", "medium"],
  ["weakness", "/ˈwiːknəs/", "điểm yếu", ["weak", "ness"], 0, "interview", "medium"],
  ["salary", "/ˈsæləri/", "mức lương", ["sal", "a", "ry"], 0, "interview", "medium"],
  ["position", "/pəˈzɪʃən/", "vị trí", ["po", "si", "tion"], 1, "interview", "medium"],
  ["company", "/ˈkʌmpəni/", "công ty", ["com", "pa", "ny"], 0, "interview", "easy"],
  ["manager", "/ˈmænɪdʒə/", "quản lý", ["man", "a", "ger"], 0, "interview", "easy"],
  ["teamwork", "/ˈtiːmwɜːk/", "làm việc nhóm", ["team", "work"], 0, "interview", "medium"],
  ["goal", "/ɡəʊl/", "mục tiêu", ["goal"], 0, "interview", "easy"],
  ["challenge", "/ˈtʃælɪndʒ/", "thách thức", ["chal", "lenge"], 0, "interview", "medium"],
  ["success", "/səkˈses/", "thành công", ["suc", "cess"], 1, "interview", "medium"],
  ["confident", "/ˈkɒnfɪdənt/", "tự tin", ["con", "fi", "dent"], 0, "interview", "medium"],
  ["professional", "/prəˈfeʃənəl/", "chuyên nghiệp", ["pro", "fes", "sion", "al"], 1, "interview", "hard"],
  ["responsible", "/rɪˈspɒnsəbəl/", "có trách nhiệm", ["re", "spon", "si", "ble"], 1, "interview", "hard"],
  ["opportunity", "/ˌɒpəˈtjuːnəti/", "cơ hội", ["op", "por", "tu", "ni", "ty"], 2, "interview", "hard"],
  ["hire", "/haɪə/", "tuyển dụng", ["hire"], 0, "interview", "easy"],
  ["apply", "/əˈplaɪ/", "ứng tuyển", ["ap", "ply"], 1, "interview", "easy"],
  ["candidate", "/ˈkændɪdət/", "ứng viên", ["can", "di", "date"], 0, "interview", "medium"],
  ["reference", "/ˈrefrəns/", "người giới thiệu", ["ref", "er", "ence"], 0, "interview", "hard"],
  ["internship", "/ˈɪntɜːnʃɪp/", "thực tập", ["in", "tern", "ship"], 0, "interview", "medium"],
  // Office
  ["meeting", "/ˈmiːtɪŋ/", "cuộc họp", ["meet", "ing"], 0, "office", "easy"],
  ["schedule", "/ˈʃedjuːl/", "lịch trình", ["sched", "ule"], 0, "office", "medium"],
  ["report", "/rɪˈpɔːt/", "báo cáo", ["re", "port"], 1, "office", "easy"],
  ["document", "/ˈdɒkjəmənt/", "tài liệu", ["doc", "u", "ment"], 0, "office", "medium"],
  ["client", "/ˈklaɪənt/", "khách hàng", ["cli", "ent"], 0, "office", "easy"],
  ["customer", "/ˈkʌstəmə/", "khách hàng", ["cus", "tom", "er"], 0, "office", "easy"],
  ["service", "/ˈsɜːvɪs/", "dịch vụ", ["ser", "vice"], 0, "office", "easy"],
  ["office", "/ˈɒfɪs/", "văn phòng", ["of", "fice"], 0, "office", "easy"],
  ["colleague", "/ˈkɒliːɡ/", "đồng nghiệp", ["col", "league"], 0, "office", "medium"],
  ["boss", "/bɒs/", "sếp", ["boss"], 0, "office", "easy"],
  ["task", "/tɑːsk/", "nhiệm vụ", ["task"], 0, "office", "easy"],
  ["priority", "/praɪˈɒrəti/", "ưu tiên", ["pri", "or", "i", "ty"], 1, "office", "hard"],
  ["budget", "/ˈbʌdʒɪt/", "ngân sách", ["bud", "get"], 0, "office", "medium"],
  ["invoice", "/ˈɪnvɔɪs/", "hóa đơn", ["in", "voice"], 0, "office", "medium"],
  ["contract", "/ˈkɒntrækt/", "hợp đồng", ["con", "tract"], 0, "office", "medium"],
  ["agreement", "/əˈɡriːmənt/", "thỏa thuận", ["a", "gree", "ment"], 1, "office", "medium"],
  ["feedback", "/ˈfiːdbæk/", "phản hồi", ["feed", "back"], 0, "office", "medium"],
  ["progress", "/ˈprəʊɡres/", "tiến độ", ["prog", "ress"], 0, "office", "medium"],
  ["delay", "/dɪˈleɪ/", "trì hoãn", ["de", "lay"], 1, "office", "easy"],
  ["urgent", "/ˈɜːdʒənt/", "khẩn cấp", ["ur", "gent"], 0, "office", "medium"],
  ["available", "/əˈveɪləbəl/", "có sẵn/rảnh", ["a", "vail", "a", "ble"], 1, "office", "hard"],
  ["confirm", "/kənˈfɜːm/", "xác nhận", ["con", "firm"], 1, "office", "easy"],
  ["cancel", "/ˈkænsəl/", "hủy", ["can", "cel"], 0, "office", "easy"],
  ["reschedule", "/ˌriːˈʃedjuːl/", "đổi lịch", ["re", "sched", "ule"], 1, "office", "hard"],
  ["agenda", "/əˈdʒendə/", "chương trình họp", ["a", "gen", "da"], 1, "office", "medium"],
  ["minutes", "/ˈmɪnɪts/", "biên bản họp", ["min", "utes"], 0, "office", "medium"],
  // Hospitality
  ["hotel", "/həʊˈtel/", "khách sạn", ["ho", "tel"], 1, "hospitality", "easy"],
  ["guest", "/ɡest/", "khách", ["guest"], 0, "hospitality", "easy"],
  ["room", "/ruːm/", "phòng", ["room"], 0, "hospitality", "easy"],
  ["reservation", "/ˌrezəˈveɪʃən/", "đặt chỗ", ["res", "er", "va", "tion"], 2, "hospitality", "hard"],
  ["booking", "/ˈbʊkɪŋ/", "đặt phòng", ["book", "ing"], 0, "hospitality", "easy"],
  ["checkin", "/ˈtʃekɪn/", "nhận phòng", ["check", "in"], 0, "hospitality", "easy"],
  ["checkout", "/ˈtʃekaʊt/", "trả phòng", ["check", "out"], 0, "hospitality", "easy"],
  ["lobby", "/ˈlɒbi/", "sảnh", ["lob", "by"], 0, "hospitality", "easy"],
  ["menu", "/ˈmenjuː/", "thực đơn", ["men", "u"], 0, "hospitality", "easy"],
  ["order", "/ˈɔːdə/", "gọi món/đơn hàng", ["or", "der"], 0, "hospitality", "easy"],
  ["bill", "/bɪl/", "hóa đơn", ["bill"], 0, "hospitality", "easy"],
  ["receipt", "/rɪˈsiːt/", "biên lai", ["re", "ceipt"], 1, "hospitality", "medium"],
  ["waiter", "/ˈweɪtə/", "bồi bàn nam", ["wai", "ter"], 0, "hospitality", "easy"],
  ["reception", "/rɪˈsepʃən/", "lễ tân", ["re", "cep", "tion"], 1, "hospitality", "medium"],
  ["luggage", "/ˈlʌɡɪdʒ/", "hành lý", ["lug", "gage"], 0, "hospitality", "medium"],
  ["towel", "/ˈtaʊəl/", "khăn", ["tow", "el"], 0, "hospitality", "easy"],
  ["wifi", "/ˈwaɪfaɪ/", "wifi", ["wi", "fi"], 0, "hospitality", "easy"],
  ["complaint", "/kəmˈpleɪnt/", "khiếu nại", ["com", "plaint"], 1, "hospitality", "hard"],
  ["apology", "/əˈpɒlədʒi/", "lời xin lỗi", ["a", "pol", "o", "gy"], 1, "hospitality", "hard"],
  ["recommend", "/ˌrekəˈmend/", "giới thiệu", ["rec", "om", "mend"], 2, "hospitality", "medium"],
  ["delicious", "/dɪˈlɪʃəs/", "ngon", ["de", "li", "cious"], 1, "hospitality", "medium"],
  ["spicy", "/ˈspaɪsi/", "cay", ["spi", "cy"], 0, "hospitality", "easy"],
  ["vegetarian", "/ˌvedʒəˈteəriən/", "ăn chay", ["veg", "e", "tar", "i", "an"], 2, "hospitality", "hard"],
  // More general / verbs / adjectives
  ["arrive", "/əˈraɪv/", "đến", ["ar", "rive"], 1, "general", "easy"],
  ["leave", "/liːv/", "rời đi", ["leave"], 0, "general", "easy"],
  ["wait", "/weɪt/", "chờ", ["wait"], 0, "general", "easy"],
  ["start", "/stɑːt/", "bắt đầu", ["start"], 0, "general", "easy"],
  ["finish", "/ˈfɪnɪʃ/", "kết thúc", ["fin", "ish"], 0, "general", "easy"],
  ["open", "/ˈəʊpən/", "mở", ["o", "pen"], 0, "general", "easy"],
  ["close", "/kləʊz/", "đóng", ["close"], 0, "general", "easy"],
  ["need", "/niːd/", "cần", ["need"], 0, "general", "easy"],
  ["want", "/wɒnt/", "muốn", ["want"], 0, "general", "easy"],
  ["like", "/laɪk/", "thích", ["like"], 0, "general", "easy"],
  ["love", "/lʌv/", "yêu thích", ["love"], 0, "general", "easy"],
  ["think", "/θɪŋk/", "nghĩ", ["think"], 0, "general", "easy"],
  ["know", "/nəʊ/", "biết", ["know"], 0, "general", "easy"],
  ["understand", "/ˌʌndəˈstænd/", "hiểu", ["un", "der", "stand"], 2, "general", "medium"],
  ["explain", "/ɪkˈspleɪn/", "giải thích", ["ex", "plain"], 1, "general", "medium"],
  ["remember", "/rɪˈmembə/", "nhớ", ["re", "mem", "ber"], 1, "general", "medium"],
  ["forget", "/fəˈɡet/", "quên", ["for", "get"], 1, "general", "easy"],
  ["choose", "/tʃuːz/", "chọn", ["choose"], 0, "general", "easy"],
  ["decide", "/dɪˈsaɪd/", "quyết định", ["de", "cide"], 1, "general", "medium"],
  ["improve", "/ɪmˈpruːv/", "cải thiện", ["im", "prove"], 1, "general", "medium"],
  ["practice", "/ˈpræktɪs/", "luyện tập", ["prac", "tice"], 0, "campus", "easy"],
  ["speak", "/spiːk/", "nói", ["speak"], 0, "campus", "easy"],
  ["listen", "/ˈlɪsən/", "nghe", ["lis", "ten"], 0, "campus", "easy"],
  ["read", "/riːd/", "đọc", ["read"], 0, "campus", "easy"],
  ["write", "/raɪt/", "viết", ["write"], 0, "campus", "easy"],
  ["ask", "/ɑːsk/", "hỏi", ["ask"], 0, "general", "easy"],
  ["answer", "/ˈɑːnsə/", "trả lời", ["an", "swer"], 0, "general", "easy"],
  ["question", "/ˈkwestʃən/", "câu hỏi", ["ques", "tion"], 0, "general", "easy"],
  ["problem", "/ˈprɒbləm/", "vấn đề", ["prob", "lem"], 0, "general", "easy"],
  ["solution", "/səˈluːʃən/", "giải pháp", ["so", "lu", "tion"], 1, "office", "medium"],
  ["idea", "/aɪˈdɪə/", "ý tưởng", ["i", "de", "a"], 1, "general", "easy"],
  ["important", "/ɪmˈpɔːtənt/", "quan trọng", ["im", "por", "tant"], 1, "general", "medium"],
  ["necessary", "/ˈnesəsəri/", "cần thiết", ["nec", "es", "sa", "ry"], 0, "general", "hard"],
  ["possible", "/ˈpɒsəbəl/", "có thể", ["pos", "si", "ble"], 0, "general", "medium"],
  ["difficult", "/ˈdɪfɪkəlt/", "khó", ["dif", "fi", "cult"], 0, "general", "medium"],
  ["easy", "/ˈiːzi/", "dễ", ["ea", "sy"], 0, "general", "easy"],
  ["busy", "/ˈbɪzi/", "bận", ["bus", "y"], 0, "general", "easy"],
  ["free", "/friː/", "rảnh/miễn phí", ["free"], 0, "general", "easy"],
  ["ready", "/ˈredi/", "sẵn sàng", ["read", "y"], 0, "general", "easy"],
  ["late", "/leɪt/", "muộn", ["late"], 0, "general", "easy"],
  ["early", "/ˈɜːli/", "sớm", ["ear", "ly"], 0, "general", "easy"],
  ["fast", "/fɑːst/", "nhanh", ["fast"], 0, "general", "easy"],
  ["slow", "/sləʊ/", "chậm", ["slow"], 0, "general", "easy"],
  ["clear", "/klɪə/", "rõ ràng", ["clear"], 0, "general", "easy"],
  ["correct", "/kəˈrekt/", "đúng", ["cor", "rect"], 1, "general", "easy"],
  ["wrong", "/rɒŋ/", "sai", ["wrong"], 0, "general", "easy"],
  ["safe", "/seɪf/", "an toàn", ["safe"], 0, "general", "easy"],
  ["careful", "/ˈkeəfəl/", "cẩn thận", ["care", "ful"], 0, "general", "easy"],
  ["polite", "/pəˈlaɪt/", "lịch sự", ["po", "lite"], 1, "general", "medium"],
  ["friendly", "/ˈfrendli/", "thân thiện", ["friend", "ly"], 0, "general", "easy"],
  ["useful", "/ˈjuːsfəl/", "hữu ích", ["use", "ful"], 0, "general", "easy"],
  ["famous", "/ˈfeɪməs/", "nổi tiếng", ["fa", "mous"], 0, "general", "easy"],
  ["beautiful", "/ˈbjuːtɪfəl/", "đẹp", ["beau", "ti", "ful"], 0, "general", "medium"],
  ["comfortable", "/ˈkʌmftəbəl/", "thoải mái", ["com", "fort", "a", "ble"], 0, "hospitality", "hard"],
  ["expensive", "/ɪkˈspensɪv/", "đắt", ["ex", "pen", "sive"], 1, "general", "medium"],
  ["cheap", "/tʃiːp/", "rẻ", ["cheap"], 0, "general", "easy"],
  ["enough", "/ɪˈnʌf/", "đủ", ["e", "nough"], 1, "general", "easy"],
  ["together", "/təˈɡeðə/", "cùng nhau", ["to", "geth", "er"], 1, "general", "easy"],
  ["again", "/əˈɡen/", "lại lần nữa", ["a", "gain"], 1, "general", "easy"],
  ["always", "/ˈɔːlweɪz/", "luôn luôn", ["al", "ways"], 0, "general", "easy"],
  ["usually", "/ˈjuːʒuəli/", "thường thường", ["u", "su", "al", "ly"], 0, "general", "medium"],
  ["sometimes", "/ˈsʌmtaɪmz/", "thỉnh thoảng", ["some", "times"], 0, "general", "easy"],
  ["never", "/ˈnevə/", "không bao giờ", ["nev", "er"], 0, "general", "easy"],
  ["before", "/bɪˈfɔː/", "trước", ["be", "fore"], 1, "general", "easy"],
  ["after", "/ˈɑːftə/", "sau", ["af", "ter"], 0, "general", "easy"],
  ["during", "/ˈdjʊərɪŋ/", "trong lúc", ["dur", "ing"], 0, "general", "medium"],
  ["between", "/bɪˈtwiːn/", "giữa", ["be", "tween"], 1, "general", "easy"],
  ["without", "/wɪˈðaʊt/", "không có", ["with", "out"], 1, "general", "easy"],
  ["because", "/bɪˈkɒz/", "bởi vì", ["be", "cause"], 1, "general", "easy"],
  ["although", "/ɔːlˈðəʊ/", "mặc dù", ["al", "though"], 1, "general", "hard"],
  ["however", "/haʊˈevə/", "tuy nhiên", ["how", "ev", "er"], 1, "general", "medium"],
  ["therefore", "/ˈðeəfɔː/", "do đó", ["there", "fore"], 0, "office", "hard"],
  ["example", "/ɪɡˈzɑːmpəl/", "ví dụ", ["ex", "am", "ple"], 1, "campus", "easy"],
  ["information", "/ˌɪnfəˈmeɪʃən/", "thông tin", ["in", "for", "ma", "tion"], 2, "general", "hard"],
  ["communication", "/kəˌmjuːnɪˈkeɪʃən/", "giao tiếp", ["com", "mu", "ni", "ca", "tion"], 3, "interview", "hard"],
  ["environment", "/ɪnˈvaɪrənmənt/", "môi trường", ["en", "vi", "ron", "ment"], 1, "general", "hard"],
  ["development", "/dɪˈveləpmənt/", "phát triển", ["de", "vel", "op", "ment"], 1, "office", "hard"],
  ["organization", "/ˌɔːɡənaɪˈzeɪʃən/", "tổ chức", ["or", "gan", "i", "za", "tion"], 3, "office", "hard"],
  ["responsibility", "/rɪˌspɒnsəˈbɪləti/", "trách nhiệm", ["re", "spon", "si", "bil", "i", "ty"], 3, "interview", "hard"],
  ["pronunciation", "/prəˌnʌnsiˈeɪʃən/", "phát âm", ["pro", "nun", "ci", "a", "tion"], 3, "campus", "hard"],
  ["conversation", "/ˌkɒnvəˈseɪʃən/", "hội thoại", ["con", "ver", "sa", "tion"], 2, "general", "hard"],
  ["appointment", "/əˈpɔɪntmənt/", "cuộc hẹn", ["ap", "point", "ment"], 1, "office", "medium"],
  ["direction", "/dəˈrekʃən/", "hướng đi", ["di", "rec", "tion"], 1, "general", "medium"],
  ["address", "/əˈdres/", "địa chỉ", ["ad", "dress"], 1, "general", "easy"],
  ["number", "/ˈnʌmbə/", "số", ["num", "ber"], 0, "general", "easy"],
  ["people", "/ˈpiːpəl/", "mọi người", ["peo", "ple"], 0, "general", "easy"],
  ["person", "/ˈpɜːsən/", "người", ["per", "son"], 0, "general", "easy"],
  ["place", "/pleɪs/", "nơi chốn", ["place"], 0, "general", "easy"],
  ["city", "/ˈsɪti/", "thành phố", ["ci", "ty"], 0, "general", "easy"],
  ["country", "/ˈkʌntri/", "quốc gia", ["coun", "try"], 0, "general", "easy"],
  ["language", "/ˈlæŋɡwɪdʒ/", "ngôn ngữ", ["lan", "guage"], 0, "campus", "easy"],
  ["english", "/ˈɪŋɡlɪʃ/", "tiếng Anh", ["eng", "lish"], 0, "campus", "easy"],
  ["vietnamese", "/ˌvjetnəˈmiːz/", "tiếng Việt", ["viet", "na", "mese"], 2, "campus", "hard"],
  ["travel", "/ˈtrævəl/", "du lịch", ["trav", "el"], 0, "hospitality", "easy"],
  ["ticket", "/ˈtɪkɪt/", "vé", ["tick", "et"], 0, "hospitality", "easy"],
  ["passport", "/ˈpɑːspɔːt/", "hộ chiếu", ["pass", "port"], 0, "hospitality", "medium"],
  ["airport", "/ˈeəpɔːt/", "sân bay", ["air", "port"], 0, "hospitality", "easy"],
  ["station", "/ˈsteɪʃən/", "nhà ga", ["sta", "tion"], 0, "general", "easy"],
  ["hospital", "/ˈhɒspɪtəl/", "bệnh viện", ["hos", "pi", "tal"], 0, "general", "easy"],
  ["doctor", "/ˈdɒktə/", "bác sĩ", ["doc", "tor"], 0, "general", "easy"],
  ["medicine", "/ˈmedsən/", "thuốc", ["med", "i", "cine"], 0, "general", "medium"],
  ["health", "/helθ/", "sức khỏe", ["health"], 0, "general", "easy"],
  ["weather", "/ˈweðə/", "thời tiết", ["weath", "er"], 0, "general", "easy"],
  ["rain", "/reɪn/", "mưa", ["rain"], 0, "general", "easy"],
  ["sunny", "/ˈsʌni/", "nắng", ["sun", "ny"], 0, "general", "easy"],
  ["hot", "/hɒt/", "nóng", ["hot"], 0, "general", "easy"],
  ["cold", "/kəʊld/", "lạnh", ["cold"], 0, "general", "easy"],
  ["color", "/ˈkʌlə/", "màu sắc", ["col", "or"], 0, "general", "easy"],
  ["size", "/saɪz/", "kích cỡ", ["size"], 0, "general", "easy"],
  ["small", "/smɔːl/", "nhỏ", ["small"], 0, "general", "easy"],
  ["large", "/lɑːdʒ/", "lớn", ["large"], 0, "general", "easy"],
  ["new", "/njuː/", "mới", ["new"], 0, "general", "easy"],
  ["old", "/əʊld/", "cũ/già", ["old"], 0, "general", "easy"],
  ["young", "/jʌŋ/", "trẻ", ["young"], 0, "general", "easy"],
  ["happy", "/ˈhæpi/", "vui vẻ", ["hap", "py"], 0, "general", "easy"],
  ["sad", "/sæd/", "buồn", ["sad"], 0, "general", "easy"],
  ["tired", "/ˈtaɪəd/", "mệt", ["tired"], 0, "general", "easy"],
  ["hungry", "/ˈhʌŋɡri/", "đói", ["hun", "gry"], 0, "general", "easy"],
  ["thirsty", "/ˈθɜːsti/", "khát", ["thirs", "ty"], 0, "general", "easy"],
  ["right", "/raɪt/", "đúng/bên phải", ["right"], 0, "general", "easy"],
  ["left", "/left/", "bên trái", ["left"], 0, "general", "easy"],
  ["next", "/nekst/", "tiếp theo", ["next"], 0, "general", "easy"],
  ["first", "/fɜːst/", "đầu tiên", ["first"], 0, "general", "easy"],
  ["last", "/lɑːst/", "cuối cùng", ["last"], 0, "general", "easy"],
  ["another", "/əˈnʌðə/", "một cái khác", ["an", "oth", "er"], 1, "general", "easy"],
  ["other", "/ˈʌðə/", "khác", ["oth", "er"], 0, "general", "easy"],
  ["same", "/seɪm/", "giống nhau", ["same"], 0, "general", "easy"],
  ["different", "/ˈdɪfrənt/", "khác biệt", ["dif", "fer", "ent"], 0, "general", "medium"],
  ["change", "/tʃeɪndʒ/", "thay đổi", ["change"], 0, "general", "easy"],
  ["plan", "/plæn/", "kế hoạch", ["plan"], 0, "office", "easy"],
  ["future", "/ˈfjuːtʃə/", "tương lai", ["fu", "ture"], 0, "interview", "easy"],
  ["past", "/pɑːst/", "quá khứ", ["past"], 0, "general", "easy"],
  ["present", "/ˈprezənt/", "hiện tại", ["pres", "ent"], 0, "general", "easy"],
  ["share", "/ʃeə/", "chia sẻ", ["share"], 0, "office", "easy"],
  ["support", "/səˈpɔːt/", "hỗ trợ", ["sup", "port"], 1, "office", "easy"],
  ["respect", "/rɪˈspekt/", "tôn trọng", ["re", "spect"], 1, "interview", "medium"],
  ["honest", "/ˈɒnɪst/", "thành thật", ["hon", "est"], 0, "interview", "medium"],
  ["patient", "/ˈpeɪʃənt/", "kiên nhẫn", ["pa", "tient"], 0, "interview", "medium"],
  ["creative", "/kriˈeɪtɪv/", "sáng tạo", ["cre", "a", "tive"], 1, "interview", "medium"],
  ["flexible", "/ˈfleksəbəl/", "linh hoạt", ["flex", "i", "ble"], 0, "interview", "hard"],
  ["detail", "/ˈdiːteɪl/", "chi tiết", ["de", "tail"], 0, "office", "easy"],
  ["summary", "/ˈsʌməri/", "tóm tắt", ["sum", "ma", "ry"], 0, "office", "medium"],
  ["result", "/rɪˈzʌlt/", "kết quả", ["re", "sult"], 1, "office", "easy"],
  ["quality", "/ˈkwɒləti/", "chất lượng", ["qual", "i", "ty"], 0, "office", "medium"],
  ["quantity", "/ˈkwɒntəti/", "số lượng", ["quan", "ti", "ty"], 0, "office", "medium"],
  ["product", "/ˈprɒdʌkt/", "sản phẩm", ["prod", "uct"], 0, "office", "easy"],
  ["market", "/ˈmɑːkɪt/", "thị trường", ["mar", "ket"], 0, "office", "easy"],
  ["sales", "/seɪlz/", "doanh số", ["sales"], 0, "office", "easy"],
  ["profit", "/ˈprɒfɪt/", "lợi nhuận", ["prof", "it"], 0, "office", "medium"],
  ["risk", "/rɪsk/", "rủi ro", ["risk"], 0, "office", "easy"],
  ["security", "/sɪˈkjʊərəti/", "bảo mật/an ninh", ["se", "cu", "ri", "ty"], 1, "tech", "hard"],
  ["privacy", "/ˈprɪvəsi/", "quyền riêng tư", ["pri", "va", "cy"], 0, "tech", "medium"],
  ["data", "/ˈdeɪtə/", "dữ liệu", ["da", "ta"], 0, "tech", "easy"],
  ["file", "/faɪl/", "tệp tin", ["file"], 0, "tech", "easy"],
  ["folder", "/ˈfəʊldə/", "thư mục", ["fol", "der"], 0, "tech", "easy"],
  ["print", "/prɪnt/", "in", ["print"], 0, "office", "easy"],
  ["copy", "/ˈkɒpi/", "sao chép", ["cop", "y"], 0, "office", "easy"],
  ["send", "/send/", "gửi", ["send"], 0, "office", "easy"],
  ["receive", "/rɪˈsiːv/", "nhận", ["re", "ceive"], 1, "office", "medium"],
  ["call", "/kɔːl/", "gọi điện", ["call"], 0, "general", "easy"],
  ["text", "/tekst/", "nhắn tin", ["text"], 0, "tech", "easy"],
  ["video", "/ˈvɪdiəʊ/", "video", ["vid", "e", "o"], 0, "tech", "easy"],
  ["camera", "/ˈkæmərə/", "máy ảnh/camera", ["cam", "e", "ra"], 0, "tech", "easy"],
  ["battery", "/ˈbætəri/", "pin", ["bat", "ter", "y"], 0, "tech", "easy"],
  ["charge", "/tʃɑːdʒ/", "sạc pin", ["charge"], 0, "tech", "easy"],
  ["screen", "/skriːn/", "màn hình", ["screen"], 0, "tech", "easy"],
  ["keyboard", "/ˈkiːbɔːd/", "bàn phím", ["key", "board"], 0, "tech", "easy"],
  ["mouse", "/maʊs/", "chuột máy tính", ["mouse"], 0, "tech", "easy"],
  ["network", "/ˈnetwɜːk/", "mạng", ["net", "work"], 0, "tech", "medium"],
  ["server", "/ˈsɜːvə/", "máy chủ", ["ser", "ver"], 0, "tech", "medium"],
  ["cloud", "/klaʊd/", "điện toán đám mây", ["cloud"], 0, "tech", "medium"],
  ["backup", "/ˈbækʌp/", "sao lưu", ["back", "up"], 0, "tech", "medium"],
  ["error", "/ˈerə/", "lỗi", ["er", "ror"], 0, "tech", "easy"],
  ["fix", "/fɪks/", "sửa lỗi", ["fix"], 0, "tech", "easy"],
  ["install", "/ɪnˈstɔːl/", "cài đặt", ["in", "stall"], 1, "tech", "medium"],
  ["restart", "/ˌriːˈstɑːt/", "khởi động lại", ["re", "start"], 1, "tech", "easy"],
  ["settings", "/ˈsetɪŋz/", "cài đặt hệ thống", ["set", "tings"], 0, "tech", "easy"],
  ["notification", "/ˌnəʊtɪfɪˈkeɪʃən/", "thông báo", ["no", "ti", "fi", "ca", "tion"], 3, "tech", "hard"],
  ["profile", "/ˈprəʊfaɪl/", "hồ sơ", ["pro", "file"], 0, "tech", "easy"],
  ["username", "/ˈjuːzəneɪm/", "tên đăng nhập", ["user", "name"], 0, "tech", "easy"],
  ["device", "/dɪˈvaɪs/", "thiết bị", ["de", "vice"], 1, "tech", "easy"],
  ["app", "/æp/", "ứng dụng", ["app"], 0, "tech", "easy"],
  ["feature", "/ˈfiːtʃə/", "tính năng", ["fea", "ture"], 0, "tech", "medium"],
  ["version", "/ˈvɜːʃən/", "phiên bản", ["ver", "sion"], 0, "tech", "easy"],
  ["guide", "/ɡaɪd/", "hướng dẫn", ["guide"], 0, "general", "easy"],
  ["instruction", "/ɪnˈstrʌkʃən/", "chỉ dẫn", ["in", "struc", "tion"], 1, "general", "medium"],
  ["rule", "/ruːl/", "quy tắc", ["rule"], 0, "campus", "easy"],
  ["policy", "/ˈpɒləsi/", "chính sách", ["pol", "i", "cy"], 0, "office", "medium"],
  ["permission", "/pəˈmɪʃən/", "sự cho phép", ["per", "mis", "sion"], 1, "office", "medium"],
  ["request", "/rɪˈkwest/", "yêu cầu", ["re", "quest"], 1, "office", "easy"],
  ["offer", "/ˈɒfə/", "đề nghị", ["of", "fer"], 0, "interview", "easy"],
  ["accept", "/əkˈsept/", "chấp nhận", ["ac", "cept"], 1, "interview", "easy"],
  ["refuse", "/rɪˈfjuːz/", "từ chối", ["re", "fuse"], 1, "interview", "medium"],
  ["agree", "/əˈɡriː/", "đồng ý", ["a", "gree"], 1, "office", "easy"],
  ["disagree", "/ˌdɪsəˈɡriː/", "không đồng ý", ["dis", "a", "gree"], 2, "office", "medium"],
  ["suggest", "/səˈdʒest/", "đề xuất", ["sug", "gest"], 1, "office", "medium"],
  ["prefer", "/prɪˈfɜː/", "thích hơn", ["pre", "fer"], 1, "general", "medium"],
  ["compare", "/kəmˈpeə/", "so sánh", ["com", "pare"], 1, "general", "medium"],
  ["include", "/ɪnˈkluːd/", "bao gồm", ["in", "clude"], 1, "general", "medium"],
  ["provide", "/prəˈvaɪd/", "cung cấp", ["pro", "vide"], 1, "office", "medium"],
  ["prepare", "/prɪˈpeə/", "chuẩn bị", ["pre", "pare"], 1, "general", "easy"],
  ["organize", "/ˈɔːɡənaɪz/", "tổ chức", ["or", "gan", "ize"], 0, "office", "medium"],
  ["manage", "/ˈmænɪdʒ/", "quản lý", ["man", "age"], 0, "office", "easy"],
  ["lead", "/liːd/", "dẫn dắt", ["lead"], 0, "interview", "easy"],
  ["follow", "/ˈfɒləʊ/", "theo dõi/làm theo", ["fol", "low"], 0, "general", "easy"],
  ["join", "/dʒɔɪn/", "tham gia", ["join"], 0, "campus", "easy"],
  ["attend", "/əˈtend/", "tham dự", ["at", "tend"], 1, "campus", "medium"],
  ["miss", "/mɪs/", "bỏ lỡ", ["miss"], 0, "campus", "easy"],
  ["return", "/rɪˈtɜːn/", "trở lại", ["re", "turn"], 1, "general", "easy"],
  ["visit", "/ˈvɪzɪt/", "thăm", ["vis", "it"], 0, "hospitality", "easy"],
  ["welcome", "/ˈwelkəm/", "chào đón", ["wel", "come"], 0, "hospitality", "easy"],
  ["enjoy", "/ɪnˈdʒɔɪ/", "tận hưởng", ["en", "joy"], 1, "hospitality", "easy"],
  ["relax", "/rɪˈlæks/", "thư giãn", ["re", "lax"], 1, "hospitality", "easy"],
  ["celebrate", "/ˈselɪbreɪt/", "ăn mừng", ["cel", "e", "brate"], 0, "general", "medium"],
  ["introduce", "/ˌɪntrəˈdjuːs/", "giới thiệu", ["in", "tro", "duce"], 2, "interview", "medium"],
  ["describe", "/dɪˈskraɪb/", "mô tả", ["de", "scribe"], 1, "general", "medium"],
  ["discuss", "/dɪˈskʌs/", "thảo luận", ["dis", "cuss"], 1, "office", "medium"],
  ["negotiate", "/nɪˈɡəʊʃieɪt/", "đàm phán", ["ne", "go", "ti", "ate"], 1, "office", "hard"],
  ["persuade", "/pəˈsweɪd/", "thuyết phục", ["per", "suade"], 1, "interview", "hard"],
  ["appreciate", "/əˈpriːʃieɪt/", "đánh giá cao", ["ap", "pre", "ci", "ate"], 1, "office", "hard"],
  ["congratulate", "/kənˈɡrætʃəleɪt/", "chúc mừng", ["con", "grat", "u", "late"], 1, "general", "hard"],
  ["encourage", "/ɪnˈkʌrɪdʒ/", "khuyến khích", ["en", "cour", "age"], 1, "campus", "medium"],
  ["motivate", "/ˈməʊtɪveɪt/", "tạo động lực", ["mo", "ti", "vate"], 0, "interview", "medium"],
  ["focus", "/ˈfəʊkəs/", "tập trung", ["fo", "cus"], 0, "campus", "easy"],
  ["review", "/rɪˈvjuː/", "ôn/xem lại", ["re", "view"], 1, "campus", "easy"],
  ["revise", "/rɪˈvaɪz/", "ôn tập/chỉnh sửa", ["re", "vise"], 1, "campus", "medium"],
  ["submit", "/səbˈmɪt/", "nộp bài", ["sub", "mit"], 1, "campus", "medium"],
  ["graduate", "/ˈɡrædʒuət/", "tốt nghiệp", ["grad", "u", "ate"], 0, "campus", "medium"],
  ["career", "/kəˈrɪə/", "sự nghiệp", ["ca", "reer"], 1, "interview", "medium"],
  ["industry", "/ˈɪndəstri/", "ngành công nghiệp", ["in", "dus", "try"], 0, "interview", "medium"],
  ["department", "/dɪˈpɑːtmənt/", "phòng ban", ["de", "part", "ment"], 1, "office", "medium"],
  ["branch", "/brɑːntʃ/", "chi nhánh", ["branch"], 0, "office", "easy"],
  ["headquarters", "/ˌhedˈkwɔːtəz/", "trụ sở chính", ["head", "quar", "ters"], 1, "office", "hard"],
  ["supplier", "/səˈplaɪə/", "nhà cung cấp", ["sup", "pli", "er"], 1, "office", "medium"],
  ["partner", "/ˈpɑːtnə/", "đối tác", ["part", "ner"], 0, "office", "easy"],
  ["stakeholder", "/ˈsteɪkhəʊldə/", "bên liên quan", ["stake", "hold", "er"], 0, "office", "hard"],
  ["strategy", "/ˈstrætədʒi/", "chiến lược", ["strat", "e", "gy"], 0, "office", "hard"],
  ["analysis", "/əˈnæləsɪs/", "phân tích", ["a", "nal", "y", "sis"], 1, "office", "hard"],
  ["performance", "/pəˈfɔːməns/", "hiệu suất", ["per", "for", "mance"], 1, "office", "hard"],
  ["efficiency", "/ɪˈfɪʃənsi/", "hiệu quả", ["ef", "fi", "cien", "cy"], 1, "office", "hard"],
  ["innovation", "/ˌɪnəˈveɪʃən/", "đổi mới", ["in", "no", "va", "tion"], 2, "tech", "hard"],
  ["automation", "/ˌɔːtəˈmeɪʃən/", "tự động hóa", ["au", "to", "ma", "tion"], 2, "tech", "hard"],
  ["database", "/ˈdeɪtəbeɪs/", "cơ sở dữ liệu", ["da", "ta", "base"], 0, "tech", "medium"],
  ["algorithm", "/ˈælɡərɪðəm/", "thuật toán", ["al", "go", "rithm"], 0, "tech", "hard"],
  ["interface", "/ˈɪntəfeɪs/", "giao diện", ["in", "ter", "face"], 0, "tech", "medium"],
  ["wireless", "/ˈwaɪələs/", "không dây", ["wire", "less"], 0, "tech", "medium"],
  ["bluetooth", "/ˈbluːtuːθ/", "bluetooth", ["blue", "tooth"], 0, "tech", "medium"],
  ["headphones", "/ˈhedfəʊnz/", "tai nghe", ["head", "phones"], 0, "tech", "easy"],
  ["speaker", "/ˈspiːkə/", "loa", ["speak", "er"], 0, "tech", "easy"],
  ["microphone", "/ˈmaɪkrəfəʊn/", "micro", ["mi", "cro", "phone"], 0, "tech", "medium"],
  ["recording", "/rɪˈkɔːdɪŋ/", "bản ghi âm", ["re", "cord", "ing"], 1, "tech", "medium"],
  ["volume", "/ˈvɒljuːm/", "âm lượng", ["vol", "ume"], 0, "tech", "easy"],
  ["mute", "/mjuːt/", "tắt tiếng", ["mute"], 0, "tech", "easy"],
  ["connection", "/kəˈnekʃən/", "kết nối", ["con", "nec", "tion"], 1, "tech", "medium"],
  ["signal", "/ˈsɪɡnəl/", "tín hiệu", ["sig", "nal"], 0, "tech", "easy"],
  ["speed", "/spiːd/", "tốc độ", ["speed"], 0, "tech", "easy"],
  ["storage", "/ˈstɔːrɪdʒ/", "bộ nhớ lưu trữ", ["stor", "age"], 0, "tech", "medium"],
  ["memory", "/ˈmeməri/", "bộ nhớ", ["mem", "o", "ry"], 0, "tech", "easy"],
  ["processor", "/ˈprəʊsesə/", "bộ xử lý", ["pro", "ces", "sor"], 0, "tech", "hard"],
  ["upgrade", "/ʌpˈɡreɪd/", "nâng cấp", ["up", "grade"], 1, "tech", "medium"],
  ["compatible", "/kəmˈpætəbəl/", "tương thích", ["com", "pat", "i", "ble"], 1, "tech", "hard"],
  ["secure", "/sɪˈkjʊə/", "an toàn", ["se", "cure"], 1, "tech", "medium"],
  ["unlock", "/ʌnˈlɒk/", "mở khóa", ["un", "lock"], 1, "tech", "easy"],
  ["authorize", "/ˈɔːθəraɪz/", "ủy quyền", ["au", "thor", "ize"], 0, "tech", "hard"],
  ["verify", "/ˈverɪfaɪ/", "xác minh", ["ver", "i", "fy"], 0, "tech", "medium"],
  ["authenticate", "/ɔːˈθentɪkeɪt/", "xác thực", ["au", "then", "ti", "cate"], 1, "tech", "hard"],
];

/** 100 essential sample sentences used in real life */
const SENTENCES = [
  ["Nice to meet you.", "Rất vui được gặp bạn.", "general", "easy"],
  ["How are you today?", "Hôm nay bạn khỏe không?", "general", "easy"],
  ["Could you please repeat that?", "Bạn có thể nhắc lại được không?", "general", "easy"],
  ["I don't understand. Can you explain?", "Tôi chưa hiểu. Bạn giải thích được không?", "general", "easy"],
  ["Sorry, I'm a little late.", "Xin lỗi, tôi đến hơi muộn.", "general", "easy"],
  ["What time is the meeting?", "Cuộc họp lúc mấy giờ?", "office", "easy"],
  ["Can we reschedule to tomorrow morning?", "Chúng ta đổi lịch sang sáng mai được không?", "office", "medium"],
  ["I'll send you the report by email.", "Tôi sẽ gửi báo cáo qua email.", "office", "easy"],
  ["Please confirm if you received my message.", "Vui lòng xác nhận nếu bạn đã nhận tin nhắn của tôi.", "office", "medium"],
  ["The deadline is Friday at five p.m.", "Hạn chót là thứ Sáu lúc 5 giờ chiều.", "office", "medium"],
  ["I need more time to finish this task.", "Tôi cần thêm thời gian để hoàn thành việc này.", "office", "medium"],
  ["Let's discuss this in the next meeting.", "Hãy thảo luận việc này trong cuộc họp tới.", "office", "medium"],
  ["Could you share the document with me?", "Bạn có thể chia sẻ tài liệu với tôi không?", "office", "easy"],
  ["I'm available this afternoon.", "Chiều nay tôi rảnh.", "office", "easy"],
  ["Sorry, I'm in a meeting right now.", "Xin lỗi, tôi đang họp.", "office", "easy"],
  ["Thank you for your feedback.", "Cảm ơn phản hồi của bạn.", "office", "easy"],
  ["I agree with your suggestion.", "Tôi đồng ý với đề xuất của bạn.", "office", "medium"],
  ["Could you speak a little slower, please?", "Bạn nói chậm một chút được không?", "general", "easy"],
  ["Where is the restroom?", "Nhà vệ sinh ở đâu?", "hospitality", "easy"],
  ["I'd like to make a reservation for two.", "Tôi muốn đặt chỗ cho hai người.", "hospitality", "medium"],
  ["Do you have a table near the window?", "Bạn còn bàn gần cửa sổ không?", "hospitality", "medium"],
  ["Can I see the menu, please?", "Cho tôi xem thực đơn được không?", "hospitality", "easy"],
  ["I'd like a cup of coffee, please.", "Cho tôi một ly cà phê.", "hospitality", "easy"],
  ["This food is delicious.", "Món này rất ngon.", "hospitality", "easy"],
  ["Could I have the bill, please?", "Cho tôi tính tiền được không?", "hospitality", "easy"],
  ["Is breakfast included?", "Bữa sáng đã gồm trong giá chưa?", "hospitality", "medium"],
  ["I'd like to check in, please.", "Tôi muốn nhận phòng.", "hospitality", "easy"],
  ["What time is check-out?", "Trả phòng lúc mấy giờ?", "hospitality", "easy"],
  ["The Wi-Fi password is on the desk.", "Mật khẩu Wi-Fi nằm trên bàn.", "hospitality", "medium"],
  ["I'm sorry for the inconvenience.", "Xin lỗi vì sự bất tiện này.", "hospitality", "medium"],
  ["Could you recommend a local dish?", "Bạn gợi ý món địa phương được không?", "hospitality", "medium"],
  ["I have a job interview tomorrow.", "Ngày mai tôi có buổi phỏng vấn.", "interview", "easy"],
  ["Tell me about yourself.", "Hãy giới thiệu về bản thân bạn.", "interview", "easy"],
  ["What are your strengths and weaknesses?", "Điểm mạnh và điểm yếu của bạn là gì?", "interview", "medium"],
  ["I want to improve my communication skills.", "Tôi muốn cải thiện kỹ năng giao tiếp.", "interview", "medium"],
  ["I have two years of experience in customer service.", "Tôi có hai năm kinh nghiệm CSKH.", "interview", "medium"],
  ["Why do you want this position?", "Vì sao bạn muốn vị trí này?", "interview", "medium"],
  ["I am a fast learner and a team player.", "Tôi học nhanh và làm việc nhóm tốt.", "interview", "medium"],
  ["Could you tell me about the salary?", "Bạn cho tôi hỏi về mức lương được không?", "interview", "hard"],
  ["When can I start if I get the job?", "Nếu được nhận, tôi có thể bắt đầu khi nào?", "interview", "medium"],
  ["Thank you for this opportunity.", "Cảm ơn vì cơ hội này.", "interview", "easy"],
  ["I graduated from Viet My College.", "Tôi tốt nghiệp Cao đẳng Việt Mỹ.", "campus", "easy"],
  ["I have an exam next week.", "Tuần sau tôi có kỳ thi.", "campus", "easy"],
  ["Can I borrow your notebook?", "Cho mình mượn vở được không?", "campus", "easy"],
  ["The assignment is due on Monday.", "Bài tập phải nộp vào thứ Hai.", "campus", "medium"],
  ["I need to study in the library.", "Tôi cần học ở thư viện.", "campus", "easy"],
  ["Could you help me with this exercise?", "Bạn giúp mình bài tập này được không?", "campus", "easy"],
  ["I'm preparing a presentation for class.", "Tôi đang chuẩn bị bài thuyết trình trên lớp.", "campus", "medium"],
  ["My major is information technology.", "Chuyên ngành của tôi là công nghệ thông tin.", "campus", "medium"],
  ["I missed the morning lecture.", "Tôi bỏ lỡ buổi giảng sáng nay.", "campus", "medium"],
  ["Let's practice English together.", "Chúng ta luyện tiếng Anh cùng nhau nhé.", "campus", "easy"],
  ["My internet connection is unstable.", "Kết nối internet của tôi không ổn định.", "tech", "medium"],
  ["I forgot my password.", "Tôi quên mật khẩu.", "tech", "easy"],
  ["Please restart your computer.", "Hãy khởi động lại máy tính.", "tech", "easy"],
  ["Can you help me install this software?", "Bạn giúp tôi cài phần mềm này được không?", "tech", "medium"],
  ["The system is currently under maintenance.", "Hệ thống đang bảo trì.", "tech", "hard"],
  ["Please update the app to the latest version.", "Hãy cập nhật ứng dụng lên bản mới nhất.", "tech", "medium"],
  ["I can't connect to the Wi-Fi network.", "Tôi không kết nối được Wi-Fi.", "tech", "medium"],
  ["Did you back up your files?", "Bạn đã sao lưu tệp chưa?", "tech", "medium"],
  ["The microphone is not working.", "Micro đang không hoạt động.", "tech", "easy"],
  ["Please unmute yourself.", "Hãy bật tiếng micro của bạn.", "tech", "easy"],
  ["I'll share my screen now.", "Tôi sẽ chia sẻ màn hình ngay.", "tech", "medium"],
  ["Is this feature available on mobile?", "Tính năng này có trên điện thoại không?", "tech", "medium"],
  ["How can I reset my account?", "Làm sao để đặt lại tài khoản?", "tech", "medium"],
  ["Please enter your username and password.", "Vui lòng nhập tên đăng nhập và mật khẩu.", "tech", "easy"],
  ["I need customer support.", "Tôi cần hỗ trợ khách hàng.", "office", "easy"],
  ["How may I help you today?", "Hôm nay tôi có thể giúp gì cho bạn?", "hospitality", "easy"],
  ["One moment, please.", "Xin chờ một chút.", "hospitality", "easy"],
  ["Have a nice day!", "Chúc bạn một ngày tốt lành!", "general", "easy"],
  ["See you later.", "Hẹn gặp lại.", "general", "easy"],
  ["Take care.", "Bảo trọng nhé.", "general", "easy"],
  ["What's your phone number?", "Số điện thoại của bạn là gì?", "general", "easy"],
  ["Where do you live?", "Bạn sống ở đâu?", "general", "easy"],
  ["I live in Hanoi.", "Tôi sống ở Hà Nội.", "general", "easy"],
  ["How much does this cost?", "Cái này giá bao nhiêu?", "general", "easy"],
  ["That's too expensive for me.", "Cái đó đắt quá với tôi.", "general", "easy"],
  ["Do you accept credit cards?", "Bạn có nhận thẻ tín dụng không?", "hospitality", "medium"],
  ["I'd prefer a non-smoking room.", "Tôi muốn phòng không hút thuốc.", "hospitality", "medium"],
  ["Could you call a taxi for me?", "Bạn gọi taxi giúp tôi được không?", "hospitality", "medium"],
  ["I'm looking for the bus station.", "Tôi đang tìm bến xe buýt.", "general", "easy"],
  ["How long does it take to get there?", "Đến đó mất bao lâu?", "general", "medium"],
  ["Please speak louder.", "Bạn nói to hơn được không?", "general", "easy"],
  ["I prefer working in a team.", "Tôi thích làm việc theo nhóm hơn.", "interview", "medium"],
  ["My short-term goal is to improve my English.", "Mục tiêu ngắn hạn của tôi là cải thiện tiếng Anh.", "interview", "medium"],
  ["I handled customer complaints carefully.", "Tôi xử lý khiếu nại khách hàng một cách cẩn thận.", "interview", "hard"],
  ["I can start next Monday.", "Tôi có thể bắt đầu vào thứ Hai tuần sau.", "interview", "easy"],
  ["Please find the attached file.", "Vui lòng xem tệp đính kèm.", "office", "medium"],
  ["Let's keep each other updated.", "Hãy cập nhật cho nhau thường xuyên.", "office", "medium"],
  ["I'll follow up with you tomorrow.", "Ngày mai tôi sẽ liên hệ lại.", "office", "medium"],
  ["The project is on schedule.", "Dự án đang đúng tiến độ.", "office", "medium"],
  ["We need to reduce costs this quarter.", "Chúng ta cần giảm chi phí quý này.", "office", "hard"],
  ["Safety comes first.", "An toàn là trên hết.", "general", "easy"],
  ["Please wear your student ID.", "Vui lòng đeo thẻ sinh viên.", "campus", "easy"],
  ["Class starts at eight o'clock.", "Lớp học bắt đầu lúc 8 giờ.", "campus", "easy"],
  ["I need to print my assignment.", "Tôi cần in bài tập.", "campus", "easy"],
  ["May I leave early today?", "Hôm nay tôi xin về sớm được không?", "campus", "medium"],
  ["Could you check this answer for me?", "Bạn kiểm tra giúp câu trả lời này được không?", "campus", "easy"],
  ["Practice makes progress.", "Luyện tập sẽ tiến bộ.", "campus", "easy"],
  ["Clear pronunciation helps people understand you.", "Phát âm rõ giúp người khác hiểu bạn.", "campus", "medium"],
  ["Please turn on your camera.", "Hãy bật camera của bạn.", "tech", "easy"],
  ["The recording has started.", "Đã bắt đầu ghi hình.", "tech", "easy"],
  ["Please wait while the page is loading.", "Vui lòng chờ trang đang tải.", "tech", "easy"],
  ["Your session has expired. Please log in again.", "Phiên đã hết hạn. Vui lòng đăng nhập lại.", "tech", "hard"],
  ["I uploaded the file successfully.", "Tôi đã tải tệp lên thành công.", "tech", "medium"],
  ["Please don't share your password with anyone.", "Đừng chia sẻ mật khẩu với ai.", "tech", "medium"],
];

function tipFor(word, stressIndex, syllables) {
  if (syllables.length <= 1) return `Focus on ${word} — Một âm tiết, đọc rõ âm cuối.`;
  return `Focus on ${word} — Nhấn âm ${stressIndex + 1}/${syllables.length}.`;
}

function sentenceFor(word, meaning, topic = "general") {
  const gloss = meaning || word;
  // English samples must never embed Vietnamese glosses.
  const byTopic = {
    hospitality: [
      `Hotel staff often use the word ${word} when they welcome guests, explain services politely, and make every visitor feel comfortable.`,
      `Nhân viên khách sạn thường dùng từ “${word}” (${gloss}) khi chào đón khách, giải thích dịch vụ lịch sự và khiến mọi vị khách cảm thấy thoải mái.`,
    ],
    campus: [
      `At college, students practice saying ${word} clearly so they can join classroom discussions and group presentations with more confidence.`,
      `Ở trường, sinh viên luyện phát âm “${word}” (${gloss}) rõ ràng để tham gia thảo luận lớp và thuyết trình nhóm tự tin hơn.`,
    ],
    office: [
      `In a busy office meeting, teammates mention ${word} when they update progress, share documents, and plan the next action items together.`,
      `Trong cuộc họp văn phòng bận rộn, đồng nghiệp nhắc đến “${word}” (${gloss}) khi cập nhật tiến độ, chia sẻ tài liệu và lên kế hoạch việc tiếp theo.`,
    ],
    tech: [
      `In a tech project standup, engineers say ${word} when they report bugs, deploy updates, and check whether the system is stable today.`,
      `Trong buổi họp standup công nghệ, kỹ sư nói “${word}” (${gloss}) khi báo lỗi, triển khai bản cập nhật và kiểm tra hệ thống hôm nay có ổn định không.`,
    ],
    interview: [
      `During a job interview, candidates should pronounce ${word} carefully and use it in a complete sentence that shows real experience.`,
      `Trong buổi phỏng vấn, ứng viên nên phát âm “${word}” (${gloss}) cẩn thận và dùng nó trong một câu hoàn chỉnh thể hiện kinh nghiệm thật.`,
    ],
    general: [
      `In everyday life, people often talk about ${word} because it is useful and easy to remember in short conversations with friends.`,
      `Trong đời sống hằng ngày, mọi người thường nói về “${word}” (${gloss}) vì nó hữu ích và dễ nhớ trong hội thoại ngắn với bạn bè.`,
    ],
  };
  const alt = [
    [
      `Could you please explain "${word}" in a simple sentence?`,
      `Bạn giải thích từ “${word}” (${gloss}) bằng một câu đơn giản được không?`,
    ],
    [
      `In this situation, "${word}" is a useful word for clear communication.`,
      `Trong tình huống này, “${word}” (${gloss}) là từ hữu ích để giao tiếp rõ ràng.`,
    ],
  ];
  const primary = byTopic[topic] || byTopic.general;
  const templates = [primary, ...alt];
  return templates[Math.abs(hash(word)) % templates.length];
}

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

function blankFromSentence(sentence, answer) {
  const re = new RegExp(`\\b${answer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
  if (re.test(sentence)) return sentence.replace(re, "____");
  return `Please use the word ____ in a complete sentence. (${answer})`;
}

function makeWordCard(entry, act, idx) {
  const [word, ipa, meaning, syllables, stressIndex, topic, level] = entry;
  const [en, vi] = sentenceFor(word, meaning, topic);
  const points = act === 1 ? 10 : 20;
  return {
    id: `R${act}-E${String(idx).padStart(3, "0")}`,
    act,
    round: act,
    topic,
    level,
    points,
    keywords: [word],
    word,
    ipa,
    meaning,
    syllableBreakdown: syllables,
    stressIndex,
    longSentence: en,
    longSentenceVi: vi,
    pronunciationTip: tipFor(word, stressIndex, syllables),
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

function makeFillCard(sentenceEntry, vocabEntry, idx) {
  const [sentence, vi, topic, level] = sentenceEntry;
  const word = vocabEntry?.[0] || sentence.split(/\s+/).find((w) => w.length > 4)?.replace(/[^a-z]/gi, "") || "word";
  const answer = String(word).toLowerCase().replace(/[^a-z']/g, "") || "word";
  return {
    id: `R3-E${String(idx).padStart(3, "0")}`,
    act: 3,
    round: 3,
    topic,
    level,
    points: 30,
    keywords: [answer],
    word: answer,
    ipa: vocabEntry?.[1] ?? null,
    meaning: vocabEntry?.[2] ?? null,
    syllableBreakdown: vocabEntry?.[3] ?? null,
    stressIndex: vocabEntry?.[4] ?? null,
    longSentence: null,
    longSentenceVi: null,
    pronunciationTip: null,
    blankSentence: blankFromSentence(sentence, answer),
    clue: `Complete the useful sentence about everyday English.`,
    answer,
    grammarNote: "Đọc cả câu hoàn chỉnh, nhấn từ khóa quan trọng.",
    questionType: null,
    situation: null,
    situationVi: null,
    structureFormula: null,
    sampleAnswer: sentence,
    upgradeVocab: null,
    hintKeywords: [answer],
  };
}

function makeStudioCard(sentenceEntry, idx) {
  const [sentence, vi, topic, level] = sentenceEntry;
  return {
    id: `R4-E${String(idx).padStart(3, "0")}`,
    act: 4,
    round: 4,
    topic,
    level,
    points: 40,
    keywords: sentence
      .toLowerCase()
      .replace(/[^a-z\s']/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .slice(0, 4),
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
    questionType: "roleplay",
    situation: `Use this natural line in a real conversation: "${sentence}"`,
    situationVi: vi,
    structureFormula: "Greeting / Request / Closing",
    sampleAnswer: sentence,
    upgradeVocab: ["please", "could you", "thank you"],
    hintKeywords: sentence
      .toLowerCase()
      .replace(/[^a-z\s']/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .slice(0, 3),
  };
}

const bank = JSON.parse(fs.readFileSync(bankPath, "utf8"));
const existingWords = new Set(
  bank.questions.map((q) => (q.word || "").toLowerCase()).filter(Boolean),
);

const newQuestions = [];
let a1 = 1;
let a2 = 1;
for (const entry of VOCAB) {
  const w = entry[0].toLowerCase();
  if (existingWords.has(w)) continue;
  existingWords.add(w);
  // Split new vocab across act1 (pronunciation) and act2 (stress)
  if (entry[3].length <= 1 || a1 <= a2) {
    newQuestions.push(makeWordCard(entry, 1, a1++));
  } else {
    newQuestions.push(makeWordCard(entry, 2, a2++));
  }
}

// Enrich existing act1/2 that have weak template sentences: if sentence contains awkward "talk about WORD"
for (const q of bank.questions) {
  if ((q.act === 1 || q.act === 2) && q.word && q.longSentence) {
    const awkward = /people often talk about /i.test(q.longSentence);
    if (awkward) {
      const [en, vi] = sentenceFor(
        q.word,
        q.meaning || q.word,
        q.topic || "general",
      );
      q.longSentence = en;
      q.longSentenceVi = vi;
    }
  }
}

// Add sentence-focused fill + studio cards from essential sentences
const vocabByWord = new Map(VOCAB.map((v) => [v[0].toLowerCase(), v]));
let f = 1;
let s = 1;
for (const sent of SENTENCES) {
  // Prefer a content word from sentence that exists in vocab
  const tokens = sent[0]
    .toLowerCase()
    .replace(/[^a-z\s']/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 3);
  const hit = tokens.map((t) => vocabByWord.get(t)).find(Boolean) || null;
  newQuestions.push(makeFillCard(sent, hit, f++));
  newQuestions.push(makeStudioCard(sent, s++));
}

bank.questions = [...bank.questions, ...newQuestions];
bank.meta.game = "Speak Quest V4.0";
bank.meta.version = "4.0";
bank.meta.totalQuestions = bank.questions.length;
for (const act of [1, 2, 3, 4]) {
  bank.meta.acts[String(act)].count = bank.questions.filter((q) => q.act === act).length;
}

fs.writeFileSync(bankPath, JSON.stringify(bank, null, 2) + "\n");

const words = new Set(
  bank.questions.map((q) => (q.word || "").toLowerCase()).filter(Boolean),
);
const sampleSentences = new Set();
for (const q of bank.questions) {
  if (q.longSentence) sampleSentences.add(q.longSentence);
  if (q.sampleAnswer) sampleSentences.add(q.sampleAnswer);
}
console.log({
  totalQuestions: bank.questions.length,
  added: newQuestions.length,
  uniqueWords: words.size,
  uniqueSentences: sampleSentences.size,
  byAct: {
    1: bank.questions.filter((q) => q.act === 1).length,
    2: bank.questions.filter((q) => q.act === 2).length,
    3: bank.questions.filter((q) => q.act === 3).length,
    4: bank.questions.filter((q) => q.act === 4).length,
  },
});
