"use client";

import { useEffect, useState, useTransition } from "react";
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

function AddDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Thêm sản phẩm</DialogTitle>
          <DialogDescription>Chỉ cần tên, các thông tin khác bổ sung sau.</DialogDescription>
        </DialogHeader>
        <ProductForm submitLabel="Thêm sản phẩm" action={createProduct} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function AddProductButton({ variant = "default" }: { variant?: "default" | "outline" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <PlusIcon /> Thêm sản phẩm
      </Button>
      <AddDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

/** Nút Thêm nhanh ở menu trái, mở được bằng phím N. */
export function QuickAddButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "n" || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      // Không cướp phím khi đang gõ, hoặc khi một hộp thoại/menu khác đang mở.
      if (el?.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=listbox], [role=combobox]")) return;
      if (document.querySelector("[role=dialog]")) return;
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <Button variant="outline" className="justify-between px-2.5" aria-keyshortcuts="n" onClick={() => setOpen(true)}>
        <span className="flex items-center gap-2">
          <PlusIcon /> Thêm nhanh
        </span>
        <kbd className="font-sans text-xs font-medium text-muted-foreground">N</kbd>
      </Button>
      <AddDialog open={open} onOpenChange={setOpen} />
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Sửa sản phẩm</DialogTitle>
        </DialogHeader>
        <ProductForm
          full
          defaultValues={initial}
          submitLabel="Lưu sản phẩm"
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
            <DialogTitle>Xóa sản phẩm này?</DialogTitle>
            <DialogDescription>
              &ldquo;{name}&rdquo; cùng ghi chú, lịch sử giá, hoa hồng và điểm sẽ mất, không khôi phục được.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(false)}>
              Giữ lại
            </Button>
            <Button variant="destructive" disabled={pending} onClick={remove}>
              {pending ? "Đang xóa…" : "Xóa sản phẩm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
