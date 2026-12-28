import { useCallback, useMemo, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { lockScript, saveScript } from "@/app/ideas/actions";
import { createAiDrafts } from "@/components/ai-draft";
import { createDraftStore } from "@/lib/draft-store";
import type { Script, ScriptHook, ScriptInput, ScriptScene } from "@/lib/schemas";
import { needsPrompt } from "@/lib/script";

/** Ý tưởng đang mở. `saved` là phiên bản mới nhất lúc trang tải. */
export type ScriptOwner = { id: string; title: string; saved: Script | null };

/** Kịch bản đang sửa, tự lưu. Chữ trong bản nháp là JSON của ScriptInput. */
const scripts = createDraftStore({
  save: async (id, text) => {
    const r = await saveScript(id, JSON.parse(text));
    return r.ok ? null : r.message;
  },
  onHiddenError: (id, draft) =>
    toast.error(`Chưa lưu được kịch bản của “${draft.label}”`, {
      id: `script-${id}`,
      description: `${draft.error}. Chữ đã gõ vẫn được giữ.`,
      duration: Infinity,
      action: { label: "Thử lại", onClick: () => void scripts.flush(id) },
    }),
});

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (e) => {
    if (scripts.hasUnsaved()) e.preventDefault();
  });
}

/** Lượt gọi Claude và bước chọn Hook. `hook` là câu đang chọn, chưa dùng để viết kịch bản. */
type AiState = {
  hooks?: ScriptHook[];
  hook?: ScriptHook;
  /** Đang mở lại bước chọn Hook khi đã có kịch bản. */
  picking?: boolean;
  /** Việc của lượt chạy gần nhất. `scene` là id cảnh đang được viết lại. */
  task?: { status: string; scene?: string; retry: () => void };
};
const ai = createAiDrafts<AiState>((d) => !!d.hook);

export const useScriptAi = ai.useDraft;
export const patchScriptAi = (id: string, change: Pick<AiState, "hook" | "picking">) => ai.patch(id, change);
export const cancelScriptAi = ai.cancel;
export const flushScript = scripts.flush;

export function dropScriptDraft(id: string) {
  scripts.discard(id);
  ai.clear(id);
}

const read = (text: string): Script => JSON.parse(text);
const current = ({ id, saved }: ScriptOwner) => {
  const draft = scripts.get(id);
  return draft ? read(draft.text) : saved;
};

export function useScript({ id, saved }: ScriptOwner) {
  const draft = useSyncExternalStore(
    useCallback((notify) => scripts.subscribe(id, notify), [id]),
    () => scripts.get(id),
    () => undefined,
  );
  const text = draft?.text;
  return { draft, script: useMemo(() => (text === undefined ? saved : read(text)), [text, saved]) };
}

function put({ id, title }: ScriptOwner, { hook, scenes, issues }: Script, origin: ScriptInput["origin"], scene: number | null) {
  const input: ScriptInput = { hook, scenes, issues, origin, origin_scene: scene };
  scripts.edit(id, JSON.stringify(input), title);
}

/** Người dùng sửa: tự lưu sau khi ngừng gõ. */
export function editScript(owner: ScriptOwner, change: (now: Script) => Script) {
  const now = current(owner);
  if (now) put(owner, change(now), "manual", null);
}

/** Thêm một phiên bản. Lưu phần sửa tay còn chờ trước, để phiên bản cũ có đủ nội dung. */
async function commit(
  owner: ScriptOwner,
  origin: ScriptInput["origin"],
  change: (now: Script | null) => Script | null,
  scene: number | null = null,
) {
  await scripts.settle(owner.id);
  const next = change(current(owner));
  if (!next) return false;
  put(owner, next, origin, scene);
  return scripts.settle(owner.id);
}

/** `then` nhận kết quả của Claude và ghép vào kịch bản đang mở; trả về phần đổi ở bước chọn Hook nếu có. */
function run<Body>(
  owner: ScriptOwner,
  input: object,
  task: NonNullable<AiState["task"]>,
  then: (body: Body) => AiState | void,
) {
  ai.patch(owner.id, { task });
  void ai.run(owner.id, "/api/script", { idea_id: owner.id, ...input }, (body: Body) => then(body) ?? {});
}

export const suggestHooks = (owner: ScriptOwner) =>
  run(
    owner,
    { task: "hooks" },
    { status: "Claude đang tìm 3 Hook", retry: () => suggestHooks(owner) },
    ({ hooks }: { hooks: ScriptHook[] }) => ({ hooks }),
  );

export const writeScript = (owner: ScriptOwner, hook: ScriptHook) =>
  run(
    owner,
    { task: "write", hook },
    { status: "Claude đang viết kịch bản", retry: () => writeScript(owner, hook) },
    ({ scenes }: { scenes: ScriptScene[] }) => {
      void commit(owner, "ai_write", () => ({ hook, scenes, issues: [] })).then((ok) => ok && toast.success("Đã viết kịch bản"));
      return { hook: undefined, picking: false };
    },
  );

/** Tự viết: bắt đầu bằng các cảnh trống. */
export function startBlankScript(owner: ScriptOwner, hook: ScriptHook, scenes: ScriptScene[]) {
  ai.patch(owner.id, { hook: undefined, picking: false });
  void commit(owner, "manual", () => ({ hook, scenes, issues: [] }));
}

export function rewriteScene(owner: ScriptOwner, scene: string, request: string) {
  const now = current(owner);
  if (!now) return;
  const at = now.scenes.findIndex((s) => s.id === scene) + 1;
  run(
    owner,
    { task: "rewrite", hook: now.hook, scenes: now.scenes, scene, request },
    { status: `Claude đang viết lại cảnh ${at}: “${request}”`, scene, retry: () => rewriteScene(owner, scene, request) },
    (text: Pick<ScriptScene, "line" | "visual" | "on_screen" | "prompt">) =>
      void commit(
        owner,
        "ai_rewrite",
        (s) => s && { ...s, scenes: s.scenes.map((x) => (x.id === scene ? { ...x, ...text, prompt_stale: false } : x)) },
        at,
      ).then((ok) => ok && toast.success(`Đã viết lại cảnh ${at}, bản trước vẫn còn trong Phiên bản`)),
  );
}

export function writePrompts(owner: ScriptOwner) {
  const now = current(owner);
  if (!now) return;
  const sent = now.scenes;
  run(
    owner,
    { task: "prompts", hook: now.hook, scenes: sent },
    { status: `Claude đang viết prompt cho ${sent.filter(needsPrompt).length} cảnh`, retry: () => writePrompts(owner) },
    ({ prompts }: { prompts: { scene: number; prompt: string }[] }) => {
      const apply = (scene: ScriptScene): ScriptScene => {
        const at = sent.findIndex((s) => s.id === scene.id);
        const before = sent[at];
        const prompt = prompts.find((p) => p.scene === at + 1)?.prompt;
        // Bỏ qua cảnh không cần viết, và cảnh người dùng đã tự viết prompt trong lúc chờ
        if (!before || !prompt || !needsPrompt(before) || scene.prompt !== before.prompt) return scene;
        return { ...scene, prompt, prompt_stale: scene.visual !== before.visual || scene.seconds !== before.seconds };
      };
      void commit(owner, "ai_prompt", (s) => s && { ...s, scenes: s.scenes.map(apply) }).then(
        (ok) => ok && toast.success("Đã viết prompt"),
      );
    },
  );
}

export function reviewScript(owner: ScriptOwner) {
  const now = current(owner);
  if (!now) return;
  run(
    owner,
    { task: "review", hook: now.hook, scenes: now.scenes },
    { status: "Claude đang soát kịch bản", retry: () => reviewScript(owner) },
    ({ issues }: { issues: { scene: number; message: string; suggestion: string }[] }) => {
      const found = issues.flatMap(({ scene, ...issue }) => {
        const target = now.scenes[scene - 1];
        return target ? [{ ...issue, scene: target.id, resolved: false }] : [];
      });
      editScript(owner, (s) => ({ ...s, issues: found }));
      void scripts.flush(owner.id);
      toast.success(found.length > 0 ? `Có ${found.length} chỗ nên sửa` : "Không thấy chỗ nào cần sửa");
    },
  );
}

/** Khôi phục là thêm phiên bản mới giống bản cũ. Bản hiện tại chưa lưu được thì không khôi phục. */
export async function restoreScript(owner: ScriptOwner, version: Script) {
  if (!(await scripts.settle(owner.id)))
    return void toast.error("Bản hiện tại chưa lưu được nên chưa khôi phục, thử lại sau");
  if (await commit(owner, "restore", () => version))
    toast.success("Đã khôi phục, bản trước đó vẫn còn trong Phiên bản");
}

export async function lockCurrentScript(owner: ScriptOwner) {
  if (!(await scripts.settle(owner.id))) return void toast.error("Kịch bản chưa lưu được nên chưa chốt, thử lại sau");
  try {
    const r = await lockScript(owner.id);
    if (r.ok) toast.success("Đã chốt kịch bản");
    else toast.error(r.message);
  } catch {
    toast.error("Không chốt được, thử lại sau");
  }
}
