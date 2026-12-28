import { useCallback, useSyncExternalStore } from "react";
import type { VideoAnalysis } from "@/lib/schemas";

/** Kết quả chưa lưu. `at` phân biệt các lần chạy; `transcript` là lời thoại đã dùng, ô nhập có thể đã sửa tiếp. */
export type PendingAnalysis = { at: number; transcript: string; ai_model: string; analysis: VideoAnalysis };

type Draft = { transcript?: string; run?: AbortController; error?: string; result?: PendingAnalysis };

/** Nằm ngoài React như ghi chú: thu gọn phần, đóng bảng hay đổi video thì lượt chạy và kết quả vẫn còn. */
const drafts = new Map<string, Draft>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function patch(id: string, change: Draft) {
  drafts.set(id, { ...drafts.get(id), ...change });
  notify();
}

export function useAnalysisDraft(id: string): Draft | undefined {
  return useSyncExternalStore(
    useCallback((l) => (listeners.add(l), () => void listeners.delete(l)), []),
    () => drafts.get(id),
    () => undefined,
  );
}

export const editTranscript = (id: string, transcript: string) => patch(id, { transcript });

export function editAnalysis(id: string, analysis: VideoAnalysis) {
  const result = drafts.get(id)?.result;
  if (result) patch(id, { result: { ...result, analysis: structuredClone(analysis) } });
}

/** Đã lưu kết quả: bỏ bản nháp, trừ lời thoại đã sửa tiếp và lượt phân tích lại đang chạy. */
export function finishSaved(id: string) {
  const draft = drafts.get(id);
  if (!draft) return;
  const kept = draft.transcript === draft.result?.transcript ? undefined : draft.transcript;
  patch(id, { result: undefined, transcript: kept });
}

export function clearAnalysis(id: string) {
  drafts.get(id)?.run?.abort();
  drafts.delete(id);
  notify();
}

export const cancelAnalysis = (id: string) => drafts.get(id)?.run?.abort();

export async function runAnalysis(id: string, transcript: string) {
  const run = new AbortController();
  patch(id, { transcript, run, error: undefined });
  // Bản nháp có thể đã bị xóa cùng video trong lúc chờ
  const finish = (change: Draft) => {
    if (drafts.get(id)?.run === run) patch(id, { ...change, run: undefined });
  };
  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ video_id: id, transcript }),
      signal: run.signal,
    });
    const body = await res.json();
    if (!res.ok) return finish({ error: body.message });
    finish({ result: { at: Date.now(), transcript, ai_model: body.ai_model, analysis: body.analysis } });
  } catch {
    finish({ error: run.signal.aborted ? undefined : "App không trả lời được" });
  }
}

// Tải lại hoặc đóng tab khi đang chạy hay còn kết quả chưa lưu thì trình duyệt hỏi lại.
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (e) => {
    if ([...drafts.values()].some((d) => d.run || d.result)) e.preventDefault();
  });
}
