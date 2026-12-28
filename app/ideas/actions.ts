"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/app/products/actions";
import { isMissingReference, sql } from "@/lib/db";
import { moveResult, type IdeaRow } from "@/lib/ideas";
import { RELATED_KINDS, type RelatedKind } from "@/lib/related";
import { ContentBriefSchema, fieldErrors, IDEA_STAGES, IdeaInput, PostedInput, type ContentBrief, type IdeaStage } from "@/lib/schemas";

const Id = z.uuid();
const INVALID: ActionResult = { ok: false, message: "Dữ liệu không hợp lệ" };
const NOT_FOUND: ActionResult = { ok: false, message: "Không tìm thấy ý tưởng" };

/** Màn Sản phẩm hiện số ý tưởng và danh sách ý tưởng của từng sản phẩm. */
function refresh() {
  revalidatePath("/ideas", "layout");
  revalidatePath("/products", "layout");
}

export async function createIdea(input: IdeaInput): Promise<ActionResult> {
  const p = IdeaInput.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0].message };
  const { video_id, ...idea } = p.data;
  try {
    const id = await sql.begin(async (tx) => {
      const [row] = await tx<{ id: string }[]>`insert into content_ideas ${tx(idea)} returning id`;
      if (video_id) await tx`insert into idea_videos ${tx({ idea_id: row.id, video_id })}`;
      return row.id;
    });
    refresh();
    return { ok: true, id };
  } catch (e) {
    if (isMissingReference(e)) return { ok: false, message: "Sản phẩm hoặc video này đã bị xóa" };
    throw e;
  }
}

export async function renameIdea(id: string, title: string): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return INVALID;
  const p = IdeaInput.shape.title.safeParse(title);
  if (!p.success) return { ok: false, message: p.error.issues[0].message };
  const r = await sql`update content_ideas set title = ${p.data} where id = ${idOk.data}`;
  if (r.count === 0) return NOT_FOUND;
  refresh();
  return { ok: true };
}

export async function saveIdeaNotes(id: string, notes: string): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  const notesOk = IdeaInput.shape.notes.safeParse(notes);
  if (!idOk.success || !notesOk.success) return INVALID;
  const r = await sql`update content_ideas set notes = ${notesOk.data} where id = ${idOk.data}`;
  if (r.count === 0) return NOT_FOUND;
  refresh();
  return { ok: true };
}

const Material = z.object({ id: Id, kind: z.enum(RELATED_KINDS), target: z.uuid() });

/** Gắn sản phẩm (thay sản phẩm đang có) hoặc thêm một video tham khảo. */
export async function attachToIdea(id: string, kind: RelatedKind, target: string): Promise<ActionResult> {
  const p = Material.safeParse({ id, kind, target });
  if (!p.success) return INVALID;
  try {
    if (p.data.kind === "product") {
      const r = await sql`update content_ideas set product_id = ${p.data.target} where id = ${p.data.id}`;
      if (r.count === 0) return NOT_FOUND;
    } else {
      await sql`
        insert into idea_videos (idea_id, video_id, sort_order)
        select ${p.data.id}::uuid, ${p.data.target}::uuid, coalesce(max(sort_order) + 1, 0) from idea_videos where idea_id = ${p.data.id}
        on conflict do nothing`;
    }
  } catch (e) {
    if (isMissingReference(e)) return { ok: false, message: "Ý tưởng, sản phẩm hoặc video này đã bị xóa" };
    throw e;
  }
  refresh();
  return { ok: true };
}

export async function detachFromIdea(id: string, kind: RelatedKind, target: string): Promise<ActionResult> {
  const p = Material.safeParse({ id, kind, target });
  if (!p.success) return INVALID;
  if (p.data.kind === "product")
    await sql`update content_ideas set product_id = null where id = ${p.data.id} and product_id = ${p.data.target}`;
  else await sql`delete from idea_videos where idea_id = ${p.data.id} and video_id = ${p.data.target}`;
  refresh();
  return { ok: true };
}

/** Lưu Brief lần đầu là sang giai đoạn Brief; ý tưởng đã đi xa hơn thì giữ nguyên giai đoạn. */
export async function saveBrief(id: string, brief: ContentBrief): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return INVALID;
  const p = ContentBriefSchema.safeParse(brief);
  if (!p.success) return { ok: false, message: "Dữ liệu chưa hợp lệ", errors: fieldErrors(p.error) };
  const r = await sql`
    update content_ideas set brief = ${sql.json(p.data)},
      stage_changed_at = case when stage = 'idea' then now() else stage_changed_at end,
      stage = case when stage = 'idea' then 'brief' else stage end
    where id = ${idOk.data}`;
  if (r.count === 0) return NOT_FOUND;
  refresh();
  return { ok: true };
}

/** `postedUrl` chỉ dùng khi sang Đã đăng, trống là chưa có link. */
export async function moveIdea(id: string, to: IdeaStage, postedUrl = ""): Promise<ActionResult> {
  const p = z.object({ id: Id, to: z.enum(IDEA_STAGES) }).safeParse({ id, to });
  if (!p.success) return INVALID;
  const link = PostedInput.safeParse({ posted_url: postedUrl });
  if (!link.success) return { ok: false, message: "Dữ liệu chưa hợp lệ", errors: fieldErrors(link.error) };

  const [idea] = await sql<Pick<IdeaRow, "stage" | "has_brief" | "dropped">[]>`
    select stage, brief is not null as has_brief, dropped_at is not null as dropped
    from content_ideas where id = ${p.data.id}`;
  if (!idea) return NOT_FOUND;
  if (idea.dropped) return { ok: false, message: "Ý tưởng này đã bỏ, khôi phục trước rồi mới chuyển được" };
  const result = moveResult(idea, p.data.to);
  if (result !== "move")
    return { ok: false, message: result === "brief" ? "Ý tưởng này chưa có Brief" : "Kịch bản của ý tưởng này chưa được chốt" };

  await sql`
    update content_ideas set stage = ${p.data.to},
      stage_changed_at = case when stage = ${p.data.to} then stage_changed_at else now() end
      ${p.data.to === "posted" ? sql`, posted_url = ${link.data.posted_url}` : sql``}
    where id = ${p.data.id}`;
  refresh();
  return { ok: true };
}

/** Bỏ hoặc khôi phục. Giai đoạn và nội dung giữ nguyên. */
export async function setIdeaDropped(id: string, dropped: boolean): Promise<ActionResult> {
  const p = z.object({ id: Id, dropped: z.boolean() }).safeParse({ id, dropped });
  if (!p.success) return INVALID;
  const r = await sql`
    update content_ideas set dropped_at = ${p.data.dropped ? sql`now()` : null} where id = ${p.data.id}`;
  if (r.count === 0) return NOT_FOUND;
  refresh();
  return { ok: true };
}

export async function deleteIdea(id: string): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return INVALID;
  await sql`delete from content_ideas where id = ${idOk.data}`;
  refresh();
  return { ok: true };
}
