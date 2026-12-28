import { writeBrief } from "@/lib/ai";
import { loadIdeaContext } from "@/lib/idea-context";
import { BriefInput } from "@/lib/schemas";

/** Viết nháp Brief từ chất liệu đã lưu của ý tưởng. Chưa lưu: người dùng xem, sửa rồi mới lưu. */
export async function POST(req: Request) {
  const p = BriefInput.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ message: p.error.issues[0].message }, { status: 400 });
  const idea = await loadIdeaContext(p.data.idea_id);
  if (!idea) return Response.json({ message: "Không tìm thấy ý tưởng" }, { status: 404 });

  // req.signal: bấm Hủy hoặc đóng tab thì dừng luôn lượt gọi Claude
  const r = await writeBrief(idea.context, idea.settings, req.signal);
  return r.ok ? Response.json({ brief: r.data }) : Response.json({ message: r.message }, { status: 502 });
}
