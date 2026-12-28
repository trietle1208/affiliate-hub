"use client";

import { useCallback, useSyncExternalStore } from "react";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";

type Run = { run?: AbortController; error?: string };

/**
 * Bản nháp có AI viết, theo id của mục đang mở. Nằm ngoài React như ghi chú: rời trang hay đóng bảng
 * thì lượt chạy và nội dung chưa lưu vẫn còn. Mọi trường của `T` phải là tùy chọn.
 */
export function createAiDrafts<T extends object>(hasUnsaved: (draft: T) => boolean) {
  const drafts = new Map<string, T & Run>();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());
  const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

  const patch = (id: string, change: Partial<T & Run>) => {
    drafts.set(id, { ...drafts.get(id), ...change } as T & Run);
    notify();
  };

  // Tải lại hoặc đóng tab khi đang chạy hay còn nội dung chưa lưu thì trình duyệt hỏi lại.
  if (typeof window !== "undefined") {
    window.addEventListener("beforeunload", (e) => {
      if ([...drafts.values()].some((d) => d.run || hasUnsaved(d))) e.preventDefault();
    });
  }

  return {
    patch,
    get: (id: string) => drafts.get(id),
    useDraft: (id: string) =>
      useSyncExternalStore(
        subscribe,
        useCallback(() => drafts.get(id), [id]),
        () => undefined,
      ),
    clear(id: string) {
      drafts.get(id)?.run?.abort();
      drafts.delete(id);
      notify();
    },
    cancel: (id: string) => drafts.get(id)?.run?.abort(),
    /** Hủy hoặc lỗi thì chỉ đổi `run` và `error`, nội dung đang có giữ nguyên. */
    async run<Body>(id: string, url: string, input: object, onResult: (body: Body) => T) {
      const run = new AbortController();
      patch(id, { run, error: undefined } as Partial<T & Run>);
      // Bản nháp có thể đã bị xóa cùng mục đó trong lúc chờ
      const finish = (change: () => Partial<T & Run>) => {
        if (drafts.get(id)?.run === run) patch(id, { ...change(), run: undefined });
      };
      const fail = (error?: string) => finish(() => ({ error }) as Partial<T & Run>);
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
          signal: run.signal,
        });
        const body = await res.json();
        if (!res.ok) return fail(body.message);
        finish(() => onResult(body));
      } catch {
        fail(run.signal.aborted ? undefined : "App không trả lời được");
      }
    },
  };
}

/** AI lỗi: lý do, điều được giữ lại và nút Thử lại. Không hiện gì khi không lỗi hoặc đang chạy. */
export function AiRunError({ draft, kept, onRetry }: { draft: Run | undefined; kept: string; onRetry: () => void }) {
  if (!draft?.error || draft.run) return null;
  return (
    <div role="alert" className="flex items-center gap-2 rounded-md bg-tone-danger-bg px-3 py-2 text-tone-danger-fg">
      <p className="min-w-0 flex-1 break-words">
        {draft.error}. {kept}
      </p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Thử lại
      </Button>
    </div>
  );
}

/** Nút gọi AI, kèm Hủy khi đang chạy và Thử lại khi lỗi. */
export function AiRunControls({
  draft,
  label,
  runningLabel,
  status,
  kept,
  primary,
  disabled,
  onRun,
  onCancel,
}: {
  draft: Run | undefined;
  label: string;
  runningLabel: string;
  /** Việc Claude đang làm. */
  status: string;
  /** Câu nói điều được giữ lại khi lỗi. */
  kept: string;
  primary: boolean;
  disabled?: boolean;
  onRun: () => void;
  onCancel: () => void;
}) {
  const running = !!draft?.run;
  return (
    <>
      <div className="flex items-center gap-2">
        <Button variant={primary ? "default" : "outline"} disabled={running || disabled} onClick={onRun}>
          {running && <Loader2Icon className="animate-spin" aria-hidden />}
          {running ? runningLabel : label}
        </Button>
        {running && (
          <Button variant="ghost" onClick={onCancel}>
            Hủy
          </Button>
        )}
        <p role="status" className="min-w-0 text-xs text-muted-foreground">
          {running && `${status}, có thể mất khoảng một phút.`}
        </p>
      </div>
      <AiRunError draft={draft} kept={kept} onRetry={onRun} />
    </>
  );
}
