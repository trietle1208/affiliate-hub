import type { ContentType, VideoAnalysis } from "@/lib/schemas";

export type VideoRow = {
  id: string;
  video_url: string;
  creator_name: string | null;
  title: string | null;
  thumbnail_path: string | null;
  category: string | null;
  content_type: ContentType | null;
  notes: string | null;
  created_at: Date;
};

/** Một lần phân tích đã lưu. `hook_saved`: Hook của lần này đã nằm trong thư viện. */
export type SavedAnalysis = {
  id: string;
  transcript: string | null;
  ai_model: string;
  created_at: Date;
  hook_saved: boolean;
  analysis: VideoAnalysis;
};

/** Tên để gọi một video: tiêu đề có thể trống khi TikTok không trả về và người dùng chưa nhập. */
export function videoName(v: Pick<VideoRow, "title" | "creator_name">) {
  return v.title ?? (v.creator_name ? `Video của ${v.creator_name}` : "Video chưa có tiêu đề");
}
