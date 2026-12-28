import type { Fragment } from "postgres";
import { sql } from "@/lib/db";
import { formatCompact, formatVND, likePattern } from "@/lib/utils";
import { videoName } from "@/lib/videos";

export const RELATED_KINDS = ["product", "video"] as const;
export type RelatedKind = (typeof RELATED_KINDS)[number];

/** Một dòng ở phần Sản phẩm liên quan, Video liên quan và kết quả tìm để liên kết. */
export type RelatedItem = {
  id: string;
  name: string;
  /** Shop hoặc người đăng. */
  by: string | null;
  image: string | null;
  /** Giá hoặc lượt xem. */
  figure: string | null;
};

async function products(rest: Fragment): Promise<RelatedItem[]> {
  const rows = await sql<
    { id: string; name: string; shop_name: string | null; image_path: string | null; sale_price: string | null }[]
  >`select id, name, shop_name, image_path, sale_price from products ${rest}`;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    by: r.shop_name,
    image: r.image_path,
    figure: r.sale_price && formatVND(r.sale_price),
  }));
}

async function videos(rest: Fragment): Promise<RelatedItem[]> {
  const rows = await sql<
    { id: string; title: string | null; creator_name: string | null; thumbnail_path: string | null; views: number | null }[]
  >`
    select id, title, creator_name, thumbnail_path, m.views::float8 as views
    from videos left join video_latest_metrics m on m.video_id = videos.id ${rest}`;
  return rows.map((r) => ({
    id: r.id,
    name: videoName(r),
    by: r.title && r.creator_name, // chưa có tiêu đề thì người đăng đã nằm trong tên
    image: r.thumbnail_path,
    figure: r.views === null ? null : `${formatCompact(r.views)} lượt xem`,
  }));
}

export const productsOfVideo = (videoId: string) =>
  products(sql`where id in (select product_id from product_videos where video_id = ${videoId}) order by name, id`);

export const videosOfProduct = (productId: string) =>
  videos(sql`where id in (select video_id from product_videos where product_id = ${productId}) order by created_at desc, id`);

export const productOfIdea = (ideaId: string) =>
  products(sql`where id = (select product_id from content_ideas where id = ${ideaId})`);

export const videosOfIdea = (ideaId: string) =>
  videos(sql`join idea_videos i on i.video_id = videos.id where i.idea_id = ${ideaId} order by i.sort_order, id`);

export function searchRelated(kind: RelatedKind, q: string) {
  const pattern = likePattern(q);
  return kind === "product"
    ? products(sql`where name ilike ${pattern} or shop_name ilike ${pattern} order by updated_at desc limit 6`)
    : videos(sql`where title ilike ${pattern} or creator_name ilike ${pattern} order by created_at desc limit 6`);
}
