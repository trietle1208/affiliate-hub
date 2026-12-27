# Affiliate Intelligence Hub — quy tắc cho AI

Thiết kế tổng thể: [PLAN.md](PLAN.md). Luồng việc và từng màn: [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md). Quy chuẩn giao diện: [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). Việc cần làm theo từng giai đoạn: [phases/](phases/README.md).
Mỗi lần chỉ làm **một** file phase. Không làm trước việc của phase sau.

## Stack (không tự ý đổi, không thêm thư viện ngoài danh sách)
- TypeScript, Next.js App Router, Tailwind CSS, shadcn/ui
- PostgreSQL 17 trong Docker; truy cập bằng `postgres` (postgres.js) và SQL viết tay. Không dùng ORM.
- Zod cho mọi schema (form, dữ liệu DB, output AI); React Hook Form; Recharts; Vitest
- AI: `@anthropic-ai/sdk`, model `claude-opus-5-5`, chỉ gọi từ server
- Cần thêm thư viện khác → hỏi người dùng trước.

## Quy ước
- Đọc/ghi dữ liệu bằng Server Actions trong `app/<route>/actions.ts`. Route API (`app/api/`) chỉ dùng cho AI và phục vụ file.
- Mọi input từ form hoặc từ bên ngoài (URL, oEmbed, output AI) phải validate bằng Zod trước khi ghi DB.
- Câu SQL luôn dùng tagged template của postgres.js (`sql\`... ${value}\``), không bao giờ nối chuỗi.
- Thay đổi schema = thêm file mới `db/migrations/NNN_ten.sql`; không sửa file migration đã chạy.
- Lịch sử giá/hoa hồng do trigger trong DB ghi; app không tự insert vào `product_history`.
- Metrics video là snapshot: luôn insert dòng mới, không update dòng cũ.
- Trước khi viết hoặc sửa giao diện, đọc docs/DESIGN_SYSTEM.md và làm đúng theo đó. Không tự thêm màu, cỡ chữ hay kiểu component mới.
- Giao diện tiếng Việt, chạy đúng ở cả nền sáng và nền tối.
- App chạy ở `127.0.0.1` (không có đăng nhập), không mở ra mạng ngoài.
- Không commit `.env.local`, `data/`, `backups/`.

## Trước khi báo xong một phase
1. `npm run lint` và `npm run typecheck` không lỗi.
2. `npm test` pass (nếu phase có test).
3. Tự kiểm tra từng mục trong phần "Xong khi" của file phase, báo lại mục nào đã kiểm tra, mục nào chưa.
