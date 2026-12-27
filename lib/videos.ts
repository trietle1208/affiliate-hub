import type { ContentType, VideoFormValues } from "@/lib/schemas";

export type VideoRow = {
  id: string;
  video_url: string;
  creator_name: string | null;
  title: string | null;
  thumbnail_path: string | null;
  duration_seconds: number | null;
  category: string | null;
  content_type: ContentType | null;
  notes: string | null;
  created_at: Date;
};

export const videoTitle = (v: Pick<VideoRow, "title">) => v.title ?? "Chưa có tiêu đề";

export function toVideoForm(v: VideoRow): VideoFormValues {
  return {
    title: v.title ?? "",
    creator_name: v.creator_name ?? "",
    category: v.category ?? "",
    content_type: v.content_type ?? "",
    duration_seconds: v.duration_seconds === null ? "" : String(v.duration_seconds),
    notes: v.notes ?? "",
  };
}
