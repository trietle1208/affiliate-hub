-- Màn Hôm nay: việc đã ghim và đề xuất đã ẩn. target_id là id của ý tưởng, sản phẩm hoặc video tùy theo task.
create table today_pins (
  id uuid primary key default gen_random_uuid(),
  task text not null
    check (task in ('post', 'film', 'script', 'brief', 'attach_product', 'new_idea', 'score', 'analyze')),
  target_id uuid not null,
  pinned_on date not null,                    -- app ghi theo giờ của máy; current_date trong container là giờ UTC
  done_at timestamptz
);
-- Chỉ chặn trùng khi việc chưa xong, để ghim lại được việc đã xong nếu ý tưởng bị lùi giai đoạn.
create unique index today_pins_open on today_pins (task, target_id) where done_at is null;

create table hidden_suggestions (
  task text not null
    check (task in ('post', 'film', 'script', 'brief', 'attach_product', 'new_idea', 'score', 'analyze')),
  target_id uuid not null,
  hidden_at timestamptz not null default now(),
  primary key (task, target_id)
);

-- Việc ghim tự xong khi hoàn thành bước đó, dù làm ở màn nào.
create function finish_idea_pins() returns trigger language plpgsql as $$
begin
  update today_pins set done_at = now()
  where done_at is null and (
    (target_id = new.id and (
      (task = 'attach_product' and new.product_id is not null)
      or (task = 'brief' and new.stage <> 'idea')
      or (task = 'script' and new.stage in ('script', 'filmed', 'posted'))
      or (task = 'film' and new.stage in ('filmed', 'posted'))
      or (task = 'post' and new.stage = 'posted')))
    or (task = 'new_idea' and target_id = new.product_id and new.dropped_at is null));
  return null;
end $$;
create trigger trg_ideas_finish_pins after insert or update on content_ideas
  for each row execute function finish_idea_pins();

create function finish_score_pins() returns trigger language plpgsql as $$
begin
  update today_pins set done_at = now() where done_at is null and task = 'score' and target_id = new.id;
  return null;
end $$;
create trigger trg_products_finish_pins after update of score on products
  for each row when (new.score is not null) execute function finish_score_pins();

create function finish_analyze_pins() returns trigger language plpgsql as $$
begin
  update today_pins set done_at = now() where done_at is null and task = 'analyze' and target_id = new.video_id;
  return null;
end $$;
create trigger trg_analyses_finish_pins after insert on video_analyses
  for each row execute function finish_analyze_pins();
