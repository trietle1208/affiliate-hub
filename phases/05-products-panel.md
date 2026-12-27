# Phase 05 — Bảng bên phải của Sản phẩm

DESIGN_SPEC mục 5.4. Giao diện: [docs/DESIGN_SYSTEM.md](../docs/DESIGN_SYSTEM.md).

## Làm
- Component dùng chung `SidePanel` (rộng 500px, đẩy danh sách) và `PanelSection` (thu gọn được). Phase 08 dùng lại.
- `/products?id=<uuid>` mở bảng bên phải: tên, trạng thái, giá, hoa hồng, nút mở link. Các phần: Lịch sử giá, Ghi chú (tự lưu), Thông tin khác.
- Khi mở, danh sách chỉ còn: tên, giá, điểm, trạng thái. Bấm dòng khác thì đổi nội dung, không đóng.
- Sửa tại chỗ trên bảng: giá, % hoa hồng, danh mục, trạng thái.
- Phím `↑` `↓` chọn dòng, `Enter` mở, `Esc` đóng.
- `/products/[id]` chuyển hướng về `/products?id=…`, bỏ trang cũ.

## Xong khi
- [ ] F5 vẫn mở đúng sản phẩm, bộ lọc và thứ tự giữ nguyên.
- [ ] Sửa giá tại chỗ → hoa hồng ước tính đổi, lịch sử thêm một dòng. Nhập sai → báo lỗi, giữ chữ đã gõ.
- [ ] Ở 1280px, danh sách vẫn đọc được tên và trạng thái.
- [ ] Id không tồn tại → báo không tìm thấy, danh sách vẫn dùng được.
