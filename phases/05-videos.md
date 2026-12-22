# Phase 05 — Lưu video

Tham chiếu: PLAN.md mục 3 (`videos`), mục 4 (`/videos`), mục 1 (oEmbed), mục 8 (thumbnail hết hạn).

## Làm
- `lib/tiktok.ts`:
  - `normalizeTikTokUrl(url)`: chỉ chấp nhận host `tiktok.com` / `www.tiktok.com` / `vm.tiktok.com` / `vt.tiktok.com`; bỏ query tracking.
  - `fetchOEmbed(url)`: gọi `https://www.tiktok.com/oembed?url=<url>`, timeout 10s, validate kết quả bằng Zod (`title`, `author_name`, `thumbnail_url`). Lỗi → trả `null`, **không** chặn việc lưu video.
  - `downloadThumbnail(url)`: tải ảnh, chỉ nhận `image/*`, tối đa 5 MB, lưu `data/uploads/<uuid>.<ext>`, trả về tên file.
- `app/api/files/[name]/route.ts`: trả file trong `data/uploads/`. Tên file phải khớp `^[0-9a-f-]+\.(jpg|jpeg|png|webp)$` (chống `../`). Có header cache.
- **Quick Save** ở `/videos`: dán URL → gọi oEmbed → điền sẵn creator, title, thumbnail → chọn category, content type → Lưu. URL trùng → báo "Video đã có" và mở video đó.
- Trang `/videos`: lưới card (thumbnail, creator, title rút gọn, content type, category). Lọc theo category, content type; tìm theo creator/title. Lọc trên URL.
- Sửa/xóa video.
- Hằng số `CONTENT_TYPES` (8 loại ở PLAN.md) đặt trong `lib/schemas.ts`.

## Không làm
Metrics, ER, badge "Analyzed" (phase 06/08). Không tải video về.

## Xong khi
- [ ] Dán link TikTok thật → có card với thumbnail; thumbnail vẫn hiện sau khi khởi động lại app (ảnh nằm trong `data/uploads`).
- [ ] Dán link không phải TikTok → báo lỗi.
- [ ] oEmbed lỗi (ví dụ tắt mạng) → vẫn lưu được video, nhập tay thông tin.
- [ ] `/api/files/..%2F.env.local` → 400/404.
