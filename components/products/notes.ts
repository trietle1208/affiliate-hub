import { toast } from "sonner";
import { saveProductNotes, type ActionResult } from "@/app/products/actions";
import { saveVideoNotes } from "@/app/videos/actions";
import { createDraftStore } from "@/lib/draft-store";

function createNotes(action: (id: string, text: string) => Promise<ActionResult>) {
  const store = createDraftStore({
    save: async (id, text) => {
      const r = await action(id, text);
      return r.ok ? null : r.message;
    },
    onHiddenError: (id, draft) =>
      toast.error(`Chưa lưu được ghi chú của “${draft.label}”`, {
        id: `notes-${id}`,
        description: `${draft.error}. Chữ đã gõ vẫn được giữ.`,
        duration: Infinity,
        action: { label: "Thử lại", onClick: () => void store.flush(id) },
      }),
  });
  return store;
}

/** Bản nháp ghi chú của mọi sản phẩm, mọi video trong phiên này. */
export const productNotes = createNotes(saveProductNotes);
export const videoNotes = createNotes(saveVideoNotes);

// Tải lại hoặc đóng tab khi chưa lưu xong thì trình duyệt hỏi lại.
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (e) => {
    if (productNotes.hasUnsaved() || videoNotes.hasUnsaved()) e.preventDefault();
  });
}
