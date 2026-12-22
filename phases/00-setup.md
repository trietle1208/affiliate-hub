# Phase 00 — Khởi tạo môi trường

Tham chiếu: PLAN.md mục 2 (stack, cấu trúc thư mục) và mục 3 (schema).

## Làm
- `git init`, `.gitignore` (node_modules, .next, `.env.local`, `data/`, `backups/`).
- Khởi tạo Next.js (App Router, TypeScript, Tailwind, ESLint) **ngay trong thư mục hiện tại** (không tạo thư mục con). Giữ nguyên PLAN.md, CLAUDE.md, phases/.
- Cài shadcn/ui (khởi tạo + các component cơ bản: button, input, table, dialog, select, tabs, card, badge, form, sonner).
- `docker-compose.yml`: 1 service `postgres:17`, port `127.0.0.1:5432`, volume có tên, user/pass/db đọc từ env.
- `.env.example` (commit) và `.env.local` (không commit): `DATABASE_URL`, `ANTHROPIC_API_KEY` (để trống, dùng ở phase 08).
- `lib/db.ts`: export một client postgres.js dùng chung (tránh tạo nhiều kết nối khi hot reload ở dev).
- `db/migrations/001_init.sql`: **toàn bộ SQL ở PLAN.md mục 3**.
- `db/seed.sql`: 7 tiêu chí chấm điểm mặc định (PLAN.md mục 3, Competition `inverted = true`).
- `scripts/migrate.ts`: tạo bảng `_migrations(name, applied_at)`, chạy các file `.sql` chưa chạy theo thứ tự tên, mỗi file trong một transaction. Chạy bằng `tsx`.
- Script `package.json`:
  - `dev`: `next dev -H 127.0.0.1`
  - `db:up`: `docker compose up -d`
  - `db:migrate`: chạy `scripts/migrate.ts`
  - `db:seed`: chạy `db/seed.sql` (chỉ seed khi bảng `score_criteria` đang trống)
  - `test`: `vitest run`
- Cài Vitest, 1 test mẫu chạy được.

## Không làm
Chưa làm giao diện (phase 01). Chưa cài `@anthropic-ai/sdk` (phase 08).

## Xong khi
- [ ] `npm run db:up && npm run db:migrate && npm run db:seed` chạy không lỗi; chạy `db:migrate` lần 2 không làm gì thêm.
- [ ] `psql` (hoặc `docker compose exec`) thấy đủ bảng: products, product_history, score_criteria, product_scores, videos, video_metrics, video_analyses, hooks, product_videos, content_ideas, và view video_latest_metrics.
- [ ] Insert 1 product rồi update `sale_price` → `product_history` có 2 dòng; update `notes` → vẫn 2 dòng.
- [ ] `npm run dev` → mở `http://127.0.0.1:3000` được.
- [ ] `npm test`, `npm run lint`, `npx tsc --noEmit` pass.
