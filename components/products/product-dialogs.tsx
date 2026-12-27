"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { createProduct, deleteProduct, updateProduct } from "@/app/products/actions";
import { DeleteDialog } from "@/components/delete-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ProductFormValues } from "@/lib/schemas";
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

function DeleteProductDialog({
  id,
  onDeleted,
  ...props
}: {
  id: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  return (
    <DeleteDialog
      noun="sản phẩm"
      loses="ghi chú, lịch sử giá, hoa hồng và điểm"
      action={() => deleteProduct(id)}
      onDeleted={() => {
        productNotes.discard(id);
        onDeleted?.();
      }}
      {...props}
    />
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
      <DeleteProductDialog id={id} name={name} open={deleting} onOpenChange={setDeleting} />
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
      <DeleteProductDialog
        id={id}
        name={name}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={() => router.replace(closeHref, { scroll: false })}
      />
    </>
  );
}
