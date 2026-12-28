import { connection } from "next/server";
import { sql } from "@/lib/db";

/** Gợi ý cho mọi ô Danh mục (`list="categories"`), gồm cả Thêm nhanh mở từ trang bất kỳ. */
export async function CategoryOptions() {
  await connection();
  // Nằm ở layout: DB lỗi thì chỉ mất gợi ý, để trang tự báo lỗi thay vì hỏng cả khung app.
  const rows = await sql<{ category: string }[]>`
    select category from products where category is not null
    union select category from videos where category is not null
    union select category from hooks where category is not null
    order by category`.catch(() => []);
  return (
    <datalist id="categories">
      {rows.map(({ category }) => (
        <option key={category} value={category} />
      ))}
    </datalist>
  );
}
