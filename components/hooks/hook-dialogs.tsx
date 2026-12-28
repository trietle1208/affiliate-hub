"use client";

import { useId, useOptimistic, useState, useTransition } from "react";
import { CopyIcon, PencilIcon, PlusIcon, StarIcon, Trash2Icon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { createHook, deleteHook, setHookFavorite, updateHook } from "@/app/hooks/actions";
import type { ActionResult } from "@/app/products/actions";
import { CreateIdeaButton } from "@/components/ideas/create-idea-button";
import { textareaClass } from "@/components/products/product-form";
import { SaveFormFooter, useSaveForm } from "@/components/save-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { HookRow } from "@/lib/hooks";
import { fieldRule, HOOK_TYPE_LABELS, HookInput, type HookFormValues } from "@/lib/schemas";

const NONE = "__none__";
const TYPE_ITEMS: Record<string, string> = { [NONE]: "Chưa chọn", ...HOOK_TYPE_LABELS };

function HookForm({
  defaultValues,
  action,
  onClose,
}: {
  defaultValues: HookFormValues;
  action: (values: HookFormValues) => Promise<ActionResult>;
  onClose: () => void;
}) {
  const uid = useId();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<HookFormValues>({ defaultValues });
  const save = useSaveForm({ handleSubmit, setError }, { action, saved: "Đã lưu Hook" });

  return (
    <form onSubmit={save(onClose)} noValidate className="grid gap-4">
      <Field data-invalid={!!errors.hook_text}>
        <FieldLabel htmlFor={`${uid}-text`}>Câu Hook</FieldLabel>
        <textarea
          id={`${uid}-text`}
          autoFocus
          aria-invalid={!!errors.hook_text}
          placeholder="Máy xay này nhỏ hơn cả chai nước của mình."
          className={textareaClass}
          {...register("hook_text", { validate: fieldRule(HookInput.shape.hook_text) })}
        />
        <FieldError>{errors.hook_text?.message}</FieldError>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field data-invalid={!!errors.hook_type}>
          <FieldLabel htmlFor={`${uid}-type`}>Loại Hook</FieldLabel>
          <Controller
            control={control}
            name="hook_type"
            render={({ field: f }) => (
              <Select value={f.value || NONE} onValueChange={(v) => f.onChange(v === NONE ? "" : v)} items={TYPE_ITEMS}>
                <SelectTrigger id={`${uid}-type`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TYPE_ITEMS).map(([v, label]) => (
                    <SelectItem key={v} value={v}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError>{errors.hook_type?.message}</FieldError>
        </Field>
        <Field data-invalid={!!errors.category}>
          <FieldLabel htmlFor={`${uid}-category`}>Danh mục</FieldLabel>
          <Input id={`${uid}-category`} list="categories" autoComplete="off" {...register("category")} />
          <FieldError>{errors.category?.message}</FieldError>
        </Field>
      </div>
      <Field data-invalid={!!errors.context}>
        <FieldLabel htmlFor={`${uid}-context`}>Dùng khi</FieldLabel>
        <Input
          id={`${uid}-context`}
          autoComplete="off"
          placeholder="Sản phẩm nhỏ gọn, quay cận cảnh được"
          {...register("context")}
        />
        <FieldError>{errors.context?.message}</FieldError>
      </Field>
      <SaveFormFooter saving={isSubmitting} submitLabel="Lưu Hook" onClose={onClose} />
    </form>
  );
}

/** `video` là video nguồn: Hook mới gắn với video đó và lấy sẵn danh mục. */
export function AddHookButton({
  variant = "default",
  video,
}: {
  variant?: "default" | "outline";
  video?: { id: string; category: string | null };
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <PlusIcon /> Thêm Hook
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thêm Hook</DialogTitle>
          </DialogHeader>
          <HookForm
            defaultValues={{ hook_text: "", hook_type: "", category: video?.category ?? "", context: "" }}
            action={(values) => createHook(values, video?.id)}
            onClose={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function DeleteDialog({
  hook,
  open,
  onOpenChange,
}: {
  hook: HookRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [pending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      try {
        const r = await deleteHook(hook.id);
        if (!r.ok) return void toast.error(r.message);
        toast.success("Đã xóa Hook");
        onOpenChange(false);
      } catch {
        toast.error("Không xóa được, thử lại sau");
      }
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Xóa Hook này?</DialogTitle>
          <DialogDescription className="break-words">
            &ldquo;{hook.hook_text}&rdquo; sẽ mất, không khôi phục được. Video nguồn vẫn còn.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Giữ lại
          </Button>
          <Button variant="destructive" disabled={pending} onClick={remove}>
            {pending ? "Đang xóa…" : "Xóa Hook"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FavoriteButton({ hook }: { hook: HookRow }) {
  const [favorite, setFavorite] = useOptimistic(hook.is_favorite);
  const [, startTransition] = useTransition();

  const toggle = () =>
    startTransition(async () => {
      setFavorite(!favorite);
      try {
        const r = await setHookFavorite(hook.id, !favorite);
        if (!r.ok) toast.error(r.message);
      } catch {
        toast.error("Không lưu được, thử lại sau");
      }
    });

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-pressed={favorite}
      aria-label={`Yêu thích ${hook.hook_text}`}
      title={favorite ? "Bỏ yêu thích" : "Yêu thích"}
      onClick={toggle}
    >
      <StarIcon className={favorite ? "fill-current text-foreground" : undefined} />
    </Button>
  );
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Đã copy Hook");
  } catch {
    toast.error("Không copy được. Bôi đen câu Hook rồi bấm Ctrl C");
  }
}

/** Yêu thích, Copy, dùng cho ý tưởng mới, sửa, xóa. Dùng ở bảng Hook và ở bảng bên phải của video. */
export function HookActions({ hook }: { hook: HookRow }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { id, hook_text } = hook;
  return (
    <div className="flex justify-end gap-1">
      <FavoriteButton hook={hook} />
      <Button variant="outline" size="sm" aria-label={`Copy ${hook_text}`} onClick={() => copy(hook_text)}>
        <CopyIcon /> Copy
      </Button>
      <CreateIdeaButton
        iconOnly
        label="Dùng cho ý tưởng mới"
        idea={{ title: hook_text, video_id: hook.video_id, notes: `Hook: “${hook_text}”` }}
      />
      {/* data-row-link: ở ListArea, bấm vào dòng hoặc Enter là mở form sửa */}
      <Button
        variant="ghost"
        size="icon-sm"
        data-row-link
        aria-label={`Sửa ${hook_text}`}
        title="Sửa"
        onClick={() => setEditing(true)}
      >
        <PencilIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Xóa ${hook_text}`}
        title="Xóa"
        onClick={() => setDeleting(true)}
      >
        <Trash2Icon />
      </Button>
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sửa Hook</DialogTitle>
          </DialogHeader>
          <HookForm
            defaultValues={{
              hook_text,
              hook_type: hook.hook_type ?? "",
              category: hook.category ?? "",
              context: hook.context ?? "",
            }}
            action={(values) => updateHook(id, values)}
            onClose={() => setEditing(false)}
          />
        </DialogContent>
      </Dialog>
      <DeleteDialog hook={hook} open={deleting} onOpenChange={setDeleting} />
    </div>
  );
}
