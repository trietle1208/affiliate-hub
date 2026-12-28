"use client";

import { useCallback, useId, useSyncExternalStore } from "react";
import { SaveStatus } from "@/components/save-status";
import { ideaNotes, productNotes, videoNotes } from "./notes";
import { textareaClass } from "./product-form";

const KINDS = {
  product: { notes: productNotes, placeholder: "Ưu nhược điểm, ý tưởng video, lưu ý khi thử…" },
  video: { notes: videoNotes, placeholder: "Điểm hay, cách quay, điều muốn làm theo…" },
  idea: { notes: ideaNotes, placeholder: "Câu thoại hay, đạo cụ cần chuẩn bị, chỗ quay…" },
};

/** Ghi chú tự lưu: ngừng gõ một lúc hoặc rời ô nhập là lưu. */
export function NotesForm({
  kind,
  id,
  name,
  initial,
}: {
  kind: keyof typeof KINDS;
  id: string;
  name: string;
  initial: string;
}) {
  const { notes, placeholder } = KINDS[kind];
  const uid = useId();
  const draft = useSyncExternalStore(
    useCallback((notify) => notes.subscribe(id, notify), [notes, id]),
    () => notes.get(id),
    () => undefined,
  );
  const failed = draft?.status === "error";

  return (
    <div className="grid gap-1 px-6 pb-4">
      <label htmlFor={uid} className="sr-only">
        Ghi chú
      </label>
      <textarea
        id={uid}
        value={draft?.text ?? initial}
        onChange={(e) => notes.edit(id, e.target.value, name)}
        onBlur={() => void notes.flush(id)}
        placeholder={placeholder}
        aria-invalid={failed}
        aria-describedby={`${uid}-status`}
        className={`${textareaClass} min-h-32`}
      />
      <SaveStatus id={`${uid}-status`} draft={draft} onRetry={() => void notes.flush(id)} />
    </div>
  );
}
