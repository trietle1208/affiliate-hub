"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { parseInlineField, ProductInput, type InlineField, type ProductFormValues } from "@/lib/schemas";

export type ActionResult =
  | { ok: true }
  | { ok: false; message: string; errors?: Record<string, string> };

const Id = z.uuid("Id sản phẩm không hợp lệ");

function parse(input: unknown): { data: z.output<typeof ProductInput> } | { fail: ActionResult } {
  const r = ProductInput.safeParse(input);
  if (r.success) return { data: r.data };
  const errors = Object.fromEntries(
    Object.entries(z.flattenError(r.error).fieldErrors).map(([k, v]) => [k, v?.[0] ?? ""]),
  );
  return { fail: { ok: false, message: "Dữ liệu chưa hợp lệ", errors } };
}

export async function createProduct(input: ProductFormValues): Promise<ActionResult> {
  const p = parse(input);
  if ("fail" in p) return p.fail;
  await sql`insert into products ${sql(p.data)}`;
  revalidatePath("/products", "layout");
  return { ok: true };
}

export async function updateProduct(id: string, input: ProductFormValues): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return { ok: false, message: idOk.error.issues[0].message };
  const p = parse(input);
  if ("fail" in p) return p.fail;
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
