import type { HookType } from "@/lib/schemas";

export type HookRow = {
  id: string;
  hook_text: string;
  hook_type: HookType | null;
  category: string | null;
  video_id: string | null;
  context: string | null;
  is_favorite: boolean;
  created_at: Date;
};
