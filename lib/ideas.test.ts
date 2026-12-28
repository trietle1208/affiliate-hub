import { describe, expect, it } from "vitest";
import { moveResult, nextStep } from "./ideas";
import { ContentBriefSchema, IDEA_STAGES, IdeaInput, type IdeaStage } from "./schemas";

const idea = (stage: IdeaStage, over: object = {}) => ({
  stage,
  product_id: "p" as string | null,
  has_brief: true,
  has_script: false,
  script_locked: false,
  posted_url: null as string | null,
  ...over,
});

describe("nextStep", () => {
  it("mỗi giai đoạn có đúng một bước tiếp theo", () => {
    expect(nextStep(idea("idea", { product_id: null }))?.label).toBe("Gắn sản phẩm");
    expect(nextStep(idea("idea", { has_brief: false }))).toEqual({ label: "Tạo Brief", to: "brief" });
    expect(nextStep(idea("brief"))).toEqual({ label: "Viết kịch bản", to: "script" });
    expect(nextStep(idea("brief", { has_script: true }))).toEqual({ label: "Viết tiếp kịch bản", to: "script" });
    expect(nextStep(idea("script"))?.to).toBe("filmed");
    expect(nextStep(idea("filmed"))?.to).toBe("posted");
  });

  it("đã đăng thì chỉ có nút khi đã lưu link", () => {
    expect(nextStep(idea("posted"))).toBeNull();
    expect(nextStep(idea("posted", { posted_url: "https://www.tiktok.com/@a/video/1" }))?.to).toBe("video");
  });

  it("lùi về Ý tưởng mà đã có Brief thì không gọi là Tạo Brief", () => {
    expect(nextStep(idea("idea"))?.label).toBe("Xem lại Brief");
  });
});

describe("moveResult", () => {
  it("sang Brief: chưa có Brief thì mở tab, có rồi thì chuyển", () => {
    expect(moveResult(idea("idea", { has_brief: false }), "brief")).toBe("brief");
    expect(moveResult(idea("idea"), "brief")).toBe("move");
  });

  it("tiến sang Kịch bản: chưa chốt thì mở tab, chốt rồi thì chuyển", () => {
    expect(moveResult(idea("idea"), "script")).toBe("script");
    expect(moveResult(idea("brief", { has_script: true }), "script")).toBe("script");
    expect(moveResult(idea("brief", { has_script: true, script_locked: true }), "script")).toBe("move");
  });

  it("sang Đã dựng, Đã đăng thì chuyển ngay, kể cả khi chưa có Brief", () => {
    expect(moveResult(idea("idea", { has_brief: false }), "filmed")).toBe("move");
    expect(moveResult(idea("brief"), "posted")).toBe("move");
  });

  it("lùi thì luôn chuyển ngay", () => {
    IDEA_STAGES.forEach((from, i) =>
      IDEA_STAGES.slice(0, i).forEach((to) => expect(moveResult(idea(from, { has_brief: false }), to)).toBe("move")),
    );
  });
});

describe("schema của ý tưởng", () => {
  it("Brief cần góc bán, các phần khác để trống được", () => {
    const brief = { target_audience: "", selling_angle: " Nhỏ gọn ", hook_direction: "", structure: [], cta: "" };
    expect(ContentBriefSchema.parse(brief).selling_angle).toBe("Nhỏ gọn");
    expect(ContentBriefSchema.safeParse({ ...brief, selling_angle: "  " }).success).toBe(false);
    const row = { label: "hook", seconds: NaN, content: "" };
    expect(ContentBriefSchema.safeParse({ ...brief, structure: [row] }).success).toBe(false);
  });

  it("ý tưởng chỉ cần tên", () => {
    expect(IdeaInput.parse({ title: " Bếp nhỏ " })).toEqual({
      title: "Bếp nhỏ",
      product_id: null,
      video_id: null,
      notes: null,
    });
    expect(IdeaInput.safeParse({ title: " " }).success).toBe(false);
  });
});
