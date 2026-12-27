"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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
import { shortcutBlocked } from "@/lib/shortcuts";
import { productNotes } from "./notes";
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
      if (e.key.toLowerCase() !== "n" || e.repeat || shortcutBlocked(e)) return;
      if (document.activeElement?.closest("[role=combobox]")) return; // ô chọn dùng chữ cái để nhảy tới mục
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
        <EditForm id={id} initial={initial} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

// Mount khi hộp thoại mở, nên luôn lấy ghi chú mới nhất dù bản tự lưu chưa kịp về server.
function EditForm({ id, initial, onClose }: { id: string; initial: ProductFormValues; onClose: () => void }) {
  const [values] = useState(() => ({ ...initial, notes: productNotes.get(id)?.text ?? initial.notes }));
  useEffect(() => void productNotes.flush(id), [id]);
  return (
    <ProductForm
      full
      defaultValues={values}
      submitLabel="Lưu sản phẩm"
      action={async (next) => {
        const r = await updateProduct(id, next);
        if (r.ok) productNotes.discard(id);
        return r;
      }}
      onClose={onClose}
    />
  );
}

function DeleteDialog({
  id,
  name,
  open,
  onOpenChange,
  onDeleted,
}: {
  id: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const [pending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      try {
        const r = await deleteProduct(id);
        if (!r.ok) return void toast.error(r.message);
        productNotes.discard(id);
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
          <DialogTitle>Xóa sản phẩm này?</DialogTitle>
          <DialogDescription>
            &ldquo;{name}&rdquo; cùng ghi chú, lịch sử giá, hoa hồng và điểm sẽ mất, không khôi phục được.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Giữ lại
          </Button>
          <Button variant="destructive" disabled={pending} onClick={remove}>
            {pending ? "Đang xóa…" : "Xóa sản phẩm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type ActionsProps = { id: string; name: string; initial: ProductFormValues };

/** Sửa và xóa ngay trên dòng của danh sách. */
export function RowActions({ id, name, initial }: ActionsProps) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  return (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="icon-sm" aria-label={`Sửa ${name}`} title="Sửa" onClick={() => setEditing(true)}>
        <PencilIcon />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label={`Xóa ${name}`} title="Xóa" onClick={() => setDeleting(true)}>
        <Trash2Icon />
      </Button>
      <EditDialog id={id} initial={initial} open={editing} onOpenChange={setEditing} />
      <DeleteDialog id={id} name={name} open={deleting} onOpenChange={setDeleting} />
    </div>
  );
}

/** Sửa và xóa ở đầu bảng bên phải; xóa xong thì đóng bảng. */
export function PanelActions({ id, name, initial, closeHref }: ActionsProps & { closeHref: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setEditing(true)}>
        <PencilIcon /> Sửa
      </Button>
      <Button variant="ghost" size="icon" aria-label={`Xóa ${name}`} title="Xóa" onClick={() => setDeleting(true)}>
        <Trash2Icon />
      </Button>
      <EditDialog id={id} initial={initial} open={editing} onOpenChange={setEditing} />
      <DeleteDialog
        id={id}
        name={name}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={() => router.replace(closeHref, { scroll: false })}
      />
    </>
  );
}
