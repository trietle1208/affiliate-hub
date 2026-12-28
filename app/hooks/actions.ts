"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/app/products/actions";
import { isMissingReference, sql } from "@/lib/db";
import { fieldErrors, HookInput, type HookFormValues } from "@/lib/schemas";

const Id = z.uuid();
const INVALID: ActionResult = { ok: false, message: "Dữ liệu không hợp lệ" };
const NOT_FOUND: ActionResult = { ok: false, message: "Không tìm thấy Hook" };

/** Bảng của video cũng hiện Hook đã lưu. */
function refresh() {
  revalidatePath("/hooks");
  revalidatePath("/videos");
}

/** `videoId` là video nguồn, null khi thêm thẳng ở trang Hook. `analysisId` là lần phân tích đã tìm ra Hook. */
export async function createHook(
  input: HookFormValues,
  videoId: string | null = null,
  analysisId: string | null = null,
): Promise<ActionResult> {
  const videoOk = Id.nullable().safeParse(videoId);
  const analysisOk = Id.nullable().safeParse(analysisId);
  if (!videoOk.success || !analysisOk.success) return INVALID;
  const p = HookInput.safeParse(input);
  if (!p.success) return { ok: false, message: "Dữ liệu chưa hợp lệ", errors: fieldErrors(p.error) };
  try {
    await sql`insert into hooks ${sql({ ...p.data, video_id: videoOk.data, analysis_id: analysisOk.data })}`;
  } catch (e) {
    if (isMissingReference(e)) return { ok: false, message: "Video này đã bị xóa" };
    throw e;
  }
  refresh();
  return { ok: true };
}

export async function updateHook(id: string, input: HookFormValues): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return INVALID;
  const p = HookInput.safeParse(input);
  if (!p.success) return { ok: false, message: "Dữ liệu chưa hợp lệ", errors: fieldErrors(p.error) };
  const r = await sql`update hooks set ${sql(p.data)} where id = ${idOk.data}`;
  if (r.count === 0) return NOT_FOUND;
  refresh();
  return { ok: true };
}

export async function setHookFavorite(id: string, favorite: boolean): Promise<ActionResult> {
  const p = z.object({ id: Id, favorite: z.boolean() }).safeParse({ id, favorite });
  if (!p.success) return INVALID;
  const r = await sql`update hooks set is_favorite = ${p.data.favorite} where id = ${p.data.id}`;
  if (r.count === 0) return NOT_FOUND;
  refresh();
  return { ok: true };
}

export async function deleteHook(id: string): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return INVALID;
  await sql`delete from hooks where id = ${idOk.data}`;
  refresh();
  return { ok: true };
}
