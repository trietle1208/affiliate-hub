"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveProductNotes } from "@/app/products/actions";
import { Button } from "@/components/ui/button";
import { textareaClass } from "./product-form";

export function NotesForm({ id, initial }: { id: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      try {
        const r = await saveProductNotes(id, value);
        if (r.ok) toast.success("Đã lưu ghi chú");
        else toast.error(r.message);
      } catch {
        toast.error("Không lưu được, thử lại sau");
      }
    });

  return (
    <div className="grid max-w-[760px] gap-3">
      <label htmlFor="product-notes" className="sr-only">
        Ghi chú
      </label>
      <textarea
        id="product-notes"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Ghi chú về sản phẩm: ưu/nhược điểm, ý tưởng video, lưu ý khi test…"
        className={`${textareaClass} min-h-48`}
      />
      <div>
        <Button onClick={save} disabled={pending}>
          {pending ? "Đang lưu…" : "Lưu ghi chú"}
        </Button>
      </div>
    </div>
  );
}
