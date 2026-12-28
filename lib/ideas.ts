import { IDEA_STAGES, type IdeaStage } from "./schemas";

export type IdeaRow = {
  id: string;
  title: string;
  stage: IdeaStage;
  dropped: boolean;
  product_id: string | null;
  product_name: string | null;
  has_brief: boolean;
  has_script: boolean;
  /** Đã từng chốt một phiên bản kịch bản. */
  script_locked: boolean;
  posted_url: string | null;
  /** Số ngày trọn vẹn đã ở giai đoạn hiện tại. */
  days: number;
};

export const STAGE_LABELS: Record<IdeaStage, string> = {
  idea: "Ý tưởng",
  brief: "Brief",
  script: "Kịch bản",
  filmed: "Đã dựng",
  posted: "Đã đăng",
};

/** `to` là nơi nút đưa tới: ô gắn sản phẩm, một tab, giai đoạn mới, hoặc link video đã đăng. */
export type NextStep = { label: string; to: "product" | "brief" | "script" | "filmed" | "posted" | "video" };

/** Nút bước tiếp theo của một ý tưởng (DESIGN_SPEC mục 3); null khi đã đăng mà không có link. */
export function nextStep(idea: Pick<IdeaRow, "stage" | "product_id" | "has_brief" | "has_script" | "posted_url">): NextStep | null {
  switch (idea.stage) {
    case "idea":
      if (!idea.product_id) return { label: "Gắn sản phẩm", to: "product" };
      // Đã có Brief là ý tưởng bị chuyển lùi về đây.
      return { label: idea.has_brief ? "Xem lại Brief" : "Tạo Brief", to: "brief" };
    case "brief":
      return { label: idea.has_script ? "Viết tiếp kịch bản" : "Viết kịch bản", to: "script" };
    case "script":
      return { label: "Đánh dấu đã dựng", to: "filmed" };
    case "filmed":
      return { label: "Đánh dấu đã đăng", to: "posted" };
    case "posted":
      return idea.posted_url ? { label: "Mở video", to: "video" } : null;
  }
}

/**
 * Chuyển giai đoạn bằng tay (kéo thẻ hoặc menu), theo bảng ở DESIGN_SPEC 5.2:
 * "move" là chuyển ngay, "brief" và "script" là còn thiếu nội dung nên mở tab đó thay vì chuyển.
 */
export function moveResult(idea: Pick<IdeaRow, "stage" | "has_brief" | "script_locked">, to: IdeaStage): "move" | "brief" | "script" {
  if (IDEA_STAGES.indexOf(to) <= IDEA_STAGES.indexOf(idea.stage)) return "move";
  if (to === "brief" && !idea.has_brief) return "brief";
  if (to === "script" && !idea.script_locked) return "script";
  return "move";
}
