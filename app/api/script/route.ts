import type { AiResult } from "@/lib/ai";
import { reviewScript, rewriteScene, suggestHooks, writePrompts, writeScript, type ScriptContext } from "@/lib/ai-script";
import { loadIdeaContext } from "@/lib/idea-context";
import { ContentBriefSchema, ScriptTask } from "@/lib/schemas";

function run(task: ScriptTask, ctx: ScriptContext, signal: AbortSignal): Promise<AiResult<object>> {
  switch (task.task) {
    case "hooks":
      return suggestHooks(ctx, signal);
    case "write":
      return writeScript(ctx, task.hook, signal);
    case "rewrite":
      return rewriteScene(ctx, { ...task, scene: task.scenes.findIndex((s) => s.id === task.scene) }, signal);
    case "prompts":
      return writePrompts(ctx, task, signal);
    case "review":
      return reviewScript(ctx, task, signal);
  }
}

/** Mọi việc AI ở tab Kịch bản. Trả kết quả chưa lưu, trình duyệt ghép vào kịch bản đang mở rồi lưu thành phiên bản. */
export async function POST(req: Request) {
  const p = ScriptTask.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ message: p.error.issues[0].message }, { status: 400 });
  const task = p.data;
  if (task.task === "rewrite" && !task.scenes.some((s) => s.id === task.scene))
    return Response.json({ message: "Cảnh này không còn trong kịch bản" }, { status: 400 });

  const idea = await loadIdeaContext(task.idea_id);
  if (!idea) return Response.json({ message: "Không tìm thấy ý tưởng" }, { status: 404 });
  const brief = ContentBriefSchema.safeParse(idea.brief);
  if (!brief.success) return Response.json({ message: "Ý tưởng này chưa có Brief" }, { status: 400 });

  const r = await run(task, { idea: idea.context, brief: brief.data, settings: idea.settings }, req.signal);
  return r.ok ? Response.json(r.data) : Response.json({ message: r.message }, { status: 502 });
}
