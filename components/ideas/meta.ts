import { ALL } from "@/components/products/meta";
import type { Tone } from "@/components/ui/badge";
import type { IdeaStage } from "@/lib/schemas";

export const STAGE_TONES: Record<IdeaStage, Tone> = {
  idea: "neutral",
  brief: "info",
  script: "progress",
  filmed: "warning",
  posted: "success",
};

/** Bộ lọc của màn Ý tưởng nằm trên URL. `product` là id, `dropped` là "1" khi hiện cả ý tưởng đã bỏ. */
export type IdeasView = { q: string; stage: string; product: string; dropped: string };

export function ideasHref(v: IdeasView) {
  const p = new URLSearchParams();
  if (v.q) p.set("q", v.q);
  if (v.stage !== ALL) p.set("stage", v.stage);
  if (v.product !== ALL) p.set("product", v.product);
  if (v.dropped !== ALL) p.set("dropped", v.dropped);
  return p.size ? `/ideas?${p}` : "/ideas";
}

/** Bảng hay Kanban nằm trong cookie, để mở lại từ đâu cũng ra kiểu xem gần nhất. */
export const LAYOUT_COOKIE = "ideas_layout";
export type IdeasLayout = "table" | "kanban";

export const formatDays = (days: number) => (days < 1 ? "Dưới 1 ngày" : `${days} ngày`);
