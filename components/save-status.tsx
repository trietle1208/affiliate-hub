import { CheckIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Draft } from "@/lib/draft-store";

/** Trạng thái của một bản nháp tự lưu: Đang lưu, Đã lưu, hoặc lỗi kèm Thử lại. */
export function SaveStatus({ id, draft, onRetry }: { id?: string; draft: Draft | undefined; onRetry: () => void }) {
  return (
    <div id={id} role="status" className="flex min-h-7 items-center gap-1 text-xs font-medium text-muted-foreground">
      {(draft?.status === "dirty" || draft?.status === "saving") && (
        <>
          <Loader2Icon className="size-3 animate-spin" aria-hidden /> Đang lưu
        </>
      )}
      {draft?.status === "saved" && (
        <>
          <CheckIcon className="size-3" aria-hidden /> Đã lưu
        </>
      )}
      {draft?.status === "error" && (
        <>
          <span className="flex-1 text-tone-danger-fg">Chưa lưu được: {draft.error}. Chữ đã gõ vẫn được giữ.</span>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Thử lại
          </Button>
        </>
      )}
    </div>
  );
}
