import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reviewScript, suggestHooks, writePrompts, writeScript, type ScriptContext } from "./ai-script";
import { AiSettings, SCENE_ROLES, type ScriptHook, type ScriptScene } from "./schemas";

const ctx: ScriptContext = {
  idea: { title: "Xay sinh tố tại bàn", notes: null, product: { name: "Máy xay mini" }, reference_videos: [] },
  brief: { target_audience: "", selling_angle: "Nhỏ gọn", hook_direction: "", structure: [], cta: "" },
  settings: AiSettings.parse({ avoid_words: "rẻ nhất" }),
};
const hook: ScriptHook = { type: "curiosity", text: "Nhỏ hơn cả chai nước", reason: "" };
const text = { line: "Lời", visual: "Hình", on_screen: "", prompt: "A blender, 6 seconds" };
const scenes = SCENE_ROLES.map((role) => ({ ...text, role, seconds: 6 }));
const saved: ScriptScene[] = scenes.map((s, i) => ({ ...s, id: `s${i}`, prompt_stale: i === 1 }));

const fetchMock = vi.fn<typeof fetch>();
const answer = (body: object) =>
  fetchMock.mockResolvedValue(
    Response.json({
      type: "message",
      model: "claude-test",
      stop_reason: "end_turn",
      content: [{ type: "text", text: JSON.stringify(body) }],
      usage: { input_tokens: 1, output_tokens: 1 },
    }),
  );
const sent = () => JSON.parse(String(fetchMock.mock.calls[0][1]?.body)).messages[0].content as string;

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

describe("suggestHooks", () => {
  const three = (["curiosity", "problem", "demonstration"] as const).map((type) => ({ type, text: "x", reason: "y" }));

  it("nhận đúng 3 Hook khác loại", async () => {
    answer({ hooks: three });
    expect(await suggestHooks(ctx)).toMatchObject({ ok: true, data: { hooks: three } });
  });

  it("trùng loại hoặc thiếu thì báo lỗi", async () => {
    answer({ hooks: [three[0], three[1], three[0]] });
    expect(await suggestHooks(ctx)).toMatchObject({ ok: false });
    answer({ hooks: three.slice(0, 2) });
    expect(await suggestHooks(ctx)).toMatchObject({ ok: false });
  });
});

describe("writeScript", () => {
  it("chỉnh giây cho khớp mục tiêu và đánh dấu prompt của cảnh bị chỉnh", async () => {
    answer({ scenes: scenes.map((s, i) => (i === 2 ? { ...s, seconds: 12 } : s)) });
    const r = await writeScript(ctx, hook);
    if (!r.ok) throw new Error(r.message);
    const out = r.data.scenes;
    expect(out.reduce((a, s) => a + s.seconds, 0)).toBe(30);
    expect(Math.max(...out.map((s) => s.seconds))).toBeLessThanOrEqual(8);
    expect(out.map((s) => s.prompt_stale)).toEqual(out.map((s, i) => s.seconds !== (i === 2 ? 12 : 6)));
    expect(new Set(out.map((s) => s.id)).size).toBe(5);
    for (const part of ["Nhỏ hơn cả chai nước", "Máy xay mini", "rẻ nhất", "tổng đúng 30 giây", "tối đa 8 giây"]) expect(sent()).toContain(part);
  });

  it("thiếu vai trò, hoặc quá ít cảnh so với thời lượng thì báo lý do", async () => {
    answer({ scenes: scenes.slice(0, 4) });
    expect(await writeScript(ctx, hook)).toMatchObject({ ok: false, message: expect.stringContaining("CTA") });
    answer({ scenes });
    const long = { ...ctx, settings: { ...ctx.settings, duration_seconds: 60 } };
    expect(await writeScript(long, hook)).toMatchObject({ ok: false, message: expect.stringContaining("60 giây") });
    expect(sent()).toContain("ít nhất 5 cảnh");
  });
});

it("writePrompts chỉ hỏi cảnh cần viết và không gửi prompt cũ", async () => {
  answer({ prompts: [{ scene: 2, prompt: "New" }] });
  expect(await writePrompts(ctx, { scenes: saved })).toMatchObject({ ok: true });
  expect(sent()).toContain("Viết prompt cho các cảnh 2,");
  expect(sent().match(/A blender/g)).toHaveLength(4);
});

it("reviewScript nhận danh sách rỗng khi không có gì cần sửa", async () => {
  answer({ issues: [] });
  expect(await reviewScript(ctx, { hook, scenes: saved })).toMatchObject({ ok: true, data: { issues: [] } });
});
