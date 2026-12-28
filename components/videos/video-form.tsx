"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { ImageIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import type { ActionResult } from "@/app/products/actions";
import { textareaClass } from "@/components/products/product-form";
import { SaveFormFooter, useSaveForm } from "@/components/save-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CONTENT_TYPE_LABELS, ImageInput, type VideoFormValues } from "@/lib/schemas";

const NONE = "__none__";
const TYPE_ITEMS: Record<string, string> = { [NONE]: "Chưa chọn", ...CONTENT_TYPE_LABELS };

/** Ảnh của video: chọn file, hoặc dán bằng Ctrl V ở bất kỳ đâu khi form đang mở. */
function ImageField({ thumbnail, onChange }: { thumbnail: string | null; onChange: (file: File) => void }) {
  const uid = useId();
  const picker = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const src = preview ?? thumbnail;

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const pick = (file: File) => {
    const r = ImageInput.safeParse(file);
    if (!r.success) return setError(r.error.issues[0].message);
    setError(null);
    setPreview(URL.createObjectURL(file));
    onChange(file);
  };
  const latest = useRef(pick);
  useEffect(() => {
    latest.current = pick;
  });

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = e.clipboardData?.files[0];
      // Copy từ Word, Excel có cả chữ lẫn ảnh: người dùng đang muốn dán chữ.
      if (!file || e.clipboardData?.types.includes("text/plain")) return;
      e.preventDefault();
      latest.current(file);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, []);

  return (
    <div role="group" aria-labelledby={`${uid}-label`} className="grid gap-1">
      <span id={`${uid}-label`} className="text-xs font-medium">
        Ảnh
      </span>
      <div className="flex items-center gap-3">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- ảnh local, ảnh vừa dán hoặc ảnh xem trước từ TikTok
          <img
            src={src}
            alt="Ảnh của video"
            referrerPolicy="no-referrer"
            className="h-24 max-w-40 rounded-sm object-cover"
          />
        ) : (
          <span className="grid h-24 w-16 shrink-0 place-items-center rounded-sm border bg-muted text-muted-foreground">
            <ImageIcon className="size-4" aria-hidden />
          </span>
        )}
        <div className="grid justify-items-start gap-2">
          <Button type="button" variant="outline" onClick={() => picker.current?.click()}>
            {src ? "Đổi ảnh" : "Chọn ảnh"}
          </Button>
          <p className="text-xs text-muted-foreground">Hoặc copy ảnh rồi bấm Ctrl V.</p>
        </div>
        <input
          ref={picker}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) pick(file);
            e.target.value = ""; // chọn lại đúng file vừa rồi vẫn nhận
          }}
        />
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}

export function VideoForm({
  defaultValues,
  thumbnail,
  submitLabel,
  action,
  onClose,
  onSaveMore,
}: {
  defaultValues: VideoFormValues;
  /** Ảnh đang có, hiện đến khi người dùng dán hoặc chọn ảnh khác. */
  thumbnail: string | null;
  submitLabel: string;
  action: (values: VideoFormValues, image: File | null) => Promise<ActionResult>;
  onClose: () => void;
  onSaveMore?: () => void;
}) {
  const uid = useId();
  const [image, setImage] = useState<File | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VideoFormValues>({ defaultValues });
  const save = useSaveForm(
    { handleSubmit, setError },
    { action: (values) => action(values, image), saved: "Đã lưu video", path: "/videos?id=" },
  );

  const field = (name: "title" | "creator_name" | "category", label: string, props: ComponentProps<typeof Input> = {}) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={`${uid}-${name}`}>{label}</FieldLabel>
      <Input id={`${uid}-${name}`} aria-invalid={!!errors[name]} autoComplete="off" {...register(name)} {...props} />
      <FieldError>{errors[name]?.message}</FieldError>
    </Field>
  );

  return (
    <form onSubmit={save(onClose)} noValidate className="grid gap-4">
      <ImageField thumbnail={thumbnail} onChange={setImage} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">{field("title", "Tiêu đề", { autoFocus: true })}</div>
        <div className="sm:col-span-2">{field("creator_name", "Người đăng", { placeholder: "@ten" })}</div>
        {field("category", "Danh mục", { list: "categories" })}
        <Field data-invalid={!!errors.content_type}>
          <FieldLabel htmlFor={`${uid}-type`}>Loại nội dung</FieldLabel>
          <Controller
            control={control}
            name="content_type"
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
          <FieldError>{errors.content_type?.message}</FieldError>
        </Field>
        <Field className="sm:col-span-2" data-invalid={!!errors.notes}>
          <FieldLabel htmlFor={`${uid}-notes`}>Ghi chú</FieldLabel>
          <textarea id={`${uid}-notes`} className={textareaClass} {...register("notes")} />
          <FieldError>{errors.notes?.message}</FieldError>
        </Field>
      </div>
      <SaveFormFooter
        saving={isSubmitting}
        submitLabel={submitLabel}
        onClose={onClose}
        onSaveMore={onSaveMore && save(onSaveMore)}
      />
    </form>
  );
}
