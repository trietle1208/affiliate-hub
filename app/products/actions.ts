"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCriteria } from "@/lib/criteria";
import { sql } from "@/lib/db";
import { existsMessage, findByLink, type ExistingRecord } from "@/lib/links";
import {
  parseForm,
  parseInlineField,
  ProductInput,
  RatingsInput,
  type InlineField,
  type ProductFormValues,
} from "@/lib/schemas";
import { computeScore, type Ratings } from "@/lib/scoring";
import { resolveLink } from "@/lib/tiktok";

export type ActionResult =
  | { ok: true }
  | { ok: false; message: string; errors?: Record<string, string> };

/** `existing`: link đã có trong app, trả về bản ghi cũ để mở. */
export type CreateResult =
  | { ok: true; id: string }
  | { ok: false; message: string; errors?: Record<string, string>; existing?: ExistingRecord };

const Id = z.uuid("Id sản phẩm không hợp lệ");

export async function createProduct(input: ProductFormValues): Promise<CreateResult> {
  const p = parseForm(ProductInput, input);
  if (!p.ok) return p;
  const product_url = p.data.product_url && (await resolveLink(p.data.product_url));
  const existing = product_url && (await findByLink(product_url));
  if (existing) {
    const message = existsMessage(existing);
    return { ok: false, message, errors: { product_url: message }, existing };
  }
  const [row] = await sql<{ id: string }[]>`
    insert into products ${sql({ ...p.data, product_url })} returning id`;
  revalidatePath("/", "layout");
  return { ok: true, id: row.id };
}

export async function updateProduct(id: string, input: ProductFormValues): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return { ok: false, message: idOk.error.issues[0].message };
  const p = parseForm(ProductInput, input);
  if (!p.ok) return p;
  const r = await sql`update products set ${sql(p.data)} where id = ${idOk.data}`;
  if (r.count === 0) return { ok: false, message: "Không tìm thấy sản phẩm" };
  revalidatePath("/products", "layout");
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return { ok: false, message: idOk.error.issues[0].message };
  await sql`delete from products where id = ${idOk.data}`;
  revalidatePath("/products", "layout");
  return { ok: true };
}

/** Sửa tại chỗ: mỗi lần đúng một trong 4 trường giá, % hoa hồng, danh mục, trạng thái. */
export async function updateProductField(id: string, field: InlineField, value: string): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return { ok: false, message: idOk.error.issues[0].message };
  const p = parseInlineField(field, value);
  if (!p.ok) return p;
  const r = await sql`update products set ${sql(p.data)} where id = ${idOk.data}`;
  if (r.count === 0) return { ok: false, message: "Không tìm thấy sản phẩm" };
  revalidatePath("/products", "layout");
  return { ok: true };
}

export async function saveProductNotes(id: string, notes: string): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  const notesOk = ProductInput.shape.notes.safeParse(notes);
  if (!idOk.success || !notesOk.success) return { ok: false, message: "Dữ liệu không hợp lệ" };
  const r = await sql`update products set notes = ${notesOk.data} where id = ${idOk.data}`;
  if (r.count === 0) return { ok: false, message: "Không tìm thấy sản phẩm" };
  revalidatePath("/products", "layout");
  return { ok: true };
}

/** Mỗi lần chấm là một dòng product_scores mới; products.score giữ điểm mới nhất để lọc và sắp xếp. */
export async function saveProductScore(id: string, ratings: Ratings): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  const ratingsOk = RatingsInput.safeParse(ratings);
  if (!idOk.success || !ratingsOk.success) return { ok: false, message: "Dữ liệu không hợp lệ" };

  let score: ReturnType<typeof computeScore>;
  const criteria = await getCriteria();
  try {
    score = computeScore(criteria, ratingsOk.data);
  } catch {
    return { ok: false, message: "Tiêu chí vừa được đổi ở Cài đặt. Tải lại trang rồi chấm lại" };
  }
  const { total, breakdown } = score;

  const found = await sql.begin(async (tx) => {
    const r = await tx`update products set score = ${total} where id = ${idOk.data}`;
    if (r.count === 0) return false;
    await tx`
      insert into product_scores (product_id, total, breakdown)
      values (${idOk.data}, ${total}, ${tx.json(breakdown)})`;
    return true;
  });
  if (!found) return { ok: false, message: "Không tìm thấy sản phẩm" };
  revalidatePath("/products", "layout");
  return { ok: true };
}
