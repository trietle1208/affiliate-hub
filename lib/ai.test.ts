import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeVideo, writeBrief } from "./ai";
import { AiSettings, ContentBriefSchema, VideoAnalysisSchema, type ContentBrief, type VideoAnalysis } from "./schemas";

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

describe("gọi Claude", () => {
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

  describe("writeBrief", () => {
    const brief: ContentBrief = {
      target_audience: "Người đi làm",
      selling_angle: "Nhỏ gọn",
      hook_direction: "Gây tò mò bằng kích thước",
      structure: [{ label: "hook", seconds: 4, content: "So máy xay với chai nước" }],
      cta: "Xem giá trong giỏ hàng",
    };
    const video = { title: null, hook_type: "Gây tò mò", analysis: {} };
    const idea = {
      title: "Xay sinh tố tại bàn làm việc",
      notes: null,
      product: { name: "Máy xay mini" },
      reference_videos: [
        { ...video, hook_text: "Nhỏ hơn cả chai nước", selling_angle: "Nhỏ gọn" },
        { ...video, hook_text: "Hai mươi giây là xong", selling_angle: "Nhanh" },
      ],
    };
    const write = () => writeBrief(idea, AiSettings.parse({ avoid_words: "rẻ nhất", duration_seconds: 45 }));

    it("gửi đủ sản phẩm, mọi video đã phân tích và thiết lập AI", async () => {
      message("end_turn", JSON.stringify(brief));
      expect(await write()).toEqual({ ok: true, data: brief, model: "claude-test" });
      const sent = JSON.parse(String(fetchMock.mock.calls[0][1]?.body)).messages[0].content;
      for (const part of ["Máy xay mini", "Nhỏ hơn cả chai nước", "Hai mươi giây là xong", "rẻ nhất", '"duration_seconds": 45'])
        expect(sent).toContain(part);
    });

    it("chặn Brief thiếu góc bán hoặc có vai trò lạ", async () => {
      expect(ContentBriefSchema.safeParse({ ...brief, structure: [{ ...brief.structure[0], label: "intro" }] }).success).toBe(false);
      message("end_turn", JSON.stringify({ ...brief, selling_angle: " " }));
      expect(await write()).toMatchObject({ ok: false, message: expect.stringContaining("không đúng mẫu") });
    });
  });
});
