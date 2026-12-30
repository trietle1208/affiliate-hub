# Affiliate Hub

App cá nhân để tìm sản phẩm và video TikTok Shop, rồi biến thành ý tưởng, Brief và kịch bản. Chạy trên máy ở `127.0.0.1`, không có đăng nhập nên không mở ra mạng ngoài.

## Cài đặt từ đầu

Cần Node 24 và Docker.

```bash
npm ci
cp .env.example .env.local   # đổi change-me ở cả POSTGRES_PASSWORD và DATABASE_URL
npm run db:up                # bật Postgres trong Docker
npm run db:migrate           # tạo bảng
npm run db:seed              # thêm tiêu chí chấm điểm mặc định
npm run dev                  # mở http://127.0.0.1:3000
```

Phần AI cần `ANTHROPIC_API_KEY` trong `.env.local`, hoặc đăng nhập bằng `ant auth login`. Không có thì các phần khác vẫn dùng được.

Mỗi lần lấy code mới về: `npm ci`, rồi `npm run db:migrate`.

## Backup

```bash
npm run db:backup
```

Lưu toàn bộ database ra `backups/<tên DB>_<ngày giờ>.sql`. Ảnh **không** nằm trong file này: chép thêm thư mục `data/uploads`. Nên cất cả hai ở ổ khác, vì `backups/` nằm cùng máy với database.

## Restore

1. Tắt app.
2. Khôi phục database. Lệnh này xóa hết dữ liệu đang có trong database rồi thay bằng bản backup, nên sẽ bắt gõ tên DB trước khi làm. Lỗi giữa chừng thì dữ liệu cũ còn nguyên.

   ```bash
   npm run db:restore backups/<file>.sql
   ```

3. Chép ảnh trở lại `data/uploads`.
4. Chạy `npm run db:migrate`, phòng khi bản backup cũ hơn code, rồi mở lại app.

Trên máy mới thì làm phần cài đặt tới `npm run db:up` trước, rồi restore.

## Phím tắt

| Phím | Việc |
|---|---|
| `Ctrl K` | Tìm và chuyển trang |
| `N` | Thêm nhanh |
| `↑` `↓` | Chọn dòng trong danh sách |
| `Enter` | Mở dòng đang chọn |
| `Esc` | Đóng bảng bên phải hoặc hộp thoại |

## Kiểm tra code

```bash
npm run lint
npm run typecheck
npm test
```

Thiết kế tổng thể ở [PLAN.md](PLAN.md), từng màn ở [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md).
