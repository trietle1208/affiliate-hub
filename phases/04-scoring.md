# Phase 04 — Chấm điểm sản phẩm

Tham chiếu: PLAN.md mục 3 (`score_criteria`, `product_scores`, công thức điểm).

## Làm
- `lib/scoring.ts`: hàm thuần `computeScore(criteria, ratings) → { total, breakdown }`.
  - `r = inverted ? 11 − rating : rating`, rating nguyên 1–10.
  - `total = Σ (weight / Σweight) × r × 10`, làm tròn 1 chữ số, thang 0–100.
  - Chỉ tính tiêu chí `is_active`. Thiếu rating của tiêu chí active → lỗi.
- `lib/scoring.test.ts`: ví dụ trong chat (8, 9, 9, 7, 8, 9, 8 với trọng số mặc định, Competition không inverted) ra **83.5**; tiêu chí inverted; tổng trọng số ≠ 100 vẫn chuẩn hóa đúng; thiếu rating → lỗi.
- `/settings`: bảng tiêu chí — thêm, sửa tên/trọng số/mô tả, bật/tắt `inverted` và `is_active`, đổi thứ tự. Hiện tổng trọng số của các tiêu chí active; khác 100 thì cảnh báo màu (vẫn cho lưu).
- Tab **Overview** của `/products/[id]`, khối "Chấm điểm":
  - Form: mỗi tiêu chí active một thanh trượt/ô số 1–10 + ghi chú ngắn. Tổng điểm cập nhật ngay khi kéo (dùng chung `computeScore`).
  - Lưu → insert `product_scores` (breakdown chứa cả tên, trọng số, inverted lúc chấm) và cập nhật `products.score`, trong một transaction.
  - Hiện breakdown lần chấm gần nhất và nhãn: ≥ 75 "High potential", 50–74 "Medium", < 50 "Low".
- Tab **History**: thêm bảng "Lịch sử điểm" (ngày, tổng điểm, xem breakdown).

## Xong khi
- [ ] `npm test` pass, có test 83.5.
- [ ] Chấm điểm → điểm hiện ở trang chi tiết và cột điểm ở `/products`.
- [ ] Đổi trọng số trong Settings → điểm cũ trong lịch sử **không đổi**; chấm lại mới ra điểm mới.
