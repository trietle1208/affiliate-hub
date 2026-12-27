"use client";

import { useEffect, useId, useRef, type ClipboardEvent, type ComponentProps } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { textareaClass } from "@/components/products/product-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CONTENT_TYPES, IMAGE_TYPES, ImageInput, type VideoFormValues } from "@/lib/schemas";

export const EMPTY_VIDEO: VideoFormValues = {
  title: "",
  creator_name: "",
  category: "",
  content_type: "",
  duration_seconds: "",
  notes: "",
};

const TYPE_ITEMS: Record<string, string> = { "": "Chưa chọn", ...CONTENT_TYPES };

/** Kiểm tra ngay ở trình duyệt để báo lỗi trước khi gửi; server kiểm tra lại bằng cùng schema. */
function pick(file: File, onImage: (file: File) => void) {
  const r = ImageInput.safeParse(file);
  if (r.success) onImage(r.data);
  else toast.error(r.error.issues[0].message);
}

/** Gắn vào `onPaste` của form: dán ảnh chụp màn hình ở bất kỳ ô nào cũng nhận. */
export function pasteImage(e: ClipboardEvent, onImage: (file: File) => void) {
  const file = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
  if (!file || e.clipboardData.types.includes("text/plain")) return;
  e.preventDefault();
  pick(file, onImage);
}

function FilePreview({ file, className }: { file: File; className: string }) {
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (img.current) img.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  // eslint-disable-next-line @next/next/no-img-element -- ảnh vừa chọn, chưa lên server
  return <img ref={img} alt="Ảnh vừa chọn" className={className} />;
}

const previewClass = "h-[72px] w-12 shrink-0 rounded-sm border object-cover";

/** Các ô thông tin video. `full` = thêm thời lượng và ghi chú, dùng khi sửa. */
export function VideoFields({
  form,
  image,
  onImage,
  savedImage = null,
  full = false,
}: {
  form: UseFormReturn<VideoFormValues>;
  image: File | null;
  onImage: (file: File | null) => void;
  savedImage?: string | null;
  full?: boolean;
}) {
  const uid = useId();
  const picker = useRef<HTMLInputElement>(null);
  const { errors } = form.formState;

  const field = (name: keyof VideoFormValues, label: string, props: ComponentProps<typeof Input> = {}) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={`${uid}-${name}`}>{label}</FieldLabel>
      <Input id={`${uid}-${name}`} aria-invalid={!!errors[name]} autoComplete="off" {...form.register(name)} {...props} />
      <FieldError>{errors[name]?.message}</FieldError>
    </Field>
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">{field("title", "Tiêu đề", { autoFocus: full })}</div>
      {field("creator_name", "Người đăng", { placeholder: "@ten" })}
      {field("category", "Danh mục", { list: "categories" })}
      <Field data-invalid={!!errors.content_type}>
        <FieldLabel htmlFor={`${uid}-type`}>Loại nội dung</FieldLabel>
        <Controller
          control={form.control}
          name="content_type"
          render={({ field: f }) => (
            <Select value={f.value ?? ""} onValueChange={(v) => f.onChange(v ?? "")} items={TYPE_ITEMS}>
              <SelectTrigger id={`${uid}-type`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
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
      {full && field("duration_seconds", "Thời lượng (giây)", { inputMode: "numeric" })}
      <div className="flex items-center gap-3 sm:col-span-2">
        {image ? (
          <FilePreview file={image} className={previewClass} />
        ) : savedImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- ảnh local qua /api/files, không cần tối ưu
          <img src={`/api/files/${encodeURIComponent(savedImage)}`} alt="Ảnh đang dùng" className={previewClass} />
        ) : (
          <span className="grid h-[72px] w-12 shrink-0 place-items-center rounded-sm border bg-muted text-muted-foreground">
            <ImageIcon className="size-4" aria-hidden />
          </span>
        )}
        <div className="grid justify-items-start gap-2">
          <p className="text-xs font-medium text-muted-foreground">
            Chụp màn hình video rồi nhấn Ctrl V, hoặc chọn file. JPG, PNG, WebP, tối đa 5 MB.
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => picker.current?.click()}>
              {image || savedImage ? "Đổi ảnh" : "Chọn ảnh"}
            </Button>
            {image && (
              <Button type="button" variant="ghost" size="sm" onClick={() => onImage(null)}>
                Bỏ ảnh vừa chọn
              </Button>
            )}
          </div>
          <input
            ref={picker}
            type="file"
            accept={Object.keys(IMAGE_TYPES).join(",")}
            hidden
            aria-label="Ảnh video"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) pick(file, onImage);
              e.target.value = ""; // chọn lại đúng file đó vẫn phải nhận
            }}
          />
        </div>
      </div>
      {full && (
        <Field className="sm:col-span-2" data-invalid={!!errors.notes}>
          <FieldLabel htmlFor={`${uid}-notes`}>Ghi chú</FieldLabel>
          <textarea id={`${uid}-notes`} className={textareaClass} {...form.register("notes")} />
          <FieldError>{errors.notes?.message}</FieldError>
        </Field>
      )}
    </div>
  );
}
