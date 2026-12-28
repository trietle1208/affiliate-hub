import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeVideo } from "./ai";
import { VideoAnalysisSchema, type VideoAnalysis } from "./schemas";

const analysis: VideoAnalysis = {
  hook_text: "Máy xay này nhỏ hơn cả chai nước của mình.",
  hook_type: "curiosity",
  segments: [{ start_s: 0, end_s: 4, label: "hook", summary: "So máy xay với chai nước" }],
  problem: "Máy to, ngại lôi ra",
  solution: "Xay ngay trong cốc",
  proof: "",
  cta: "Xem giá trong giỏ hàng",
  selling_angle: "Nhỏ gọn",
  emotional_trigger: "Tò mò",
  editing_style: "Nói nhanh",
  key_takeaway: "Mở đầu bằng một so sánh nhìn thấy được",
};

describe("VideoAnalysisSchema", () => {
  const ok = (value: object) => VideoAnalysisSchema.safeParse(value).success;

  it("nhận kết quả đúng mẫu, phần video không có là chuỗi rỗng", () => expect(ok(analysis)).toBe(true));

  it("chặn thiếu trường, loại Hook lạ, vai trò lạ, giây âm hoặc không phải số", () => {
    expect(ok({ ...analysis, cta: undefined })).toBe(false);
    expect(ok({ ...analysis, hook_type: "viral" })).toBe(false);
    const segment = (change: object) => ok({ ...analysis, segments: [{ ...analysis.segments[0], ...change }] });
    expect(segment({ label: "intro" })).toBe(false);
    expect(segment({ start_s: -1 })).toBe(false);
    expect(segment({ end_s: NaN })).toBe(false);
  });
});

describe("analyzeVideo", () => {
  const video = { title: null, duration_seconds: null, views: null, likes: null, comments: null, shares: null };
  const fetchMock = vi.fn<typeof fetch>();

  const reply = (body: object, status = 200) =>
    fetchMock.mockResolvedValue(Response.json(body, { status, headers: { "x-should-retry": "false" } }));
  const message = (stop_reason: string, ...texts: string[]) =>
    reply({
      type: "message",
      model: "claude-test",
      stop_reason,
      content: texts.map((text) => ({ type: "text", text })),
      usage: { input_tokens: 1, output_tokens: 1 },
    });
  const failure = async () => {
    const r = await analyzeVideo("lời thoại", video);
    return r.ok ? null : r.message;
  };

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "info").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("trả kết quả đúng mẫu kèm model đã trả lời, bỏ phần dở của model trước", async () => {
    message("end_turn", '{"hook_te', JSON.stringify(analysis));
    expect(await analyzeVideo("lời thoại", video)).toEqual({ ok: true, data: analysis, model: "claude-test" });
  });

  it("bị từ chối hoặc bị cắt thì báo lý do, kể cả khi có sẵn JSON", async () => {
    message("refusal", JSON.stringify(analysis));
    expect(await failure()).toContain("từ chối");
    message("max_tokens", '{"hook_text": "Máy');
    expect(await failure()).toContain("bị cắt");
  });

  it("kết quả sai mẫu hoặc trống thì báo lỗi, không ném", async () => {
    message("end_turn", JSON.stringify({ ...analysis, hook_type: "viral" }));
    expect(await failure()).toContain("không đúng mẫu");
    message("end_turn");
    expect(await failure()).toContain("không đúng mẫu");
  });

  it("lỗi API có câu riêng theo loại", async () => {
    const error = { type: "error", error: { type: "x", message: "x" } };
    reply(error, 401);
    expect(await failure()).toContain("không nhận key");
    reply(error, 429);
    expect(await failure()).toContain("hạn mức");
    reply(error, 529);
    expect(await failure()).toContain("quá tải");
  });
});
