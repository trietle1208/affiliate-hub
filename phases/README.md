# Các giai đoạn triển khai

Làm lần lượt từ trên xuống. Mỗi phase nhỏ đủ để AI làm xong trong một phiên.

| # | Phase | Kết quả nhìn thấy được |
|---|---|---|
| 00 | [Khởi tạo môi trường](00-setup.md) | `localhost:3000` chạy, DB có đủ bảng |
| 01 | [Layout & điều hướng](01-layout.md) | Sidebar + các trang trống |
| 02 | [Danh sách sản phẩm](02-products-list.md) | Thêm/sửa/xóa/lọc sản phẩm |
| 03 | [Chi tiết sản phẩm & lịch sử](03-product-detail.md) | Trang chi tiết, biểu đồ giá/hoa hồng |
| 04 | [Chấm điểm sản phẩm](04-scoring.md) | Tiêu chí tùy chỉnh, điểm qua các lần |
| 05 | [Lưu video](05-videos.md) | Dán link TikTok → có card video |
| 06 | [Chi tiết video, metrics & liên kết](06-video-detail.md) | Metrics theo ngày, link video ↔ sản phẩm |
| 07 | [Hook Library](07-hooks.md) | Thư viện Hook |
| 08 | [AI Video Analyzer](08-ai-analyzer.md) | Claude phân tích transcript |
| 09 | [Content Ideas & Brief](09-content-ideas.md) | Claude tạo content brief |
| 10 | [Dashboard & hoàn thiện](10-dashboard.md) | Dashboard số thật, backup, nghiệm thu MVP |

## Cách giao cho AI

Mở phiên mới (Claude Code trong thư mục này), gửi:

> Đọc CLAUDE.md và PLAN.md, sau đó làm đúng phạm vi trong `phases/NN-xxx.md`. Xong thì chạy các bước kiểm tra trong CLAUDE.md và báo lại từng mục "Xong khi".

Sau mỗi phase:
1. Tự mở app kiểm tra các mục "Xong khi".
2. `git add -A && git commit -m "phase NN: ..."` để có điểm quay lại nếu phase sau làm hỏng.
3. Một phiên mới cho phase tiếp theo (đỡ lẫn ngữ cảnh).

Nếu AI muốn đổi thiết kế (thêm bảng, thêm thư viện, đổi luồng): bảo nó cập nhật PLAN.md trước rồi mới code.
