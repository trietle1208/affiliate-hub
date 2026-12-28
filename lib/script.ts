import { SCENE_ROLE_LABELS, SCENE_ROLES, type ContentBrief, type SceneRole, type Script, type ScriptScene } from "./schemas";

// Hàm thuần cho kịch bản, chạy cả ở server và trình duyệt.

export const totalSeconds = (scenes: { seconds: number }[]) => scenes.reduce((sum, s) => sum + s.seconds, 0);

/** Thời lượng mục tiêu: tổng số giây trong cấu trúc của Brief, Brief không chia giây thì theo Cài đặt. */
export const targetSeconds = (brief: ContentBrief | null, fallback: number) =>
  Math.round(totalSeconds(brief?.structure ?? [])) || fallback;

/**
 * Chỉnh số giây để tổng đúng `target`, mỗi cảnh từ 1 đến `max` giây. Model hay cộng lệch vài giây.
 * null khi số cảnh không thể khớp.
 */
export function fitSeconds(seconds: number[], target: number, max: number): number[] | null {
  const n = seconds.length;
  if (target < n || target > n * max) return null;
  const out = seconds.map((s) => Math.min(max, Math.max(1, Math.round(s))));
  let diff = target - out.reduce((a, b) => a + b, 0);
  // Bắt đầu từ cảnh cuối, Hook đổi sau cùng
  for (let i = n - 1; diff !== 0; i = (i + n - 1) % n) {
    const next = out[i] + Math.sign(diff);
    if (next < 1 || next > max) continue;
    diff -= next - out[i];
    out[i] = next;
  }
  return out;
}

/** Vai trò chưa có cảnh nào có lời thoại. Đủ cả 5 mới chốt được. */
export const missingRoles = (scenes: Pick<ScriptScene, "role" | "line">[]): SceneRole[] =>
  SCENE_ROLES.filter((role) => !scenes.some((s) => s.role === role && s.line.trim()));

/** Sửa một cảnh. Prompt viết theo hình ảnh và số giây nên hai thứ đó đổi thì prompt cần viết lại. */
export function editScene(scene: ScriptScene, change: Partial<ScriptScene>): ScriptScene {
  const next = { ...scene, ...change };
  if (change.prompt !== undefined) return { ...next, prompt_stale: false };
  const changed = next.visual !== scene.visual || next.seconds !== scene.seconds;
  return { ...next, prompt_stale: scene.prompt_stale || (changed && !!scene.prompt.trim()) };
}

/** Có hình ảnh để tả mà chưa có prompt, hoặc prompt đã cũ. */
export const needsPrompt = (s: ScriptScene) => !!s.visual.trim() && (s.prompt_stale || !s.prompt.trim());

export function moveScene<T>(scenes: T[], from: number, to: number): T[] {
  const out = [...scenes];
  out.splice(to, 0, ...out.splice(from, 1));
  return out;
}

/** Kịch bản dạng chữ, để gửi sang điện thoại đọc lúc quay. */
export function scriptText(title: string, scenes: ScriptScene[]) {
  const blocks = scenes.map((s, i) =>
    [
      `${i + 1}. ${SCENE_ROLE_LABELS[s.role]} (${s.seconds} giây)`,
      s.line.trim() && `Lời thoại: ${s.line.trim()}`,
      s.visual.trim() && `Hình ảnh: ${s.visual.trim()}`,
      s.on_screen.trim() && `Chữ trên màn hình: ${s.on_screen.trim()}`,
    ]
      .filter(Boolean)
      .join("\n"),
  );
  return [`${title}\n${totalSeconds(scenes)} giây`, ...blocks].join("\n\n");
}

/** Mọi prompt đã có, kèm số cảnh. */
export const promptsText = (scenes: ScriptScene[]) =>
  scenes.flatMap((s, i) => (s.prompt.trim() ? [`Cảnh ${i + 1}: ${s.prompt.trim()}`] : [])).join("\n\n");

/**
 * Ghép cảnh của hai phiên bản để đặt cạnh nhau: theo id, nên đổi thứ tự hay xóa cảnh vẫn khớp.
 * Hai bản AI viết riêng không chung id nào thì ghép theo thứ tự.
 */
export function pairScenes(a: ScriptScene[], b: ScriptScene[]): [ScriptScene | undefined, ScriptScene | undefined][] {
  if (!a.some((x) => b.some((y) => y.id === x.id)))
    return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]);
  return [
    ...b.map((y): [ScriptScene | undefined, ScriptScene] => [a.find((x) => x.id === y.id), y]),
    ...a.filter((x) => !b.some((y) => y.id === x.id)).map((x): [ScriptScene, undefined] => [x, undefined]),
  ];
}

export const openIssues = (script: Script) => script.issues.filter((i) => !i.resolved);
