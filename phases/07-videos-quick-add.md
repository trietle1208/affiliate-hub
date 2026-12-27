# Phase 07 — Video và Thêm nhanh

PLAN.md mục 1 (oEmbed), mục 8. DESIGN_SPEC mục 5.5, 5.8. Giao diện: [docs/DESIGN_SYSTEM.md](../docs/DESIGN_SYSTEM.md).

## Làm
- `lib/tiktok.ts`:
  - `normalizeTikTokUrl(url)`: chỉ nhận host `tiktok.com`, `www.tiktok.com`, `vm.tiktok.com`, `vt.tiktok.com`; bỏ query tracking.
  - `fetchOEmbed(url)`: timeout 10s, validate bằng Zod. Lỗi → `null`, **không** chặn việc lưu.
  - `downloadThumbnail(url)`: chỉ nhận `image/*`, tối đa 5 MB, lưu `data/uploads/<uuid>.<ext>`.
- `app/api/files/[name]/route.ts`: tên file phải khớp `^[0-9a-f-]+\.(jpg|jpeg|png|webp)$`, có header cache.
- **Thêm nhanh**: một ô nhập, tự nhận link video, link sản phẩm, link lạ, chữ thường. Đổi loại bằng một cú bấm. "Lưu và thêm tiếp". Link đã có thì mở bản ghi cũ. Lưu xong có thông báo kèm nút **Mở**.
  - Chữ thường lưu thành ý tưởng: làm ở phase 11. Trước đó không hiện lựa chọn này.
- `/videos`: bảng có ảnh nhỏ 24 × 36, lọc theo tìm kiếm, danh mục, loại nội dung. Lọc trên URL. Sửa, xóa video.
- `CONTENT_TYPES` trong `lib/schemas.ts`, kèm nhãn tiếng Việt.

## Xong khi
- [ ] Dán link TikTok thật → có video với ảnh, khởi động lại app ảnh vẫn còn.
- [ ] oEmbed lỗi → vẫn lưu được, nhập tay thông tin.
- [ ] Dán link đã có → báo và mở bản ghi cũ.
- [ ] `/api/files/..%2F.env.local` → 400 hoặc 404.
