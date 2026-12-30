"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/app/products/actions";
import { hooksHref } from "@/components/hooks/meta";
import { ALL } from "@/components/products/meta";
import { sql } from "@/lib/db";
import type { HookRow } from "@/lib/hooks";
import { STAGE_LABELS, type IdeaRow } from "@/lib/ideas";
import { searchRelated, type RelatedItem } from "@/lib/related";
import { HOOK_TYPE_LABELS } from "@/lib/schemas";
import { localDay, TASK_KINDS, type TaskKind } from "@/lib/today";
import { openTasks } from "@/lib/today-db";
import { likePattern } from "@/lib/utils";

const Task = z.object({ task: z.enum(TASK_KINDS), target: z.uuid() });
const INVALID: ActionResult = { ok: false, message: "Dữ liệu không hợp lệ" };

export async function pinTask(task: TaskKind, target: string): Promise<ActionResult> {
  const p = Task.safeParse({ task, target });
  if (!p.success) return INVALID;
  // Chỉ ghim việc còn đang chờ: bước đã làm xong ở tab khác thì sẽ không có gì đánh dấu xong cho nó nữa.
  const r = await sql`
    insert into today_pins (task, target_id, pinned_on)
    select task, target_id, ${localDay(new Date())}::date from (${openTasks}) t
    where task = ${p.data.task} and target_id = ${p.data.target}
    on conflict do nothing`;
  revalidatePath("/");
  return r.count ? { ok: true } : { ok: false, message: "Việc này đã xong hoặc đã được ghim" };
}

export async function unpinTask(id: string): Promise<ActionResult> {
  const idOk = z.uuid().safeParse(id);
  if (!idOk.success) return INVALID;
  await sql`delete from today_pins where id = ${idOk.data}`;
  revalidatePath("/");
  return { ok: true };
}

/** Hoàn tác bỏ ghim, giữ ngày ghim cũ để nhãn "3 ngày" không tính lại từ đầu. */
export async function restorePin(task: TaskKind, target: string, pinnedOn: string): Promise<ActionResult> {
  const p = Task.extend({ pinned_on: z.iso.date() }).safeParse({ task, target, pinned_on: pinnedOn });
  if (!p.success) return INVALID;
  await sql`
    insert into today_pins (task, target_id, pinned_on) values (${p.data.task}, ${p.data.target}, ${p.data.pinned_on})
    on conflict do nothing`;
  revalidatePath("/");
  return { ok: true };
}

export async function setSuggestionHidden(task: TaskKind, target: string, hidden: boolean): Promise<ActionResult> {
  const p = Task.extend({ hidden: z.boolean() }).safeParse({ task, target, hidden });
  if (!p.success) return INVALID;
  if (p.data.hidden)
    await sql`
      insert into hidden_suggestions (task, target_id) values (${p.data.task}, ${p.data.target}) on conflict do nothing`;
  else await sql`delete from hidden_suggestions where task = ${p.data.task} and target_id = ${p.data.target}`;
  revalidatePath("/");
  return { ok: true };
}

export type SearchItem = { key: string; name: string; note: string | null; href: string };
export type SearchGroup = { label: string; items: SearchItem[] };

/** Ctrl K: tìm trong sản phẩm, video, ý tưởng và Hook. Nhóm không có kết quả thì bỏ. */
export async function searchAll(query: string): Promise<SearchGroup[]> {
  const q = z.string().trim().min(1).max(200).safeParse(query);
  if (!q.success) return [];
  const pattern = likePattern(q.data);
  const [products, videos, ideas, hooks] = await Promise.all([
    searchRelated("product", q.data),
    searchRelated("video", q.data),
    sql<Pick<IdeaRow, "id" | "title" | "stage" | "dropped">[]>`
      select id, title, stage, dropped_at is not null as dropped from content_ideas
      where title ilike ${pattern} order by dropped, updated_at desc limit 6`,
    sql<Pick<HookRow, "id" | "hook_text" | "hook_type">[]>`
      select id, hook_text, hook_type from hooks
      where hook_text ilike ${pattern} or context ilike ${pattern} order by created_at desc limit 6`,
  ]);
  const related = (path: string) => (r: RelatedItem) => ({ key: r.id, name: r.name, note: r.by, href: `${path}?id=${r.id}` });
  return [
    { label: "Sản phẩm", items: products.map(related("/products")) },
    { label: "Video", items: videos.map(related("/videos")) },
    {
      label: "Ý tưởng",
      items: ideas.map((i) => ({
        key: i.id,
        name: i.title,
        note: i.dropped ? "Đã bỏ" : STAGE_LABELS[i.stage],
        href: `/ideas/${i.id}`,
      })),
    },
    {
      label: "Hook",
      // Hook không có trang riêng nên mở danh sách đã lọc đúng câu đó
      items: hooks.map((h) => ({
        key: h.id,
        name: h.hook_text,
        note: h.hook_type && HOOK_TYPE_LABELS[h.hook_type],
        href: hooksHref({ q: h.hook_text, type: ALL, category: ALL, favorite: ALL }),
      })),
    },
  ].filter((g) => g.items.length > 0);
}
