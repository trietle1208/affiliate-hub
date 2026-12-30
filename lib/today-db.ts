import { sql } from "@/lib/db";

/**
 * Mọi việc đang chờ làm, theo điều kiện ở bảng đề xuất (DESIGN_SPEC 5.1). Bỏ qua ý tưởng đã Bỏ và sản phẩm đã Loại.
 * Bước nào làm xong thì việc ghim tự xong: trigger ở db/migrations/006_today.sql.
 */
export const openTasks = sql`
  select case
      when stage = 'filmed' then 'post'
      when stage = 'script' then 'film'
      when stage = 'brief' then 'script'
      when product_id is null then 'attach_product'
      else 'brief'
    end as task,
    id as target_id, title, null as creator_name, stage_changed_at as since
  from content_ideas where dropped_at is null and stage <> 'posted'
  union all
  select case when score is null then 'score' else 'new_idea' end, id, name, null,
    coalesce((select max(created_at) from product_scores where product_id = p.id), created_at)
  from products p
  where status <> 'rejected' and (score is null
    or (score >= 75 and not exists (select from content_ideas where product_id = p.id and dropped_at is null)))
  union all
  select 'analyze', id, title, creator_name, created_at
  from videos v where not exists (select from video_analyses where video_id = v.id)`;
