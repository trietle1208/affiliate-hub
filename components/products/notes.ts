import { toast } from "sonner";
import { saveProductNotes } from "@/app/products/actions";
import { createDraftStore } from "@/lib/draft-store";

/** Bản nháp ghi chú của mọi sản phẩm trong phiên này. */
export const productNotes = createDraftStore({
  save: async (id, text) => {
    const r = await saveProductNotes(id, text);
    return r.ok ? null : r.message;
  },
  onHiddenError: (id, draft) =>
    toast.error(`Chưa lưu được ghi chú của “${draft.label}”`, {
      id: `notes-${id}`,
      description: `${draft.error}. Chữ đã gõ vẫn được giữ.`,
      duration: Infinity,
      action: { label: "Thử lại", onClick: () => void productNotes.flush(id) },
    }),
});

// Tải lại hoặc đóng tab khi chưa lưu xong thì trình duyệt hỏi lại.
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (e) => {
    if (productNotes.hasUnsaved()) e.preventDefault();
  });
}
