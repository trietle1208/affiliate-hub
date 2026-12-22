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
