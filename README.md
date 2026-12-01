# Speak Quest V4.0

Game đánh giá năng lực giao tiếp tiếng Anh (Cao đẳng Việt Mỹ Hà Nội) — 4 chương, 240 câu, Gemini scoring, n8n email, Verification ID.

## Biến môi trường (Vercel)

| Key | Bắt buộc | Mô tả |
|-----|----------|--------|
| `GEMINI_API_KEY` | Nên có | Chấm R4 / audio / báo cáo phiên |
| `N8N_WEBHOOK_URL` | Cần nếu gửi phiếu | URL Production webhook n8n |
| `N8N_WEBHOOK_SECRET` | Tuỳ chọn | Header `X-Speak-Quest-Secret` |
| `NEXT_PUBLIC_R2_BASE_URL` | Tuỳ chọn | CDN audio/mascot |
| `NEXT_PUBLIC_SUPABASE_URL` | Tuỳ chọn | Lưu/tra cứu `SQ-VMH-XXXX` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Tuỳ chọn | Publishable / anon key |

- SQL: `supabase/test_verifications.sql`
- n8n: `n8n/speak-quest-send-report.json` + hướng dẫn `n8n/README.md`

## Deploy Vercel

1. Import repo GitHub → Framework Next.js.
2. Thêm Environment Variables (bảng trên).
3. Redeploy sau mỗi lần đổi env.

## Scripts

- `npm run dev` / `npm run build` / `npm run start`
