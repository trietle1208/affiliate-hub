import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDraftStore } from "./draft-store";

/** `save` giả: mỗi lần gọi trả về một promise tự điều khiển bằng `finish`. */
function setup() {
  const calls: { id: string; text: string; finish: (error: string | null) => Promise<void> }[] = [];
  const onHiddenError = vi.fn();
  const store = createDraftStore({
    save: (id, text) =>
      new Promise((resolve) => {
        calls.push({ id, text, finish: async (e) => (resolve(e), void (await vi.advanceTimersByTimeAsync(0))) });
      }),
    onHiddenError,
    delay: 800,
  });
  return { store, calls, onHiddenError };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("createDraftStore", () => {
  it("chờ ngừng gõ rồi mới lưu, chỉ lưu chữ cuối", async () => {
    const { store, calls } = setup();
    store.edit("a", "x", "A");
    vi.advanceTimersByTime(500);
    store.edit("a", "xy", "A");
    vi.advanceTimersByTime(799);
    expect(calls).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(calls.map((c) => c.text)).toEqual(["xy"]);
    await calls[0].finish(null);
    expect(store.get("a")?.status).toBe("saved");
    expect(store.hasUnsaved()).toBe(false);
  });

  it("gõ thêm trong lúc đang lưu thì lưu tiếp bằng chữ mới nhất", async () => {
    const { store, calls } = setup();
    store.edit("a", "1", "A");
    void store.flush("a");
    store.edit("a", "12", "A");
    vi.advanceTimersByTime(5000);
    expect(calls).toHaveLength(1);
    await calls[0].finish(null);
    expect(calls.map((c) => c.text)).toEqual(["1", "12"]);
    expect(store.hasUnsaved()).toBe(true);
    await calls[1].finish(null);
    expect(store.get("a")).toMatchObject({ text: "12", status: "saved" });
  });

  it("lưu lỗi thì giữ chữ và thử lại được; chỉ báo ngoài khi ô nhập đã đóng", async () => {
    const { store, calls, onHiddenError } = setup();
    const close = store.subscribe("a", () => {});
    store.edit("a", "x", "A");
    void store.flush("a");
    await calls[0].finish("hỏng");
    expect(store.get("a")).toMatchObject({ text: "x", status: "error", error: "hỏng" });
    expect(onHiddenError).not.toHaveBeenCalled();

    void store.flush("a");
    close();
    await calls[1].finish("hỏng");
    expect(onHiddenError).toHaveBeenCalledOnce();

    void store.flush("a");
    await calls[2].finish(null);
    expect(store.get("a")?.status).toBe("saved");
  });

  it("settle chờ cả phần gõ thêm trong lúc lưu, và báo khi lưu lỗi", async () => {
    const { store, calls } = setup();
    const done = vi.fn();
    expect(await store.settle("a")).toBe(true); // chưa có gì để lưu

    store.edit("a", "1", "A");
    void store.settle("a").then(done);
    store.edit("a", "12", "A");
    await calls[0].finish(null);
    expect(done).not.toHaveBeenCalled();
    await calls[1].finish(null);
    expect(done).toHaveBeenCalledWith(true);

    store.edit("a", "123", "A");
    void store.settle("a").then(done);
    await calls[2].finish("hỏng");
    expect(done).toHaveBeenLastCalledWith(false);
    expect(store.get("a")?.text).toBe("123");
  });

  it("đổi sang mục khác không làm mất bản nháp của mục trước", async () => {
    const { store, calls } = setup();
    store.edit("a", "của A", "A");
    store.edit("b", "của B", "B");
    vi.advanceTimersByTime(800);
    expect(calls.map((c) => [c.id, c.text])).toEqual([["a", "của A"], ["b", "của B"]]);
  });

  it("bỏ bản nháp thì hủy lượt lưu đang chờ và không hiện lại khi lượt đang chạy xong", async () => {
    const { store, calls } = setup();
    store.edit("a", "x", "A");
    store.discard("a");
    vi.advanceTimersByTime(800);
    expect(calls).toHaveLength(0);

    store.edit("a", "y", "A");
    void store.flush("a");
    store.discard("a");
    await calls[0].finish("hỏng");
    expect(store.get("a")).toBeUndefined();
  });
});
