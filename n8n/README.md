# n8n — Speak Quest gửi phiếu điểm

App Vercel gọi webhook n8n (thay Resend). Workflow nhận JSON → gửi email HTML.

## 1. Import workflow

1. Mở n8n → **Workflows** → **Import from File**
2. Chọn `n8n/speak-quest-send-report.json`
3. Mở node **Gửi Gmail** → chọn credential Gmail và đăng nhập tài khoản sẽ gửi thư.
4. Tiêu đề, nội dung HTML, điểm, nhận xét và email người nhận đã lấy từ webhook. Không điền thêm trong workflow.

## 2. Biến môi trường trên n8n (tuỳ chọn)

| Biến | Mục đích |
|------|----------|
| `SPEAK_QUEST_WEBHOOK_SECRET` | Chỉ cần nếu muốn khóa webhook. Phải trùng `N8N_WEBHOOK_SECRET` trên Vercel. Bỏ trống thì workflow vẫn gửi. |

## 3. Active webhook

1. Bật workflow (**Active**)
2. Mở node **Webhook nhận phiếu** → copy **Production URL**  
   Dạng: `https://YOUR-N8N/webhook/speak-quest-report`  
   (không dùng Test URL trên production)

## 4. Vercel Environment Variables

| Name | Value | Env |
|------|--------|-----|
| `N8N_WEBHOOK_URL` | Production webhook URL ở bước 3 | Production (+ Preview) |
| `N8N_WEBHOOK_SECRET` | Chuỗi bí mật tự tạo (vd. `sq-n8n-xxxx`) | Production (+ Preview) |

Xóa (nếu còn) `RESEND_API_KEY`, `RESEND_FROM_EMAIL`.

Sau đó **Redeploy** project `apptienganh`.

## 5. Payload app gửi lên n8n

```json
{
  "event": "speak_quest.report",
  "to": "sv@email.com",
  "cc": null,
  "subject": "Speak Quest — Phiếu điểm A (320/400)",
  "html": "<!DOCTYPE html>...",
  "studentName": "...",
  "studentId": "...",
  "grade": "A",
  "totalScore": 320,
  "maxScore": 400,
  "verificationId": "SQ-VMH-XXXX",
  "cefr": "B1",
  "jobReadyLabel": "...",
  "skillScores": { "ipa": 30, "stress": 60, "context": 90, "communication": 140 },
  "weakWords": ["schedule"],
  "report": { "overview": "...", "fixes": ["..."], "roadmap": "...", "weakWords": [] },
  "jobAxes": { "intelligibility": 70, "prosody": 65, "context": 72, "professionalTone": 68 },
  "partnerTrust": 80,
  "sentAt": "2026-12-01T15:00:00.000Z"
}
```

Header (nếu có secret): `X-Speak-Quest-Secret: <N8N_WEBHOOK_SECRET>`

## 6. Kiểm tra

1. Chơi hết Speak Quest → màn phiếu điểm → nhập email → Gửi  
2. n8n **Executions** có run thành công  
3. Hộp thư nhận HTML phiếu điểm  

## 7. Mở rộng (tuỳ chọn)

Trong cùng workflow sau node Gmail có thể thêm:

- Google Sheets: append dòng điểm theo lớp  
- Slack/Zalo: thông báo giảng viên  
- Supabase HTTP: đồng bộ thêm metadata  

Giữ nguyên field `verificationId`, `grade`, `totalScore` để map dễ.
