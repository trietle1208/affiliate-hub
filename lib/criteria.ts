import { sql } from "@/lib/db";
import type { Criterion } from "@/lib/scoring";

/** Mọi tiêu chí theo thứ tự ở Cài đặt, kể cả tiêu chí không dùng. */
export async function getCriteria(): Promise<Criterion[]> {
  return [
    ...(await sql<Criterion[]>`
      select id, name, weight::float8 as weight, inverted, is_active
      from score_criteria order by sort_order, name`),
  ];
}
