import { ALL } from "@/components/products/meta";

/** Toàn bộ trạng thái của màn Video nằm trên URL: bộ lọc và video đang mở. */
export type VideosView = {
  q: string;
  category: string;
  type: string;
  hook: string;
  /** "yes", "no" hoặc ALL. */
  analyzed: string;
  id: string | null;
};

export function videosHref(v: VideosView) {
  const p = new URLSearchParams();
  if (v.q) p.set("q", v.q);
  if (v.category !== ALL) p.set("category", v.category);
  if (v.type !== ALL) p.set("type", v.type);
  if (v.hook !== ALL) p.set("hook", v.hook);
  if (v.analyzed !== ALL) p.set("analyzed", v.analyzed);
  if (v.id) p.set("id", v.id);
  return p.size ? `/videos?${p}` : "/videos";
}
