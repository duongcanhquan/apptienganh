# Speak Quest V3.1

Game đánh giá năng lực giao tiếp tiếng Anh (Cao đẳng Việt Mỹ Hà Nội) — 4 chương, 240 câu, sessionStorage, Gemini scoring, Resend email, Verification ID.

## Chạy local

```bash
npm install
cp .env.example .env.local
# Điền GEMINI_API_KEY (và tuỳ chọn RESEND_*, Supabase, R2)
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000).

## Biến môi trường (Vercel)

| Key | Bắt buộc | Mô tả |
|-----|----------|--------|
| `GEMINI_API_KEY` | Nên có | Chấm R4 / audio / báo cáo phiên |
| `RESEND_API_KEY` | Tuỳ chọn | Gửi phiếu điểm email |
| `RESEND_FROM_EMAIL` | Tuỳ chọn | Từ địa chỉ Resend đã verify |
| `NEXT_PUBLIC_R2_BASE_URL` | Tuỳ chọn | CDN audio/mascot |
| `NEXT_PUBLIC_SUPABASE_URL` | Tuỳ chọn | Lưu/tra cứu `SQ-VMH-XXXX` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Tuỳ chọn | Anon key Supabase |

SQL bảng verification: `supabase/test_verifications.sql`.

## Deploy Vercel

1. Import repo GitHub này vào Vercel.
2. Framework: Next.js (auto).
3. Thêm Environment Variables như bảng trên.
4. Deploy.

## Scripts

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run start` — chạy bản build
