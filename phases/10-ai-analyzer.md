# Phase 10 — AI phân tích video (Claude)

PLAN.md mục 5. DESIGN_SPEC mục 5.5, trạng thái AI ở mục 6.5. Giao diện: [docs/DESIGN_SYSTEM.md](../docs/DESIGN_SYSTEM.md).
Nếu làm bằng Claude Code: nạp skill `claude-api` trước khi viết code gọi API (để dùng đúng tên hàm SDK hiện tại).

## Chuẩn bị (người dùng làm)
- Đăng nhập Claude Console trên máy: `ant auth login`, **hoặc** điền `ANTHROPIC_API_KEY` vào `.env.local`.

## Làm
- Cài `@anthropic-ai/sdk`.
- `lib/schemas.ts`: `VideoAnalysisSchema` (Zod) — `hook_text`, `hook_type` (enum `HOOK_TYPES`), `segments[]` (`start_s`, `end_s`, `label` ∈ hook/problem/solution/proof/cta/other, `summary`), `problem`, `solution`, `proof`, `cta`, `selling_angle`, `emotional_trigger`, `editing_style`, `key_takeaway`.
- `lib/ai.ts` (chỉ import ở server):
  - Client `new Anthropic()` (tự nhận key hoặc đăng nhập `ant`).
  - Model `claude-opus-5-5`, `output_config.effort: "medium"`, `max_tokens` ~16000.
  - Structured outputs: `messages.parse()` với `output_config.format = zodOutputFormat(VideoAnalysisSchema)` (`@anthropic-ai/sdk/helpers/zod`); đọc `parsed_output`, null thì báo lỗi.
  - Refusal fallback: dùng bản beta (`client.beta.messages.parse`, `betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`); trên bản beta, format lấy từ `betaStandardSchemaOutputFormat(schema)` (`@anthropic-ai/sdk/helpers/beta/standard-schema`). Nếu SDK cài được không có các helper này thì dùng bản không beta ở trên và ghi lại trong báo cáo.
  - Luôn kiểm tra `stop_reason` trước: `refusal` hoặc `max_tokens` → trả lỗi rõ ràng, không lưu.
  - Bắt lỗi theo loại của SDK (hết hạn mức 429, lỗi xác thực 401, lỗi mạng) → thông báo tiếng Việt dễ hiểu.
  - System prompt cố định: vai trò phân tích video affiliate TikTok; timestamp chỉ là ước lượng từ transcript; không khẳng định video sẽ viral hay ra đơn; trả lời tiếng Việt.
- `app/api/analyze/route.ts` (POST): nhận `video_id`, `transcript` (bắt buộc, tối đa ~20.000 ký tự), lấy thêm caption, duration, metrics mới nhất từ DB → gọi `lib/ai.ts` → trả kết quả **chưa lưu**.
- Phần **Phân tích** trong bảng bên phải của video:
  - Ô dán transcript → nút "Phân tích" (đang chạy thì nội dung cũ vẫn đọc được, có nút Hủy; lỗi thì có Thử lại, không mất chữ đã dán).
  - Hiện kết quả: Hook (loại + câu), timeline các phân đoạn, selling angle, CTA, key takeaway… Mọi trường **sửa được** trước khi lưu.
  - Nút: **Lưu phân tích** (insert `video_analyses`, `ai_model` = model thực tế trong response), **Phân tích lại**, **Lưu Hook** (tạo Hook từ `hook_text` + `hook_type`, gắn `video_id`, `analysis_id`).
  - Hiện lần phân tích gần nhất đã lưu; xem lại các lần trước.
- Danh sách video: cột Phân tích và Loại Hook; lọc thêm theo "đã/chưa phân tích" và theo hook type.
- Test: `VideoAnalysisSchema` chặn được output sai (thiếu trường, `hook_type` lạ).

## Xong khi
- [ ] Dán transcript một video thật → có kết quả trong ~1 phút, sửa được, lưu được.
- [ ] Lưu Hook từ kết quả → xuất hiện ở `/hooks` với video nguồn.
- [ ] Không có key/đăng nhập → báo lỗi rõ ràng, app không crash.
- [ ] Key không xuất hiện trong code phía trình duyệt (tìm `ANTHROPIC` trong `.next/static` → không thấy).
- [ ] Ghi lại số token in/out của 1 lần phân tích (từ `usage`) để ước tính chi phí.
