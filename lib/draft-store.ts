export type Draft = { text: string; label: string; status: "dirty" | "saving" | "saved" | "error"; error?: string };

/**
 * Bản nháp tự lưu, nằm ngoài React: đóng bảng hay đổi sang mục khác thì chữ vẫn còn và vẫn lưu tiếp.
 * Mỗi mục (theo id) chỉ có một lượt lưu chạy cùng lúc; gõ thêm trong lúc lưu thì lưu lại bằng chữ mới nhất.
 */
export function createDraftStore({
  save,
  onHiddenError,
  delay = 800,
}: {
  /** Trả về câu lỗi, hoặc null nếu đã lưu. */
  save: (id: string, text: string) => Promise<string | null>;
  /** Lưu lỗi khi không còn ô nhập nào hiện mục đó. */
  onHiddenError: (id: string, draft: Draft) => void;
  delay?: number;
}) {
  const drafts = new Map<string, Draft>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const listeners = new Map<string, Set<() => void>>();

  const set = (id: string, draft: Draft | undefined) => {
    if (draft) drafts.set(id, draft);
    else drafts.delete(id);
    listeners.get(id)?.forEach((notify) => notify());
  };

  async function flush(id: string): Promise<void> {
    clearTimeout(timers.get(id));
    const draft = drafts.get(id);
    if (!draft || draft.status === "saving" || draft.status === "saved") return;
    set(id, { ...draft, status: "saving", error: undefined });

    let error: string | null;
    try {
      error = await save(id, draft.text);
    } catch {
      error = "Không kết nối được với app";
    }

    const now = drafts.get(id);
    if (!now) return; // đã bỏ bản nháp trong lúc lưu (xóa sản phẩm, lưu form đầy đủ)
    if (error !== null) {
      const failed: Draft = { ...now, status: "error", error };
      set(id, failed);
      if (!listeners.get(id)?.size) onHiddenError(id, failed);
    } else if (now.text !== draft.text) {
      set(id, { ...now, status: "dirty" });
      return flush(id);
    } else {
      set(id, { ...now, status: "saved" });
    }
  }

  function subscribe(id: string, notify: () => void) {
    const set = listeners.get(id) ?? new Set();
    listeners.set(id, set.add(notify));
    return () => void set.delete(notify);
  }

  return {
    get: (id: string) => drafts.get(id),
    edit(id: string, text: string, label: string) {
      const saving = drafts.get(id)?.status === "saving";
      set(id, { text, label, status: saving ? "saving" : "dirty" });
      clearTimeout(timers.get(id));
      if (!saving) timers.set(id, setTimeout(() => void flush(id), delay));
    },
    flush,
    discard(id: string) {
      clearTimeout(timers.get(id));
      set(id, undefined);
    },
    hasUnsaved: () => [...drafts.values()].some((d) => d.status !== "saved"),
    /** Lưu ngay và chờ tới khi không còn gì chưa lưu. false là lưu lỗi, chữ vẫn còn trong bản nháp. */
    settle: (id: string) =>
      new Promise<boolean>((resolve) => {
        const check = () => {
          const status = drafts.get(id)?.status;
          if (status === "dirty" || status === "saving") return;
          stop();
          resolve(status !== "error");
        };
        const stop = subscribe(id, check);
        void flush(id);
        check();
      }),
    subscribe,
  };
}
