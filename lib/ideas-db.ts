import { sql } from "@/lib/db";

/** Các cột của IdeaRow, dùng với `content_ideas i left join products p`. Tách khỏi lib/ideas.ts vì file đó chạy cả ở trình duyệt. */
export const ideaColumns = sql`
  i.id, i.title, i.stage, i.dropped_at is not null as dropped, i.product_id, p.name as product_name,
  i.brief is not null as has_brief, i.posted_url,
  exists (select from idea_scripts where idea_id = i.id) as has_script,
  exists (select from idea_scripts where idea_id = i.id and locked_at is not null) as script_locked,
  floor(extract(epoch from now() - i.stage_changed_at) / 86400)::int as days`;
