"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/app/products/actions";
import { sql } from "@/lib/db";
import { AiSettings, CriterionInput, type CriterionFormValues } from "@/lib/schemas";

/** Không đụng tới điểm đã lưu: sản phẩm chỉ có điểm mới khi được chấm lại. */
export async function saveCriteria(input: CriterionFormValues[]): Promise<ActionResult> {
  const p = z.array(CriterionInput).min(1).safeParse(input);
  if (!p.success) return { ok: false, message: "Dữ liệu chưa hợp lệ" };
  const rows = p.data.map((c, i) => ({ ...c, sort_order: i + 1 }));
  const r = await sql`
    update score_criteria c
    set name = v.name, weight = v.weight, inverted = v.inverted, is_active = v.is_active, sort_order = v.sort_order
    from jsonb_to_recordset(${sql.json(rows)}) as v(
      id uuid, name text, weight numeric, inverted boolean, is_active boolean, sort_order int
    )
    where c.id = v.id`;
  if (r.count !== rows.length) return { ok: false, message: "Có tiêu chí không còn trong dữ liệu, tải lại trang" };
  revalidatePath("/settings");
  revalidatePath("/products", "layout");
  return { ok: true };
}

export async function saveAiSettings(input: AiSettings): Promise<ActionResult> {
  const p = AiSettings.safeParse(input);
  if (!p.success) return { ok: false, message: "Dữ liệu chưa hợp lệ" };
  await sql`
    insert into app_settings (ai) values (${sql.json(p.data)})
    on conflict (id) do update set ai = excluded.ai`;
  revalidatePath("/settings");
  return { ok: true };
}
