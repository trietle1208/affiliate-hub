# Phase 06 — Chấm điểm và Cài đặt

PLAN.md mục 3 (`score_criteria`, `product_scores`, công thức điểm). DESIGN_SPEC mục 5.4, 5.7. Giao diện: [docs/DESIGN_SYSTEM.md](../docs/DESIGN_SYSTEM.md).

## Làm
- `lib/scoring.ts`: hàm thuần `computeScore(criteria, ratings) → { total, breakdown }`.
  - `r = inverted ? 11 − rating : rating`, rating nguyên 1–10.
  - `total = Σ (weight / Σweight) × r × 10`, làm tròn 1 chữ số.
  - Chỉ tính tiêu chí `is_active`. Thiếu rating của tiêu chí đang dùng → lỗi.
- Test: (8, 9, 9, 7, 8, 9, 8), trọng số mặc định, Cạnh tranh không đảo → **83.5**; có đảo; tổng trọng số khác 100; thiếu rating.
- Migration: đổi tên 7 tiêu chí mặc định sang tiếng Việt, chỉ khi tên còn nguyên bản gốc: Hoa hồng, Nhu cầu, Dễ làm video thu hút, Cạnh tranh, Giá dễ chốt đơn, Đánh giá, Nhiều góc làm video. Sửa cả `db/seed.sql`.
- Bảng bên phải, phần Chấm điểm: mỗi tiêu chí một thanh 1–10, tổng đổi ngay khi kéo. Lưu trong một transaction: thêm `product_scores`, cập nhật `products.score`.
- `/settings`, phần Chấm điểm: tên, trọng số, đảo ngược, đang dùng, thứ tự. Tổng khác 100 thì cảnh báo nhưng vẫn cho lưu.
- `/settings`, phần Thiết lập AI: xưng hô, giọng văn, từ cần tránh, thời lượng mặc định (30), tỉ lệ (9:16), tối đa mỗi cảnh (8). Lưu ở bảng `app_settings` (PLAN.md mục 3).

## Xong khi
- [ ] `npm test` pass, có test 83.5.
- [ ] Chấm điểm → điểm hiện ở danh sách và bảng bên phải.
- [ ] Đổi trọng số → điểm cũ không đổi, chấm lại mới ra điểm mới.
- [ ] Tải lại trang, thiết lập AI còn nguyên.
