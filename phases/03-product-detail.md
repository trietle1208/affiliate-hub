# Phase 03 — Chi tiết sản phẩm & lịch sử

Tham chiếu: PLAN.md mục 3 (`product_history`, trigger), mục 4 (`/products/[id]`).

## Làm
- Trang `/products/[id]`, header: tên, shop, category, badge trạng thái, điểm (nếu có), 3 ô số: giá bán, % hoa hồng, hoa hồng ước tính. Nút Sửa, mở link sản phẩm.
- Tabs:
  - **Overview**: toàn bộ thông tin sản phẩm. Chừa sẵn chỗ cho khối "Chấm điểm" (phase 04).
  - **Videos**: chừa chỗ, hiện "Chưa có video liên kết" (phase 06 làm).
  - **History**: biểu đồ đường (Recharts) giá bán và % hoa hồng theo `recorded_at` (2 trục Y); bên dưới là bảng các lần thay đổi, đánh dấu trường nào đổi so với lần trước.
  - **Notes**: ô ghi chú lớn, nút Lưu.
- Tên sản phẩm ở `/products` bấm vào được để mở trang này.
- Tab đang chọn nằm trên URL (`?tab=history`).

## Không làm
Không tự insert `product_history` từ app (trigger đã làm).

## Xong khi
- [ ] Sửa giá 2 lần → tab History có 3 điểm trên biểu đồ và 3 dòng trong bảng.
- [ ] Chỉ sửa ghi chú → History không thêm dòng.
- [ ] ID không tồn tại → trang not-found.
