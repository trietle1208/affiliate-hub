"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCriteria } from "@/lib/criteria";
import { sql } from "@/lib/db";
import { fieldErrors, parseInlineField, ProductInput, RatingsInput, type InlineField, type ProductFormValues } from "@/lib/schemas";
import { computeScore, type Ratings } from "@/lib/scoring";

export type ActionResult =
  /** `id`: bản ghi vừa tạo, để thông báo có nút Mở. */
  | { ok: true; id?: string }
  | { ok: false; message: string; errors?: Record<string, string> };

const Id = z.uuid("Id sản phẩm không hợp lệ");

/** Bảng của video và trang của ý tưởng cũng hiện tên, giá của sản phẩm liên quan; Hôm nay hiện việc cần làm. */
function refresh() {
  revalidatePath("/");
  revalidatePath("/products", "layout");
  revalidatePath("/videos");
  revalidatePath("/ideas", "layout");
}

function parse(input: unknown): { data: z.output<typeof ProductInput> } | { fail: ActionResult } {
  const r = ProductInput.safeParse(input);
  if (r.success) return { data: r.data };
  return { fail: { ok: false, message: "Dữ liệu chưa hợp lệ", errors: fieldErrors(r.error) } };
}

export async function createProduct(input: ProductFormValues): Promise<ActionResult> {
  const p = parse(input);
  if ("fail" in p) return p.fail;
  const [{ id }] = await sql<{ id: string }[]>`insert into products ${sql(p.data)} returning id`;
  refresh();
  return { ok: true, id };
}

export async function updateProduct(id: string, input: ProductFormValues): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return { ok: false, message: idOk.error.issues[0].message };
  const p = parse(input);
  if ("fail" in p) return p.fail;
  const r = await sql`update products set ${sql(p.data)} where id = ${idOk.data}`;
  if (r.count === 0) return { ok: false, message: "Không tìm thấy sản phẩm" };
  refresh();
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return { ok: false, message: idOk.error.issues[0].message };
  await sql`delete from products where id = ${idOk.data}`;
  refresh();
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
  refresh();
  return { ok: true };
}

export async function saveProductNotes(id: string, notes: string): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  const notesOk = ProductInput.shape.notes.safeParse(notes);
  if (!idOk.success || !notesOk.success) return { ok: false, message: "Dữ liệu không hợp lệ" };
  const r = await sql`update products set notes = ${notesOk.data} where id = ${idOk.data}`;
  if (r.count === 0) return { ok: false, message: "Không tìm thấy sản phẩm" };
  refresh();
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
  refresh();
  return { ok: true };
}
