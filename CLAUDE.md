# Affiliate Intelligence Hub — quy tắc cho AI

@AGENTS.md

Thiết kế tổng thể: [PLAN.md](PLAN.md). Luồng việc và từng màn: [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md). Quy chuẩn giao diện: [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). Việc cần làm theo từng giai đoạn: [phases/](phases/README.md).
Mỗi lần chỉ làm **một** file phase. Không làm trước việc của phase sau.
Phase nào đã xong: xem commit `phase NN: …` trong `git log`.

Máy mới: `npm ci`, chép `.env.example` thành `.env.local` và đặt mật khẩu, rồi `npm run db:up`, `db:migrate`, `db:seed`, `dev`.

## Stack (không tự ý đổi, không thêm thư viện ngoài danh sách)
- TypeScript, Next.js App Router, Tailwind CSS
- shadcn/ui bản **Base UI** (`@base-ui/react`), không phải Radix: ghép phần tử bằng prop `render`, không có `asChild`. Link trông như nút: `<Link className={buttonVariants(…)}>`.
- PostgreSQL 17 trong Docker; truy cập bằng `postgres` (postgres.js) và SQL viết tay. Không dùng ORM.
- Zod cho mọi schema (form, dữ liệu DB, output AI); React Hook Form; Recharts; Vitest
- AI: `@anthropic-ai/sdk`, model `claude-opus-5-5`, chỉ gọi từ server
- Cần thư viện chưa có trong `package.json` (trừ `@anthropic-ai/sdk`, cài ở phase 10) → hỏi người dùng trước.

## Quy ước
- Đọc dữ liệu thẳng bằng `sql` trong Server Component; ghi bằng Server Actions trong `app/<route>/actions.ts`. Route API (`app/api/`) chỉ dùng cho AI và phục vụ file.
- Mọi input từ form hoặc từ bên ngoài (URL, oEmbed, output AI) phải validate bằng Zod trước khi ghi DB.
- Server Action trả về `ActionResult` (`app/products/actions.ts`) với câu lỗi tiếng Việt; lỗi dự đoán được thì không throw. Ghi xong gọi `revalidatePath` cho mọi route hiện dữ liệu đó.
- `cacheComponents` đang bật: component đọc DB hoặc `searchParams` phải nằm trong `<Suspense>` có khung chờ.
- Cột `numeric`, `bigint` từ postgres.js về là **chuỗi**: khai kiểu `string`, đổi bằng `Number()` hoặc cast `::float8` trước khi tính.
- Câu SQL luôn dùng tagged template của postgres.js (`sql\`... ${value}\``), không bao giờ nối chuỗi.
- Thay đổi schema = thêm file mới `db/migrations/NNN_ten.sql`; không sửa file migration đã chạy.
- Ngoại lệ so với quy tắc chung của người dùng: SQL của project này chỉ nằm trong `db/` (`npm run db:migrate` đọc `db/migrations/`), không lưu vào `/home/binh/tai-lieu-trien-khai`, không cần `rollback.sql` hay README tính năng.
- Lịch sử giá/hoa hồng do trigger trong DB ghi; app không tự insert vào `product_history`.
- Metrics video là snapshot: luôn insert dòng mới, không update dòng cũ.
- Trước khi viết hoặc sửa giao diện, đọc docs/DESIGN_SYSTEM.md và làm đúng theo đó. Không tự thêm màu, cỡ chữ hay kiểu component mới.
- Nếu skill trong `.claude/skills/` gợi ý khác docs/DESIGN_SYSTEM.md thì làm theo DESIGN_SYSTEM.
- Màn danh sách: bộ lọc, sắp xếp và dòng đang mở (`?id=`) nằm trên URL. Dùng lại `ListArea` + `SidePanel`; mẫu là `app/products/page.tsx`.
- Ô tự lưu dùng `createDraftStore` (`lib/draft-store.ts`); phím tắt mới phải qua `shortcutBlocked` (`lib/shortcuts.ts`).
- Giao diện tiếng Việt, chạy đúng ở cả nền sáng và nền tối.
- App chạy ở `127.0.0.1` (không có đăng nhập), không mở ra mạng ngoài.
- Không commit `.env.local`, `data/`, `backups/`.

## Trước khi báo xong một phase
1. `npm run lint` và `npm run typecheck` không lỗi.
2. `npm test` pass.
3. Tự kiểm tra từng mục trong phần "Xong khi" của file phase, báo lại mục nào đã kiểm tra, mục nào chưa.
