import { writeBrief, type BriefContext } from "@/lib/ai";
import { sql } from "@/lib/db";
import { AiSettings, BriefInput, HOOK_TYPE_LABELS, type HookType } from "@/lib/schemas";

type IdeaRow = Pick<BriefContext, "title" | "notes" | "product">;
type VideoRow = BriefContext["reference_videos"][number] & { hook_type: HookType | null };

/** Viết nháp Brief từ chất liệu đã lưu của ý tưởng. Chưa lưu: người dùng xem, sửa rồi mới lưu. */
export async function POST(req: Request) {
  const p = BriefInput.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ message: p.error.issues[0].message }, { status: 400 });
  const { idea_id } = p.data;

  const [[idea], videos, [settings]] = await Promise.all([
    sql<IdeaRow[]>`
      select i.title, i.notes,
        case when p.id is not null then jsonb_build_object(
          'name', p.name, 'category', p.category, 'original_price', p.original_price, 'sale_price', p.sale_price,
          'rating', p.rating, 'sold_count', p.sold_count, 'notes', p.notes,
          'score', (
            select jsonb_build_object('total', s.total, 'criteria', s.breakdown)
            from product_scores s where s.product_id = p.id order by s.created_at desc limit 1)
        ) end as product
      from content_ideas i left join products p on p.id = i.product_id where i.id = ${idea_id}`,
    sql<VideoRow[]>`
      select v.title, a.hook_text, a.hook_type, a.selling_angle, a.result as analysis
      from idea_videos i
      join videos v on v.id = i.video_id
      join lateral (
        select * from video_analyses where video_id = v.id order by created_at desc limit 1
      ) a on true
      where i.idea_id = ${idea_id} order by i.sort_order, v.id`,
    sql<{ ai: unknown }[]>`select ai from app_settings`,
  ]);
  if (!idea) return Response.json({ message: "Không tìm thấy ý tưởng" }, { status: 404 });

  const context: BriefContext = {
    ...idea,
    reference_videos: videos.map((v) => ({ ...v, hook_type: v.hook_type && HOOK_TYPE_LABELS[v.hook_type] })),
  };
  // req.signal: bấm Hủy hoặc đóng tab thì dừng luôn lượt gọi Claude
  const r = await writeBrief(context, AiSettings.parse(settings?.ai ?? {}), req.signal);
  return r.ok ? Response.json({ brief: r.data }) : Response.json({ message: r.message }, { status: 502 });
}
