import type { BriefContext } from "@/lib/ai";
import { sql } from "@/lib/db";
import { AiSettings, HOOK_TYPE_LABELS, type HookType } from "@/lib/schemas";

type IdeaRow = Pick<BriefContext, "title" | "notes" | "product"> & { brief: unknown };
type VideoRow = BriefContext["reference_videos"][number] & { hook_type: HookType | null };

/** Chất liệu đã lưu của một ý tưởng để gửi cho Claude, kèm Thiết lập AI. null khi ý tưởng không còn. */
export async function loadIdeaContext(id: string) {
  const [[row], videos, [settings]] = await Promise.all([
    sql<IdeaRow[]>`
      select i.title, i.notes, i.brief,
        case when p.id is not null then jsonb_build_object(
          'name', p.name, 'category', p.category, 'original_price', p.original_price, 'sale_price', p.sale_price,
          'rating', p.rating, 'sold_count', p.sold_count, 'notes', p.notes,
          'score', (
            select jsonb_build_object('total', s.total, 'criteria', s.breakdown)
            from product_scores s where s.product_id = p.id order by s.created_at desc limit 1)
        ) end as product
      from content_ideas i left join products p on p.id = i.product_id where i.id = ${id}`,
    sql<VideoRow[]>`
      select v.title, a.hook_text, a.hook_type, a.selling_angle, a.result as analysis
      from idea_videos i
      join videos v on v.id = i.video_id
      join lateral (
        select * from video_analyses where video_id = v.id order by created_at desc limit 1
      ) a on true
      where i.idea_id = ${id} order by i.sort_order, v.id`,
    sql<{ ai: unknown }[]>`select ai from app_settings`,
  ]);
  if (!row) return null;
  const { brief, ...idea } = row;
  const context: BriefContext = {
    ...idea,
    reference_videos: videos.map((v) => ({ ...v, hook_type: v.hook_type && HOOK_TYPE_LABELS[v.hook_type] })),
  };
  return { context, brief, settings: AiSettings.parse(settings?.ai ?? {}) };
}
