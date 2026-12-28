"use client";

import { useRouter } from "next/navigation";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import type { ActionResult } from "@/app/products/actions";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";

/** Gửi form tới Server Action: lỗi hiện dưới ô nhập, bản ghi mới thì thông báo có nút Mở. */
export function useSaveForm<T extends FieldValues>(
  { handleSubmit, setError }: Pick<UseFormReturn<T>, "handleSubmit" | "setError">,
  {
    action,
    saved,
    path,
  }: {
    action: (values: T) => Promise<ActionResult>;
    saved: string;
    /** Đường dẫn của bản ghi mới, id nối vào cuối. */
    path?: string;
  },
) {
  const router = useRouter();
  return (then: () => void) =>
    handleSubmit(async (values) => {
      let res: ActionResult;
      try {
        res = await action(values);
      } catch {
        toast.error("Không lưu được, thử lại sau");
        return;
      }
      if (!res.ok) {
        for (const [name, message] of Object.entries(res.errors ?? {})) setError(name as Path<T>, { message });
        toast.error(res.message);
        return;
      }
      const { id } = res;
      toast.success(saved, id && path ? { action: { label: "Mở", onClick: () => router.push(path + id) } } : undefined);
      then();
    });
}

export function SaveFormFooter({
  saving,
  submitLabel,
  onClose,
  onSaveMore,
}: {
  saving: boolean;
  submitLabel: string;
  onClose: () => void;
  /** Có thì hiện nút "Lưu và thêm tiếp". */
  onSaveMore?: () => void;
}) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onClose}>
        Hủy
      </Button>
      {onSaveMore && (
        <Button type="button" variant="outline" disabled={saving} onClick={onSaveMore}>
          Lưu và thêm tiếp
        </Button>
      )}
      <Button type="submit" disabled={saving}>
        {saving ? "Đang lưu…" : submitLabel}
      </Button>
    </DialogFooter>
  );
}
