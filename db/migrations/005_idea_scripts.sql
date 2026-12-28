-- Kịch bản: mỗi dòng là một phiên bản, dòng mới nhất là bản đang sửa. Xem saveScript ở app/ideas/actions.ts.
create table idea_scripts (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references content_ideas(id) on delete cascade,
  hook jsonb not null,                        -- {type, text, reason}
  scenes jsonb not null,                      -- [{id, role, seconds, line, visual, on_screen, prompt, prompt_stale}]
  issues jsonb not null default '[]',         -- [{scene, message, suggestion, resolved}], scene là id của cảnh
  origin text not null
    check (origin in ('ai_write', 'ai_rewrite', 'ai_prompt', 'manual', 'restore')),
  origin_scene int,                           -- số thứ tự cảnh lúc AI viết lại
  locked_at timestamptz,                      -- lúc bấm Chốt kịch bản
  -- clock_timestamp: now() là lúc transaction bắt đầu, lượt lưu phải chờ khóa sẽ bị xếp sai thứ tự
  created_at timestamptz not null default clock_timestamp()
);
create index on idea_scripts(idea_id, created_at desc);
