"use client";

import { useState, useTransition } from "react";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { createProduct, deleteProduct, updateProduct } from "@/app/products/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ProductFormValues } from "@/lib/schemas";
import { ProductForm } from "./product-form";

export function QuickAddButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PlusIcon /> Quick Add
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Quick Add</DialogTitle>
            <DialogDescription>Thêm nhanh sản phẩm, bổ sung chi tiết sau.</DialogDescription>
          </DialogHeader>
          <ProductForm
            submitLabel="Thêm"
            action={createProduct}
            onClose={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function EditDialog({
  id,
  initial,
  open,
  onOpenChange,
}: {
  id: string;
  initial: ProductFormValues;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Sửa sản phẩm</DialogTitle>
        </DialogHeader>
        <ProductForm
          full
          defaultValues={initial}
          submitLabel="Lưu"
          action={(values) => updateProduct(id, values)}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

export function EditProductButton({ id, initial }: { id: string; initial: ProductFormValues }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <PencilIcon /> Sửa
      </Button>
      <EditDialog id={id} initial={initial} open={open} onOpenChange={setOpen} />
    </>
  );
}

export function RowActions({
  id,
  name,
  initial,
}: {
  id: string;
  name: string;
  initial: ProductFormValues;
}) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      try {
        const r = await deleteProduct(id);
        if (!r.ok) return void toast.error(r.message);
        toast.success(`Đã xóa "${name}"`);
        setDeleting(false);
      } catch {
        toast.error("Không xóa được, thử lại sau");
      }
    });

  return (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="icon-sm" aria-label={`Sửa ${name}`} onClick={() => setEditing(true)}>
        <PencilIcon />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label={`Xóa ${name}`} onClick={() => setDeleting(true)}>
        <Trash2Icon />
      </Button>

      <EditDialog id={id} initial={initial} open={editing} onOpenChange={setEditing} />

      <Dialog open={deleting} onOpenChange={setDeleting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xóa sản phẩm?</DialogTitle>
            <DialogDescription>
              &ldquo;{name}&rdquo; cùng lịch sử giá, hoa hồng và điểm của nó sẽ bị xóa vĩnh viễn.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(false)}>
              Hủy
            </Button>
            <Button variant="destructive" disabled={pending} onClick={remove}>
              {pending ? "Đang xóa…" : "Xóa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
