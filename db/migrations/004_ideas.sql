-- Ý tưởng: 5 giai đoạn, Bỏ là đánh dấu riêng, nhiều video tham khảo. Xem docs/DESIGN_SPEC.md mục 3.
alter table content_ideas
  alter column brief drop not null,
  add column stage text not null default 'idea'
    check (stage in ('idea', 'brief', 'script', 'filmed', 'posted')),
  add column stage_changed_at timestamptz not null default now(),
  add column dropped_at timestamptz,          -- Bỏ giữ nguyên stage, Khôi phục là về đúng chỗ cũ
  add column notes text,
  add column posted_url text,
  add column updated_at timestamptz not null default now();

create table idea_videos (                    -- thay cho source_video_id
  idea_id uuid not null references content_ideas(id) on delete cascade,
  video_id uuid not null references videos(id) on delete cascade,
  sort_order int not null default 0,
  primary key (idea_id, video_id)
);

-- Dữ liệu cũ không ghi lại đã đổi trạng thái lúc nào nên lấy ngày tạo.
update content_ideas set
  brief = nullif(brief, '{}'),
  stage = case status when 'scripted' then 'script' when 'dropped' then 'idea' else status end,
  stage_changed_at = created_at,
  dropped_at = case when status = 'dropped' then now() end;
insert into idea_videos (idea_id, video_id)
  select id, source_video_id from content_ideas where source_video_id is not null;

alter table content_ideas drop column status, drop column source_video_id;

create trigger trg_ideas_touch before update on content_ideas
  for each row execute function touch_updated_at();
