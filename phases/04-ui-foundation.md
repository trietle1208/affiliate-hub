# Phase 04 — Nền giao diện

Giao diện: [docs/DESIGN_SYSTEM.md](../docs/DESIGN_SYSTEM.md). Khung app: [docs/DESIGN_SPEC.md](../docs/DESIGN_SPEC.md) mục 4.

## Làm
- `app/globals.css`: token sáng, tối, màu trạng thái, thang cỡ chữ, bo góc theo DESIGN_SYSTEM mục 2.
- Đổi nền sáng/tối bằng `next-themes` (Sáng, Tối, Theo hệ thống): nút ở menu trái và mục Giao diện trong `/settings`.
- Khung app: menu trái 200px (Thêm nhanh, Hôm nay, Ý tưởng, Sản phẩm, Video, Hook, Cài đặt), đầu trang 52px, nội dung sát mép.
- Sửa component dùng chung theo DESIGN_SYSTEM mục 5: nút, ô nhập, ô chọn, nhãn, bảng, hộp thoại, tab, thông báo. Thêm khung chờ và khối trống.
- Phím `N` mở Thêm nhanh. Ở phase này Thêm nhanh vẫn chỉ thêm sản phẩm.
- Trạng thái sản phẩm còn 3: Mới (`new`), Đang theo (`watching`), Loại (`rejected`). Migration `002` chuyển dữ liệu cũ: inbox → new; researching, testing, active → watching.
- `/products` và `/products/[id]` theo giao diện mới. Sắp xếp bằng cách bấm tiêu đề cột.

## Không làm
Bảng bên phải và sửa tại chỗ (phase 05), chấm điểm (06), ô Thêm nhanh tự nhận link (07), `Ctrl K` (14).

## Xong khi
- [ ] Không còn màu viết trực tiếp (lệnh `grep` ở DESIGN_SYSTEM mục 10).
- [ ] Đổi nền, F5 → giữ nguyên lựa chọn, không chớp nền.
- [ ] Phím `N` mở hộp thoại, không chạy khi đang gõ trong ô nhập.
- [ ] Migration 002 không tạo thêm dòng lịch sử và không đổi `updated_at`.
- [ ] Thêm, sửa, xóa, lọc, sắp xếp sản phẩm vẫn chạy. Lọc không ra thì có nút Xóa bộ lọc.
- [ ] Xem ổn ở 1440 và 1280, cả hai nền.
