# Affiliate Intelligence Hub — Plan triển khai MVP

Nguồn: đoạn chat ChatGPT "Ý tưởng Affiliate".

**Đã chốt:**
- Dùng cá nhân · TikTok Shop · Product và Video quan trọng như nhau
- AI trong app dùng **Claude API**
- **Chạy local trước** (localhost), lên hosted sau
- Hoàn thiện plan trước, rồi mới code

Mục tiêu MVP: một web app cá nhân để (1) lưu và chấm điểm sản phẩm TikTok Shop, có lịch sử giá và hoa hồng, (2) lưu video tham khảo, metrics và phân tích Hook/cấu trúc bằng AI, (3) liên kết sản phẩm với video rồi tạo Content Brief.

---

## 1. Khác biệt so với thiết kế của ChatGPT (và lý do)

Thiết kế trong chat hợp lý nhưng rộng cho một người dùng. Em giữ toàn bộ nghiệp vụ, chỉ cắt phần hạ tầng thừa:

| ChatGPT đề xuất | Plan này | Lý do |
|---|---|---|
| Làm frontend prototype trước, rồi mới nối DB | Làm thẳng trên DB thật | Tool cá nhân, không cần test UX với ai; prototype là làm 2 lần |
| Supabase (Auth, Storage, RLS, `user_id` mọi bảng) | Postgres chạy trong Docker, không đăng nhập, ảnh lưu ở thư mục local | Chạy localhost cho 1 người. Lên hosted thì đổi `DATABASE_URL` sang Supabase/Neon, SQL giữ nguyên |
| Tầng `services/*.service.ts` | Next.js Server Actions gọi thẳng DB | Bớt một tầng code; chỉ AI mới cần route API riêng |
| `product_scores` (từng tiêu chí) + `product_score_snapshots` | Một bảng `product_scores`: mỗi lần chấm là 1 dòng, chi tiết lưu JSONB | Snapshot sẵn trong mỗi dòng → đổi trọng số không làm sai điểm cũ |
| App tự ghi `product_history` | Trigger Postgres tự ghi khi giá/hoa hồng/trạng thái đổi | Không quên ghi, không phải viết code ở app |
| Bảng `categories` có `parent_id` | Cột `category text` | Danh mục cá nhân thường chỉ vài chục cái; dropdown lấy `distinct` |
| Table + Kanban + Gallery | Table (Products), Grid (Videos) | Kanban/Gallery để sau |
| Inngest background jobs | Không dùng | Một lần phân tích AI chỉ vài chục giây, gọi thẳng từ route handler |
| Phân tích từ URL / file video | MVP: dán transcript + caption | TikTok không có API lấy nội dung video bất kỳ; tải video về vi phạm điều khoản. Upload file + speech-to-text để Phase 2 |

**Thêm vào** (chat chưa nói): **TikTok oEmbed** (`https://www.tiktok.com/oembed?url=...`) là endpoint công khai, hợp lệ, trả về title, author, thumbnail → Quick Save Video chỉ cần dán link.

---

## 2. Stack & ngôn ngữ

**Ngôn ngữ: TypeScript** cho toàn bộ app (giao diện + server + gọi AI), **SQL** cho database.

| Thành phần | Chọn | Ghi chú |
|---|---|---|
| Framework | Next.js (App Router) | UI và server trong cùng một project |
| UI | Tailwind CSS + shadcn/ui | |
| Database | PostgreSQL 17 trong Docker (`docker-compose.yml`, 1 service) | Máy đã có Docker 20.10. Dữ liệu nằm trong Docker volume |
| Truy cập DB | `postgres` (postgres.js) + file SQL migration | Không ORM; SQL ở mục 3 chạy được nguyên văn |
| Validate / types | Zod | Một schema dùng chung cho form, DB và output của AI |
| Form | React Hook Form + Zod | |
| Biểu đồ | Recharts | |
| AI | `@anthropic-ai/sdk`, model `claude-opus-5-5` | Gọi từ server; xem mục 5 |
| Ảnh | Thư mục `data/uploads/`, phục vụ qua route `/api/files/[name]` | Thumbnail TikTok phải tải về vì URL gốc sẽ hết hạn |
| Test | Vitest | Chỉ cho logic: chấm điểm, ER, validate output AI |

Yêu cầu máy: Node 24 (đã có), Docker (đã có).

### Cấu trúc thư mục

```
affiliate-hub/
├── docker-compose.yml          # postgres:17 + volume
├── .env.local                  # DATABASE_URL, ANTHROPIC_API_KEY (không commit)
├── db/
│   ├── migrations/001_init.sql # schema mục 3
│   └── seed.sql                # tiêu chí chấm điểm mặc định
├── scripts/migrate.ts          # chạy các file .sql chưa chạy
├── app/
│   ├── page.tsx                # Dashboard
│   ├── products/  page.tsx · [id]/page.tsx · actions.ts
│   ├── videos/    page.tsx · [id]/page.tsx · actions.ts
│   ├── hooks/     page.tsx · actions.ts
│   ├── ideas/     page.tsx · actions.ts
│   ├── settings/  page.tsx · actions.ts
│   └── api/
│       ├── analyze/route.ts    # Claude: phân tích video
│       ├── brief/route.ts      # Claude: tạo content brief
│       └── files/[name]/route.ts
├── components/                 # layout/, products/, videos/, ... + ui/ (shadcn)
└── lib/
    ├── db.ts                   # kết nối postgres.js
    ├── schemas.ts              # Zod schemas = types
    ├── scoring.ts (+ .test.ts)
    ├── metrics.ts (+ .test.ts) # engagement rate
    ├── tiktok.ts               # oEmbed + tải thumbnail
    └── ai.ts                   # Anthropic client + prompt
```

---

## 3. Database schema (MVP)

```sql
create extension if not exists pgcrypto;

-- ===== Products =====
create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  product_url text,
  tiktok_product_id text,
  shop_name text,
  category text,
  image_path text,                          -- file trong data/uploads
  original_price numeric(14,2),
  sale_price numeric(14,2),
  commission_rate numeric(6,3),             -- %
  estimated_commission numeric(14,2)
    generated always as (sale_price * commission_rate / 100) stored,
  rating numeric(3,2),
  sold_count bigint,
  status text not null default 'inbox'
    check (status in ('inbox','researching','testing','active','rejected')),
  score numeric(5,2),                       -- điểm mới nhất (0–100), để sort/filter
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table product_history (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  sale_price numeric(14,2),
  commission_rate numeric(6,3),
  sold_count bigint,
  status text,
  recorded_at timestamptz not null default now()
);

create function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger trg_products_touch before update on products
  for each row execute function touch_updated_at();

-- Tự ghi history khi tạo mới hoặc khi giá / hoa hồng / sold / status thay đổi
create function log_product_history() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT'
     or (new.sale_price, new.commission_rate, new.sold_count, new.status)
        is distinct from (old.sale_price, old.commission_rate, old.sold_count, old.status) then
    insert into product_history(product_id, sale_price, commission_rate, sold_count, status)
    values (new.id, new.sale_price, new.commission_rate, new.sold_count, new.status);
  end if;
  return null;
end $$;
create trigger trg_product_history after insert or update on products
  for each row execute function log_product_history();

create table score_criteria (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  weight numeric(5,2) not null,             -- %, tổng các tiêu chí active = 100
  inverted boolean not null default false,  -- vd Competition: cạnh tranh càng cao điểm càng thấp
  description text,
  is_active boolean not null default true,
  sort_order int not null default 0
);

create table product_scores (                 -- mỗi lần chấm = 1 snapshot
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  total numeric(5,2) not null,                -- 0–100
  breakdown jsonb not null,                   -- [{criteria_id,name,weight,inverted,rating,note}]
  created_at timestamptz not null default now()
);

-- ===== Videos =====
create table videos (
  id uuid primary key default gen_random_uuid(),
  video_url text not null unique,
  creator_name text,
  title text,                                -- caption từ oEmbed
  thumbnail_path text,                       -- file trong data/uploads (URL TikTok sẽ hết hạn)
  duration_seconds int,
  category text,
  content_type text,                         -- review, demo, problem_solution, comparison, unboxing, storytelling, before_after, testimonial
  notes text,
  created_at timestamptz not null default now()
);

create table video_metrics (                   -- snapshot, không ghi đè
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references videos(id) on delete cascade,
  views bigint not null default 0,
  likes bigint not null default 0,
  comments bigint not null default 0,
  shares bigint not null default 0,
  saves bigint,
  recorded_at timestamptz not null default now()
);

create view video_latest_metrics as
select distinct on (video_id) video_id, views, likes, comments, shares, saves, recorded_at,
  round((likes + comments + shares)::numeric / nullif(views, 0) * 100, 2) as engagement_rate
from video_metrics order by video_id, recorded_at desc;

create table video_analyses (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references videos(id) on delete cascade,
  transcript text,
  hook_text text,
  hook_type text,          -- curiosity, problem, benefit, comparison, storytelling, social_proof, demonstration, shock
  selling_angle text,
  result jsonb not null,   -- segments [{start,end,label,summary}], problem, solution, proof, cta, editing_style, emotional_trigger, key_takeaway
  ai_model text not null,
  created_at timestamptz not null default now()
);

create table hooks (
  id uuid primary key default gen_random_uuid(),
  hook_text text not null,
  hook_type text,
  category text,
  video_id uuid references videos(id) on delete set null,
  analysis_id uuid references video_analyses(id) on delete set null,
  context text,            -- dùng trong ngữ cảnh nào (chat nhấn mạnh: không chỉ lưu text)
  is_favorite boolean not null default false,
  created_at timestamptz not null default now()
);

-- ===== Liên kết + output =====
create table product_videos (
  product_id uuid not null references products(id) on delete cascade,
  video_id uuid not null references videos(id) on delete cascade,
  relationship_type text not null default 'same_product', -- same_product, same_category, competitor, similar_angle
  notes text,
  primary key (product_id, video_id)
);

create table content_ideas (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id) on delete set null,
  source_video_id uuid references videos(id) on delete set null,
  title text not null,
  brief jsonb not null,    -- target_audience, selling_angle, hook_direction, structure[], cta
  status text not null default 'idea' check (status in ('idea','scripted','filmed','posted','dropped')),
  created_at timestamptz not null default now()
);

create index on products(status);
create index on product_history(product_id, recorded_at desc);
create index on product_scores(product_id, created_at desc);
create index on video_metrics(video_id, recorded_at desc);
create index on video_analyses(video_id, created_at desc);
create index on hooks(hook_type);
```

Seed `score_criteria` mặc định: Commission 20, Market Demand 20, Viral Potential 20, Competition 15 (`inverted`), Price Attractiveness 10, Product Rating 10, Content Potential 5.

**Công thức điểm** (`lib/scoring.ts`, có unit test):
`total = Σ (weight_i / Σweight) × r_i × 10`, với `r_i = inverted ? 11 − rating : rating` (rating 1–10). Lưu `total` vào `product_scores` và cập nhật `products.score`.

**Khi lên hosted (sau MVP):** thêm cột `user_id` + đăng nhập + RLS (hoặc chỉ bật đăng nhập 1 tài khoản), chuyển ảnh sang object storage. Phần còn lại giữ nguyên.

---

## 4. Màn hình MVP

| Route | Nội dung |
|---|---|
| `/` Dashboard | 4 số tổng (products, videos, high-potential ≥ 75, analyses), pipeline theo status, 5 product + 5 video mới nhất |
| `/products` | Table: search tên, filter status/category, sort score/commission/price. Nút **Quick Add** (dialog: tên, link, giá, % hoa hồng) |
| `/products/[id]` | Tabs **Overview** (thông tin + form chấm điểm + breakdown) · **Videos** (video đã link + nút link thêm) · **History** (chart giá/hoa hồng + bảng điểm qua các lần) · **Notes** |
| `/videos` | Grid card: thumbnail, creator, views, ER, content type, badge "Analyzed". Filter category/content type/hook type/analyzed. **Quick Save**: dán URL → oEmbed tự điền |
| `/videos/[id]` | Thông tin + form nhập metrics (tạo snapshot, hiện "cập nhật lúc…") + **Analyzer**: dán transcript → Analyze → xem/sửa kết quả → Save · Save Hook · Link Product · Create Content Idea |
| `/hooks` | Table: hook, type, category, video nguồn. Filter, group theo type, favorite, copy |
| `/ideas` | Danh sách Content Idea + nút "Tạo brief" từ 1 product + các analysis của video đã link |
| `/settings` | Quản lý tiêu chí chấm điểm (tên, trọng số, inverted, active). Báo lỗi nếu tổng trọng số ≠ 100 |

Style: SaaS dashboard nền sáng, sidebar cố định, ưu tiên tốc độ thao tác (theo chat).

---

## 5. AI với Claude (2 chức năng trong MVP)

**Cấu hình chung** (`lib/ai.ts`):
- SDK `@anthropic-ai/sdk`, model `claude-opus-5-5`, ghi `effort` rõ ràng (bắt đầu `medium`; model này mặc định `medium`).
- Ép output đúng JSON bằng structured outputs: `client.messages.parse()` + `zodOutputFormat(schema)`, dùng chung Zod schema trong `lib/schemas.ts` → không phải tự parse JSON.
- Bật refusal fallback phía server (beta `server-side-fallback-2026-07-01`, `fallbacks: "default"`) và luôn kiểm tra `stop_reason` trước khi đọc kết quả; nếu `refusal` thì báo lỗi trên UI, không lưu.
- Key chỉ ở server: `ant auth login` trên máy (SDK tự nhận), hoặc `ANTHROPIC_API_KEY` trong `.env.local`. Không bao giờ để key trong code phía trình duyệt.

**1. Video Analyzer**: `POST /api/analyze`
- Input: transcript, caption, duration, metrics mới nhất.
- Output (Zod): `hook_text`, `hook_type` (enum), `segments[{start_s,end_s,label,summary}]`, `problem`, `solution`, `proof`, `cta`, `selling_angle`, `emotional_trigger`, `editing_style`, `key_takeaway`.
- Lưu `video_analyses` (các trường cần filter thành cột, còn lại vào `result`). Prompt nói rõ: timestamp chỉ ước lượng từ transcript, không khẳng định video sẽ viral.

**2. Content Brief**: `POST /api/brief`
- Input: thông tin product + điểm + các analysis của video đã link.
- Output: target audience, selling angle, hook direction, structure, CTA → lưu `content_ideas`.

Chi phí ước tính: khoảng vài cent USD cho mỗi lần phân tích (transcript video 30–60 giây). Sẽ đo thật ở Sprint 4.

Chưa làm: AI Product Insight, AI Product-Video Matching (MVP link thủ công).

---

## 6. Lộ trình

Chi tiết từng bước để giao cho AI code: [phases/README.md](phases/README.md) (11 phase, mỗi sprint dưới đây gồm 2–3 phase).

| Sprint | Việc | Xong khi |
|---|---|---|
| **1. Nền móng** | `docker-compose.yml` (Postgres), migration + seed, khởi tạo Next.js + Tailwind + shadcn, layout sidebar, kết nối DB | `npm run dev` → mở `localhost:3000` thấy sidebar; `npm run db:migrate` tạo đủ bảng |
| **2. Products** | CRUD + Quick Add, table filter/sort, history (trigger) + chart, scoring + settings tiêu chí | Tạo SP, đổi giá → có history; chấm điểm, đổi trọng số → điểm cũ không đổi |
| **3. Videos & Hooks** | Quick Save qua oEmbed + tải thumbnail, metrics snapshot + ER, link product ↔ video, Hooks CRUD | Dán link TikTok → có card video với thumbnail; nhập metrics 2 lần → thấy 2 snapshot |
| **4. AI + Dashboard** | Analyzer, Save Hook từ analysis, Content Brief, Dashboard số thật | Đạt 12 tiêu chí DoD trong chat (bỏ tiêu chí "đăng nhập" vì chạy local) |

Test tối thiểu (Vitest): `scoring.ts` (có tiêu chí inverted, tổng trọng số ≠ 100), `metrics.ts` (views = 0), validate output AI bằng Zod.

---

## 7. Để sau (Phase 2–3)

Lên hosted (Vercel + Supabase/Neon, thêm đăng nhập) · Kanban/Gallery view · bulk update status · export CSV · global search (Postgres full-text) · auto-save · upload video + speech-to-text · AI Product Insight / Matching · so sánh nhiều sản phẩm/video · đa nền tảng (Shopee, Amazon: thêm cột `platform`).

---

## 8. Rủi ro & lưu ý

- **Không có API metrics TikTok** cho video bất kỳ → views/likes nhập tay. Không crawl (vi phạm ToS, dễ hỏng).
- **Thumbnail URL từ TikTok CDN hết hạn** sau vài giờ/ngày → phải tải về lúc lưu.
- **Không có đăng nhập** → app chỉ chạy ở `127.0.0.1`, không mở ra mạng LAN/Internet.
- **Mất dữ liệu nếu xóa Docker volume** → có script `npm run db:backup` (`pg_dump` ra file trong `backups/`), chạy định kỳ.
- **Key Claude** chỉ nằm ở server / `.env.local`, file này không commit.
- Metrics công khai (views, likes) **không chứng minh doanh số**, nên UI ghi rõ nguồn và ngày cập nhật.
