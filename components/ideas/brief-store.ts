import { toast } from "sonner";
import { createAiDrafts } from "@/components/ai-draft";
import type { ContentBrief } from "@/lib/schemas";

/** `brief` là nội dung chưa bấm Lưu Brief. `at` đổi khi nội dung được thay từ ngoài form, để form nạp lại. */
const drafts = createAiDrafts<{ brief?: ContentBrief; at?: number }>((d) => !!d.brief);

export const useBriefDraft = drafts.useDraft;
export const dropBriefDraft = drafts.clear;
export const cancelBrief = drafts.cancel;

export const editBrief = (id: string, brief: ContentBrief) => drafts.patch(id, { brief: structuredClone(brief) });

/** Giữ `at` để form đang mở không nạp lại bằng bản cũ trong lúc trang chưa cập nhật. */
export const finishSavedBrief = (id: string) => drafts.patch(id, { brief: undefined });

/** Claude viết nháp, thay nội dung trong form nhưng chưa lưu. Đang có nội dung thì Hoàn tác được. */
export const writeBrief = (id: string, saved: ContentBrief | null) =>
  drafts.run(id, "/api/brief", { idea_id: id }, ({ brief }: { brief: ContentBrief }) => {
    const before = drafts.get(id)?.brief ?? saved;
    toast.success("Đã viết nháp Brief, chưa lưu", {
      duration: 15_000,
      action: before && {
        label: "Hoàn tác",
        // Ý tưởng có thể đã bị xóa trong lúc thông báo còn hiện
        onClick: () => void (drafts.get(id) && drafts.patch(id, { brief: before, at: Date.now() })),
      },
    });
    return { brief, at: Date.now() };
  });
