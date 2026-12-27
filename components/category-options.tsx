import { sql } from "@/lib/db";

/** Gợi ý cho mọi ô nhập danh mục (`list="categories"`), dùng chung giữa sản phẩm và video. */
export async function CategoryOptions() {
  const rows = await sql<{ category: string }[]>`
    select category from products where category is not null
    union
    select category from videos where category is not null
    order by category`;
  return (
    <datalist id="categories">
      {rows.map(({ category }) => (
        <option key={category} value={category} />
      ))}
    </datalist>
  );
}
