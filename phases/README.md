# Các giai đoạn triển khai

Làm lần lượt từ trên xuống. Mỗi phase nhỏ đủ để AI làm xong trong một phiên.

| # | Phase | Kết quả nhìn thấy được |
|---|---|---|
| 00 | [Khởi tạo môi trường](00-setup.md) | `localhost:3000` chạy, DB có đủ bảng |
| 01 | [Layout & điều hướng](01-layout.md) | Sidebar + các trang trống |
| 02 | [Danh sách sản phẩm](02-products-list.md) | Thêm/sửa/xóa/lọc sản phẩm |
| 03 | [Chi tiết sản phẩm & lịch sử](03-product-detail.md) | Trang chi tiết, biểu đồ giá/hoa hồng |
| 04 | [Nền giao diện](04-ui-foundation.md) | Giao diện mới, nền sáng/tối, trạng thái sản phẩm mới |
| 05 | [Bảng bên phải của Sản phẩm](05-products-panel.md) | Xem và sửa sản phẩm ngay trong danh sách |
| 06 | [Chấm điểm và Cài đặt](06-scoring.md) | Tiêu chí tùy chỉnh, thiết lập AI |
| 07 | [Video và Thêm nhanh](07-videos-quick-add.md) | Dán link → có video hoặc sản phẩm |
| 08 | [Bảng bên phải của Video](08-video-panel.md) | Số liệu theo ngày, liên kết video ↔ sản phẩm |
| 09 | [Hook](09-hooks.md) | Thư viện Hook |
| 10 | [AI phân tích video](10-ai-analyzer.md) | Claude phân tích lời thoại |
| 11 | [Ý tưởng](11-ideas.md) | Bảng, Kanban, trang làm việc, Brief nhập tay |
| 12 | [AI viết Brief](12-ai-brief.md) | Claude viết nháp Brief |
| 13 | [Kịch bản](13-ai-script.md) | Hook, bảng cảnh, soát lỗi, phiên bản |
| 14 | [Hôm nay và nghiệm thu](14-today.md) | Việc hôm nay, `Ctrl K`, backup |

Phase 00–03 đã xong theo thiết kế cũ. Chỗ nào khác với phase 04 trở đi thì làm theo phase mới hơn.

## Cách giao cho AI

Mở phiên mới (Claude Code trong thư mục này), gửi:

> Đọc CLAUDE.md, PLAN.md và docs/DESIGN_SYSTEM.md, sau đó làm đúng phạm vi trong `phases/NN-xxx.md`. Xong thì chạy các bước kiểm tra trong CLAUDE.md và báo lại từng mục "Xong khi".

Sau mỗi phase:
1. Tự mở app kiểm tra các mục "Xong khi".
2. `git add -A && git commit -m "phase NN: ..."` để có điểm quay lại nếu phase sau làm hỏng.
3. Một phiên mới cho phase tiếp theo (đỡ lẫn ngữ cảnh).

Nếu AI muốn đổi thiết kế (thêm bảng, thêm thư viện, đổi luồng): bảo nó cập nhật PLAN.md trước rồi mới code.
