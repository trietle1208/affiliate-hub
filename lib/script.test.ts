import { describe, expect, it } from "vitest";
import { ScriptInput, type ScriptScene } from "./schemas";
import { editScene, fitSeconds, missingRoles, moveScene, needsPrompt, pairScenes, promptsText, scriptText, targetSeconds } from "./script";

const scene = (over: Partial<ScriptScene> = {}): ScriptScene => ({
  id: "a",
  role: "hook",
  seconds: 4,
  line: "Nhỏ hơn cả chai nước",
  visual: "Máy xay cạnh chai nước",
  on_screen: "",
  prompt: "Close-up of a blender",
  prompt_stale: false,
  ...over,
});
const sum = (a: number[] | null) => a?.reduce((x, y) => x + y, 0);

describe("fitSeconds", () => {
  it("khớp đúng mục tiêu, không cảnh nào quá giới hạn", () => {
    expect(fitSeconds([4, 6, 8, 7, 5], 30, 8)).toEqual([4, 6, 8, 7, 5]);
    for (const [seconds, target, max] of [
      [[4, 6, 12, 7, 5], 30, 8],
      [[3, 5, 8, 7, 5], 30, 8],
      [[1.4, 2.6, 0, 20, 5], 40, 8],
      [[9, 9, 9, 9, 9], 5, 8],
    ] as const) {
      const out = fitSeconds([...seconds], target, max);
      expect(sum(out)).toBe(target);
      expect(out!.every((s) => Number.isInteger(s) && s >= 1 && s <= max)).toBe(true);
    }
  });

  it("số cảnh không thể khớp thì trả null", () => {
    expect(fitSeconds([8, 8, 8, 8, 8], 60, 8)).toBeNull();
    expect(fitSeconds([1, 1, 1, 1, 1], 4, 8)).toBeNull();
  });
});

it("thời lượng mục tiêu theo Brief, Brief không chia giây thì theo Cài đặt", () => {
  const brief = { target_audience: "", selling_angle: "x", hook_direction: "", cta: "", structure: [] };
  const part = { label: "hook" as const, seconds: 22.5, content: "" };
  expect(targetSeconds({ ...brief, structure: [part, part] }, 30)).toBe(45);
  expect(targetSeconds(brief, 30)).toBe(30);
  expect(targetSeconds(null, 30)).toBe(30);
});

describe("prompt cần viết lại", () => {
  it("đổi hình ảnh hoặc số giây thì cũ, đổi lời thoại thì không", () => {
    expect(editScene(scene(), { visual: "Khác" }).prompt_stale).toBe(true);
    expect(editScene(scene(), { seconds: 5 }).prompt_stale).toBe(true);
    expect(editScene(scene(), { line: "Khác" }).prompt_stale).toBe(false);
    expect(editScene(scene({ prompt: "" }), { visual: "Khác" }).prompt_stale).toBe(false);
  });

  it("đã cũ thì giữ đến khi sửa prompt", () => {
    const stale = scene({ prompt_stale: true });
    expect(editScene(stale, { line: "Khác" }).prompt_stale).toBe(true);
    expect(editScene(stale, { prompt: "New" }).prompt_stale).toBe(false);
  });

  it("chỉ viết cho cảnh có hình ảnh mà thiếu prompt hoặc prompt cũ", () => {
    expect(needsPrompt(scene())).toBe(false);
    expect(needsPrompt(scene({ prompt_stale: true }))).toBe(true);
    expect(needsPrompt(scene({ prompt: " " }))).toBe(true);
    expect(needsPrompt(scene({ prompt: "", visual: "" }))).toBe(false);
  });
});

it("đủ cảnh là mỗi vai trò có ít nhất một cảnh có lời thoại", () => {
  const all = (["hook", "problem", "solution", "proof", "cta"] as const).map((role) => scene({ role }));
  expect(missingRoles(all)).toEqual([]);
  expect(missingRoles([...all.slice(0, 4), scene({ role: "cta", line: " " })])).toEqual(["cta"]);
});

it("đổi thứ tự không làm thay đổi danh sách gốc", () => {
  const list = ["a", "b", "c"];
  expect(moveScene(list, 2, 0)).toEqual(["c", "a", "b"]);
  expect(list).toEqual(["a", "b", "c"]);
});

it("ghép phiên bản theo id, không chung id thì theo thứ tự", () => {
  const [a, b, c] = ["a", "b", "c"].map((id) => scene({ id }));
  expect(pairScenes([a, b], [c, a])).toEqual([[undefined, c], [a, a], [b, undefined]]);
  expect(pairScenes([a, b], [c])).toEqual([[a, c], [b, undefined]]);
});

it("copy dạng chữ bỏ phần trống, prompt giữ đúng số cảnh", () => {
  const scenes = [scene({ prompt: "" }), scene({ role: "cta", seconds: 5, line: "Xem giỏ hàng", visual: "" })];
  expect(scriptText("Xay sinh tố", scenes)).toBe(
    "Xay sinh tố\n9 giây\n\n1. Hook (4 giây)\nLời thoại: Nhỏ hơn cả chai nước\nHình ảnh: Máy xay cạnh chai nước\n\n2. CTA (5 giây)\nLời thoại: Xem giỏ hàng",
  );
  expect(promptsText(scenes)).toBe("Cảnh 2: Close-up of a blender");
});

it("lưu kịch bản: Hook tự viết không cần loại, chặn vai trò lạ và số giây lẻ", () => {
  const input = {
    hook: { type: null, text: "Nhỏ hơn chai nước", reason: "" },
    scenes: [scene()],
    issues: [],
    origin: "manual",
    origin_scene: null,
  };
  const ok = (over: object) => ScriptInput.safeParse({ ...input, ...over }).success;
  expect(ok({})).toBe(true);
  expect(ok({ hook: { ...input.hook, text: " " } })).toBe(false);
  expect(ok({ scenes: [{ ...scene(), role: "other" }] })).toBe(false);
  expect(ok({ scenes: [scene({ seconds: 2.5 })] })).toBe(false);
});
