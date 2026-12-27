"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/app/products/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Hỏi lại trước khi xóa. `noun` là thứ bị xóa ("sản phẩm"), `loses` là những gì mất theo. */
export function DeleteDialog({
  noun,
  name,
  loses,
  action,
  open,
  onOpenChange,
  onDeleted,
}: {
  noun: string;
  name: string;
  loses: string;
  action: () => Promise<ActionResult>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const [pending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      try {
        const r = await action();
        if (!r.ok) return void toast.error(r.message);
        toast.success(`Đã xóa "${name}"`);
        onOpenChange(false);
        onDeleted?.();
      } catch {
        toast.error("Không xóa được, thử lại sau");
      }
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Xóa {noun} này?</DialogTitle>
          <DialogDescription className="break-words">
            &ldquo;{name}&rdquo; cùng {loses} sẽ mất, không khôi phục được.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Giữ lại
          </Button>
          <Button variant="destructive" disabled={pending} onClick={remove}>
            {pending ? "Đang xóa…" : `Xóa ${noun}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
