import { createAiDrafts } from "@/components/ai-draft";
import type { VideoAnalysis } from "@/lib/schemas";

/** Kết quả chưa lưu. `at` phân biệt các lần chạy; `transcript` là lời thoại đã dùng, ô nhập có thể đã sửa tiếp. */
export type PendingAnalysis = { at: number; transcript: string; ai_model: string; analysis: VideoAnalysis };

const drafts = createAiDrafts<{ transcript?: string; result?: PendingAnalysis }>((d) => !!d.result);

export const useAnalysisDraft = drafts.useDraft;
export const clearAnalysis = drafts.clear;
export const cancelAnalysis = drafts.cancel;

export const editTranscript = (id: string, transcript: string) => drafts.patch(id, { transcript });

export function editAnalysis(id: string, analysis: VideoAnalysis) {
  const result = drafts.get(id)?.result;
  if (result) drafts.patch(id, { result: { ...result, analysis: structuredClone(analysis) } });
}

/** Đã lưu kết quả: bỏ bản nháp, trừ lời thoại đã sửa tiếp và lượt phân tích lại đang chạy. */
export function finishSaved(id: string) {
  const draft = drafts.get(id);
  if (!draft) return;
  const kept = draft.transcript === draft.result?.transcript ? undefined : draft.transcript;
  drafts.patch(id, { result: undefined, transcript: kept });
}

export function runAnalysis(id: string, transcript: string) {
  editTranscript(id, transcript);
  return drafts.run(
    id,
    "/api/analyze",
    { video_id: id, transcript },
    ({ ai_model, analysis }: Pick<PendingAnalysis, "ai_model" | "analysis">) => ({
      result: { at: Date.now(), transcript, ai_model, analysis },
    }),
  );
}
