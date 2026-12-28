import { ALL } from "@/components/products/meta";

/** Bộ lọc của màn Hook nằm trên URL. `favorite` là "1" khi chỉ xem Hook yêu thích. */
export type HooksView = { q: string; type: string; category: string; favorite: string };

export function hooksHref(v: HooksView) {
  const p = new URLSearchParams();
  if (v.q) p.set("q", v.q);
  if (v.type !== ALL) p.set("type", v.type);
  if (v.category !== ALL) p.set("category", v.category);
  if (v.favorite !== ALL) p.set("favorite", v.favorite);
  return p.size ? `/hooks?${p}` : "/hooks";
}
