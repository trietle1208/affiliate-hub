# Phase 06 — Chi tiết video, metrics & liên kết sản phẩm

Tham chiếu: PLAN.md mục 3 (`video_metrics`, `video_latest_metrics`, `product_videos`).

## Làm
- `lib/metrics.ts`: `engagementRate({views, likes, comments, shares})` = `(likes + comments + shares) / views × 100`, làm tròn 2 chữ số; `views = 0` → `null`. Có test.
- Trang `/videos/[id]`:
  - Thumbnail, creator, title, link mở TikTok, category, content type, ghi chú.
  - Khối **Metrics**: form nhập views, likes, comments, shares, saves → **insert** snapshot mới. Hiện số mới nhất + ER + "cập nhật lúc …" (quá 7 ngày thì hiện màu cảnh báo "dữ liệu cũ"). Bảng các snapshot cũ, biểu đồ views theo thời gian.
  - Khối **Sản phẩm liên quan**: tìm và chọn sản phẩm để link, chọn `relationship_type` (4 loại), ghi chú; bỏ link.
  - Chừa chỗ cho khối Analyzer (phase 08).
- Card ở `/videos` hiện thêm views và ER (từ view `video_latest_metrics`); lọc thêm theo khoảng views, ER.
- Tab **Videos** ở `/products/[id]`: danh sách video đã link (thumbnail, views, ER, relationship_type), nút link thêm video (cùng cơ chế, chiều ngược lại).

## Xong khi
- [ ] Nhập metrics 2 lần → 2 snapshot, card hiện số của lần mới nhất.
- [ ] views = 0 → ER hiện "—", không lỗi chia cho 0.
- [ ] Link video với sản phẩm ở trang video → thấy video trong tab Videos của sản phẩm, và ngược lại.
- [ ] Link trùng một cặp → báo lỗi thân thiện, không crash.
