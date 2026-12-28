import { analyzeVideo, type VideoContext } from "@/lib/ai";
import { sql } from "@/lib/db";
import { AnalyzeInput } from "@/lib/schemas";

/** Phân tích lời thoại và trả kết quả, chưa lưu: người dùng xem, sửa rồi mới lưu. */
export async function POST(req: Request) {
  const p = AnalyzeInput.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ message: p.error.issues[0].message }, { status: 400 });

  const [video] = await sql<VideoContext[]>`
    select title, duration_seconds, views::float8, likes::float8, comments::float8, shares::float8
    from videos left join video_latest_metrics m on m.video_id = videos.id
    where videos.id = ${p.data.video_id}`;
  if (!video) return Response.json({ message: "Không tìm thấy video" }, { status: 404 });

  // req.signal: bấm Hủy hoặc đóng tab thì dừng luôn lượt gọi Claude
  const r = await analyzeVideo(p.data.transcript, video, req.signal);
  return r.ok
    ? Response.json({ analysis: r.data, ai_model: r.model })
    : Response.json({ message: r.message }, { status: 502 });
}
