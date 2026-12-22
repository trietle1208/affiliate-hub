# Phase 10 — Dashboard, backup & nghiệm thu MVP

Tham chiếu: PLAN.md mục 4 (Dashboard), mục 6 (DoD), mục 8 (backup).

## Làm
- Trang `/`:
  - 4 ô số: tổng sản phẩm, tổng video, sản phẩm điểm ≥ 75, số phân tích AI.
  - Pipeline: số sản phẩm theo 5 trạng thái (bấm vào → `/products?status=...`).
  - 5 sản phẩm điểm cao nhất, 5 sản phẩm cập nhật gần nhất, 5 video lưu gần nhất, 5 content idea mới nhất.
  - Trạng thái trống có hướng dẫn ("Chưa có sản phẩm — thêm sản phẩm đầu tiên").
  - Mọi số lấy bằng vài câu SQL gộp, không tải toàn bộ bảng.
- `npm run db:backup`: `pg_dump` qua `docker compose exec` ra `backups/YYYY-MM-DD_HHmm.sql`. `npm run db:restore <file>` có hỏi xác nhận trước khi ghi đè.
- `README.md`: cài đặt từ đầu (Docker, `npm install`, `db:up`, `db:migrate`, `db:seed`, đăng nhập Claude, `npm run dev`), backup/restore.
- Rà soát: trạng thái loading/lỗi ở các trang, toast khi lưu, không còn chỗ "chừa sẵn" trống.

## Nghiệm thu MVP (12 tiêu chí trong chat, bỏ "đăng nhập" vì chạy local)
- [ ] Mở app ở `127.0.0.1:3000`
- [ ] Thêm, sửa, xóa, tìm kiếm sản phẩm
- [ ] Quản lý giá và hoa hồng
- [ ] Tùy chỉnh trọng số Product Scoring
- [ ] Lưu lịch sử thay đổi sản phẩm
- [ ] Thêm và quản lý video TikTok
- [ ] Lưu lịch sử views, likes, comments, shares
- [ ] Phân tích video bằng transcript
- [ ] Lưu và tìm kiếm Hook
- [ ] Liên kết sản phẩm với nhiều video
- [ ] Tạo Content Brief từ dữ liệu nghiên cứu
- [ ] Dashboard hiển thị dữ liệu thực tế
- [ ] Backup rồi restore vào DB trống → dữ liệu còn đủ
