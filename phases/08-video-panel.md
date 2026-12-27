# Phase 08 — Bảng bên phải của Video, số liệu, liên kết

PLAN.md mục 3 (`video_metrics`, `product_videos`). DESIGN_SPEC mục 5.5. Giao diện: [docs/DESIGN_SYSTEM.md](../docs/DESIGN_SYSTEM.md).

## Làm
- `lib/metrics.ts`: `engagementRate` = `(likes + comments + shares) / views × 100`, 2 chữ số; `views = 0` → `null`. Có test.
- `/videos?id=<uuid>` mở bảng bên phải (dùng lại `SidePanel`): ảnh, người đăng, mở TikTok, các phần Số liệu, Sản phẩm liên quan, Ghi chú.
- Số liệu: nhập tay, **insert** snapshot mới. Hiện "cập nhật lúc…", quá 7 ngày thì có nhãn dữ liệu cũ.
- Sản phẩm liên quan: tìm, liên kết, bỏ liên kết. Bảng sản phẩm có phần Video liên quan theo chiều ngược lại.
- Danh sách video thêm cột Lượt xem, Tương tác.

## Xong khi
- [ ] Nhập số liệu 2 lần → 2 snapshot, danh sách hiện số mới nhất.
- [ ] views = 0 → tương tác hiện "—".
- [ ] Liên kết ở một bên thấy ở bên kia. Liên kết trùng → báo lỗi dễ hiểu.
