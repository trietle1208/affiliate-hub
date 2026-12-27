import { sql } from "@/lib/db";
import { isTikTok, videoFromLink, type LinkKind } from "@/lib/tiktok";

export type ExistingRecord = { kind: LinkKind; id: string; title: string };

export const existsMessage = (r: ExistingRecord) =>
  `Link này đã có ở ${r.kind === "video" ? "video" : "sản phẩm"} “${r.title}”`;

/** Bản ghi đã lưu link này. `link` là kết quả của resolveLink. */
export async function findByLink(link: string): Promise<ExistingRecord | null> {
  // Cùng một video có thể có link khác nhau (/@ten/… và /@/…), nên so theo mã video.
  const id = videoFromLink(link)?.id;
  // Sản phẩm thêm từ trước còn giữ query tracking; query của trang khác thì có thể là mã sản phẩm.
  const [row] = await sql<ExistingRecord[]>`
    select 'video' as kind, id, coalesce(title, creator_name, video_url) as title from videos
    where video_url = ${link} ${id ? sql`or video_url like ${`%/${id}`}` : sql``}
    union all
    select 'product', id, name from products
    where product_url = ${link}
      ${isTikTok(new URL(link)) ? sql`or rtrim(split_part(product_url, '?', 1), '/') = ${link}` : sql``}
    limit 1`;
  return row ?? null;
}
