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
| Table + Kanban + Gallery | Bảng cho mọi danh sách, Kanban chỉ ở Ý tưởng | Theo DESIGN_SPEC |
| Inngest background jobs | Không dùng | Một lần phân tích AI chỉ vài chục giây, gọi thẳng từ route handler |
| Phân tích từ URL / file video | MVP: dán transcript + caption | TikTok không có API lấy nội dung video bất kỳ; tải video về vi phạm điều khoản. Upload file + speech-to-text để Phase 2 |

**Thêm vào** (chat chưa nói): **TikTok oEmbed** (`https://www.tiktok.com/oembed?url=...`) là endpoint công khai, hợp lệ, trả về title, author, thumbnail → Quick Save Video chỉ cần dán link.

> Cập nhật 28/12/2026: TikTok đã đổi oEmbed, link video giờ chỉ trả mã nhúng, không còn title, author, thumbnail ([tài liệu](https://developers.tiktok.com/doc/embed-videos/)). App lấy người đăng từ link, tiêu đề nhập tay, ảnh dán bằng Ctrl V hoặc chọn từ máy. Code vẫn đọc các trường này nếu TikTok trả lại.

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
│   ├── page.tsx                # Hôm nay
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
  status text not null default 'new'           -- migration 002; trước đó là 5 trạng thái
    check (status in ('new','watching','rejected')),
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

### Thay đổi cho Ý tưởng và Kịch bản (làm ở phase 06, 11, 13, 14)

Mỗi phase thêm một file migration riêng. SQL dưới đây là hướng thiết kế, tên cột giữ nguyên khi code.

```sql
-- Phase 06: một dòng duy nhất
create table app_settings (
  id boolean primary key default true check (id),
  ai jsonb not null default '{}'              -- xưng hô, giọng văn, từ cần tránh, giây, tỉ lệ, giây tối đa mỗi cảnh
);

-- Phase 11
alter table content_ideas
  alter column brief drop not null,
  add column stage text not null default 'idea'
    check (stage in ('idea','brief','script','filmed','posted')),
  add column stage_changed_at timestamptz not null default now(),
  add column dropped_at timestamptz,          -- Bỏ là đánh dấu riêng, giữ nguyên stage
  add column notes text,
  add column posted_url text,
  add column updated_at timestamptz not null default now();
-- chuyển dữ liệu từ status sang stage/dropped_at, rồi bỏ cột status

create table idea_videos (                    -- thay cho source_video_id
  idea_id uuid not null references content_ideas(id) on delete cascade,
  video_id uuid not null references videos(id) on delete cascade,
  sort_order int not null default 0,
  primary key (idea_id, video_id)
);

-- Phase 13: mỗi lần AI viết hoặc khôi phục = 1 phiên bản; sửa tay dồn vào một phiên bản "manual" cho tới mốc kế tiếp
create table idea_scripts (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references content_ideas(id) on delete cascade,
  hook jsonb not null,                        -- {type, text, reason}
  scenes jsonb not null,                      -- [{id, role, seconds, line, visual, on_screen, prompt, prompt_stale}]
  issues jsonb not null default '[]',         -- [{scene, message, suggestion, resolved}], scene là id của cảnh
  origin text not null,                       -- ai_write, ai_rewrite, ai_prompt, manual, restore
  origin_scene int,                           -- số thứ tự cảnh lúc AI viết lại
  locked_at timestamptz,                      -- lúc bấm Chốt kịch bản
  created_at timestamptz not null default now()
);

-- Phase 14
create table today_pins (
  id uuid primary key default gen_random_uuid(),
  task text not null,                         -- post, film, script, brief, attach_product, new_idea, score, analyze
  target_id uuid not null,
  pinned_on date not null,                    -- app ghi theo giờ của máy, vì Postgres trong Docker chạy giờ UTC
  done_at timestamptz
);
-- done_at do trigger trên content_ideas, products, video_analyses ghi khi bước đó hoàn thành
-- chỉ chặn trùng khi việc chưa xong, để ghim lại được việc đã xong nếu ý tưởng bị lùi giai đoạn
create unique index today_pins_open on today_pins (task, target_id) where done_at is null;
create table hidden_suggestions (
  task text not null,
  target_id uuid not null,
  hidden_at timestamptz not null default now(),
  primary key (task, target_id)
);
```

Seed `score_criteria` mặc định: Hoa hồng 20, Nhu cầu 20, Dễ làm video thu hút 20, Cạnh tranh 15 (`inverted`), Giá dễ chốt đơn 10, Đánh giá 10, Nhiều góc làm video 5.

**Công thức điểm** (`lib/scoring.ts`, có unit test):
`total = Σ (weight_i / Σweight) × r_i × 10`, với `r_i = inverted ? 11 − rating : rating` (rating 1–10). Lưu `total` vào `product_scores` và cập nhật `products.score`.

**Khi lên hosted (sau MVP):** thêm cột `user_id` + đăng nhập + RLS (hoặc chỉ bật đăng nhập 1 tài khoản), chuyển ảnh sang object storage. Phần còn lại giữ nguyên.

---

## 4. Màn hình

Chi tiết từng màn ở [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md), quy chuẩn giao diện ở [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

| Route | Nội dung |
|---|---|
| `/` | Hôm nay: việc đã ghim, đề xuất, quy trình |
| `/ideas` | Ý tưởng: Bảng và Kanban |
| `/ideas/[id]` | Trang làm việc: chất liệu, Brief, Kịch bản |
| `/products` | Bảng sản phẩm, chi tiết ở bảng bên phải (`?id=`) |
| `/videos` | Bảng video, chi tiết ở bảng bên phải (`?id=`) |
| `/hooks` | Thư viện Hook |
| `/settings` | Chấm điểm, Thiết lập AI, Giao diện |

---

## 5. AI với Claude (3 nhóm chức năng)

**Cấu hình chung** (`lib/ai.ts`):
- SDK `@anthropic-ai/sdk`, model `claude-opus-5-5`, ghi `effort` rõ ràng (bắt đầu `medium`; model này mặc định `medium`).
- Ép output đúng JSON bằng structured outputs: `client.messages.parse()` + `zodOutputFormat(schema)`, dùng chung Zod schema trong `lib/schemas.ts` → không phải tự parse JSON.
- Bật refusal fallback phía server (beta `server-side-fallback-2026-07-01`, `fallbacks: "default"`) và luôn kiểm tra `stop_reason` trước khi đọc kết quả; nếu `refusal` thì báo lỗi trên UI, không lưu.
- Key chỉ ở server: `ant auth login` trên máy (SDK tự nhận), hoặc `ANTHROPIC_API_KEY` trong `.env.local`. Không bao giờ để key trong code phía trình duyệt.

**1. Phân tích video** (phase 10): `POST /api/analyze`
- Input: transcript, caption, duration, metrics mới nhất.
- Output (Zod): `hook_text`, `hook_type` (enum), `segments[{start_s,end_s,label,summary}]`, `problem`, `solution`, `proof`, `cta`, `selling_angle`, `emotional_trigger`, `editing_style`, `key_takeaway`.
- Lưu `video_analyses` (các trường cần filter thành cột, còn lại vào `result`). Prompt nói rõ: timestamp chỉ ước lượng từ transcript, không khẳng định video sẽ viral.

**2. Viết Brief** (phase 12): `POST /api/brief`
- Input: thông tin product + điểm + các analysis của video đã link.
- Output: target audience, selling angle, hook direction, structure, CTA → lưu `content_ideas`.

**3. Kịch bản** (phase 13)
- 3 Hook khác loại, viết kịch bản theo cảnh, viết lại một cảnh, prompt tạo video, soát lỗi. Không chấm điểm, không dự đoán viral.
- App chỉ xuất kịch bản và prompt để copy, không gọi API tạo video.

Chi phí ước tính: khoảng vài cent USD cho mỗi lần phân tích (transcript video 30–60 giây). Sẽ đo thật ở phase 10.

Chưa làm: AI Product Insight, AI Product-Video Matching (MVP link thủ công).

---

## 6. Lộ trình

15 phase, chi tiết ở [phases/README.md](phases/README.md). Mỗi lần chỉ làm một phase.

| Nhóm | Phase |
|---|---|
| Nền móng và Sản phẩm (xong) | 00–03 |
| Giao diện mới, Sản phẩm, Chấm điểm | 04–06 |
| Video, Hook, AI phân tích | 07–10 |
| Ý tưởng, Brief, Kịch bản | 11–13 |
| Hôm nay, `Ctrl K`, backup, nghiệm thu | 14 |

Test tối thiểu (Vitest): `scoring.ts` (có tiêu chí inverted, tổng trọng số ≠ 100), `metrics.ts` (views = 0), validate output AI bằng Zod.

---

## 7. Để sau (Phase 2–3)

Lên hosted (Vercel + Supabase/Neon, thêm đăng nhập) · bulk update status · export CSV · upload video + speech-to-text · AI Product Insight / Matching · so sánh nhiều sản phẩm/video · đa nền tảng (Shopee, Amazon: thêm cột `platform`).

---

## 8. Rủi ro & lưu ý

- **Không có API metrics TikTok** cho video bất kỳ → views/likes nhập tay. Không crawl (vi phạm ToS, dễ hỏng).
- **Thumbnail URL từ TikTok CDN hết hạn** sau vài giờ/ngày → phải tải về lúc lưu.
- **Không có đăng nhập** → app chỉ chạy ở `127.0.0.1`, không mở ra mạng LAN/Internet.
- **Mất dữ liệu nếu xóa Docker volume** → có script `npm run db:backup` (`pg_dump` ra file trong `backups/`), chạy định kỳ.
- **Key Claude** chỉ nằm ở server / `.env.local`, file này không commit.
- Metrics công khai (views, likes) **không chứng minh doanh số**, nên UI ghi rõ nguồn và ngày cập nhật.
