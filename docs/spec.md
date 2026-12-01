# Speak Quest — Spec (Lyon & Game Feel)

## UI / UX — Playful Gamified EdTech

- Stage khóa `h-[100dvh]` (không cuộn trang); nội dung dài dùng `.sq-scroll`.
- Palette: Brand `#1E4FA3→#3B82F6`, Accent `#D32F2F→#F43F5E`, Gold `#F59E0B→#FBBF24`, Correct `#10B981→#34D399`.
- Nút 3D: `border-b-4` + `active:translate-y` (class `.btn-3d`).
- Nền động: `DynamicBackground` theo lobby / R1–R4 / celebration.
- Typography: Outfit (display), Be Vietnam Pro (body), Noto Sans (`.font-ipa`).

## Mascot Lyon

Lyon là chú sư tử thân thiện (bờm đỏ, áo/khăn xanh trường). Ảnh production nằm trên R2:

`{NEXT_PUBLIC_R2_BASE_URL}/mascot/lyon-{state}.png`

| State | Khi nào | Chuyển động |
| --- | --- | --- |
| `idle` | Trang chủ, giới thiệu phần, AI đọc mẫu | Nhún thở nhẹ |
| `listening` | Người chơi đang nói vào mic | Nghiêng đầu + vòng sóng quanh tai |
| `happy` | Trả lời đúng | Bật nhảy |
| `encourage` | Chưa đạt / thử lại | Lắc nhẹ thân thiện |
| `celebrate` | M6 kết quả phần, M7 tổng kết | Nhảy mừng + sao bay |

## Bong bóng thoại theo màn hình

| Màn | Message mặc định |
| --- | --- |
| M0 Trang chủ | `Hi! I’m Lyon. Ready for Speak Quest?` |
| M1 Kiểm tra thiết bị | `Let’s check your mic and camera first.` / `Say Hello!` |
| M2 Nhập tên | `What should I call you?` |
| M3 Round 1 | `I’m Lyon! Let’s warm up. Listen and repeat.` |
| M3 Round 2 | `These words are longer. Mind the stress!` |
| M3 Round 3 | `Read the clue. What is the missing word?` |
| M3 Round 4 | `Answer my question. Use the hint words!` |
| M4 đang nghe | `I’m listening…` |
| M5 đúng | `Great job!` / `Roar-some pronunciation!` / `Yes! The word is …` |
| M5 sai / thử lại | `Almost! Listen again.` / `Not quite. Think about the clue.` |
| M6 Kết quả phần | `Round complete! Keep going, or take a rest?` |
| M7 Tổng kết | `Amazing quest! Look at your score.` / `Great effort! Here’s your summary.` |

Component: `<LyonMascot state={...} message={...} />`

## Chủ đề / Độ khó / Trí nhớ học tập

- Mỗi câu có `topic` + `difficulty`.
- M2: chọn chủ đề & cấp độ; Lyon nhắc `review_ids` nếu có.
- `smartQuestionPicker`: 1 câu ôn tập + lọc topic/difficulty, loại `mastered_ids`, thiếu thì `/api/generate-quest`.
- Combo ≥3: +5đ; Redemption (review đúng lần 1): ×1.5; M7 sync Supabase/`localStorage`.

## SFX (Web Audio, không file ngoài)

| Sự kiện | Âm | API |
| --- | --- | --- |
| Trả lời đúng | Ting sáng | `playCorrect()` |
| Cần thử lại | Bụp nhẹ | `playRetry()` |
| M6 / M7 | Nhạc chiến thắng ngắn | `playVictory()` |
