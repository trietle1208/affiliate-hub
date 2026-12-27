import type { Tone } from "@/components/ui/badge";
import type { ProductStatus } from "@/lib/schemas";

// Giá trị "không lọc" của status/category trong UI (không bao giờ nằm trên URL).
export const ALL = "__all__";

export const STATUS_META: Record<ProductStatus, { label: string; tone: Tone }> = {
  new: { label: "Mới", tone: "info" },
  watching: { label: "Đang theo", tone: "success" },
  rejected: { label: "Loại", tone: "neutral" },
};

// Dạng {value: nhãn} mà prop `items` của Select hiểu.
export const STATUS_ITEMS = Object.fromEntries(
  Object.entries(STATUS_META).map(([k, v]) => [k, v.label]),
);

export const PRODUCT_SORTS = ["updated", "score", "commission", "price_desc", "price_asc"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

/** Toàn bộ trạng thái của màn Sản phẩm nằm trên URL: bộ lọc, thứ tự và sản phẩm đang mở. */
export type ProductsView = { q: string; status: string; category: string; sort: string; id: string | null };

export function productsHref(v: ProductsView) {
  const p = new URLSearchParams();
  if (v.q) p.set("q", v.q);
  if (v.status !== ALL) p.set("status", v.status);
  if (v.category !== ALL) p.set("category", v.category);
  if (v.sort !== "updated") p.set("sort", v.sort);
  if (v.id) p.set("id", v.id);
  return p.size ? `/products?${p}` : "/products";
}
