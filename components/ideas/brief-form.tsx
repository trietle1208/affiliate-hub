"use client";

import { useId, useState } from "react";
import { Loader2Icon, PlusIcon, XIcon } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";
import { saveBrief } from "@/app/ideas/actions";
import { textareaClass } from "@/components/products/product-form";
import { useSaveForm } from "@/components/save-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/videos/analysis-form";
import { ContentBriefSchema, fieldRule, SEGMENT_LABELS, type ContentBrief, type SegmentLabel } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const EMPTY: ContentBrief = { target_audience: "", selling_angle: "", hook_direction: "", structure: [], cta: "" };
const ROLES = Object.keys(SEGMENT_LABELS) as SegmentLabel[];

// Nằm ngoài React: rời trang rồi quay lại thì phần chưa bấm Lưu Brief vẫn còn.
const drafts = new Map<string, ContentBrief>();
export const dropBriefDraft = (id: string) => void drafts.delete(id);

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (e) => {
    if (drafts.size > 0) e.preventDefault();
  });
}

const seconds = {
  valueAsNumber: true,
  validate: fieldRule(ContentBriefSchema.shape.structure.element.shape.seconds),
};

const TEXTS = [
  ["target_audience", "Đối tượng", "Người đi làm, sáng nào cũng vội"],
  ["selling_angle", "Góc bán *", "Nhỏ gọn, dùng ngay tại bàn làm việc"],
  ["hook_direction", "Hướng Hook", "Gây tò mò bằng kích thước"],
] as const;

/** `primary`: Lưu Brief là nút chính của trang, khi ý tưởng đang ở bước tạo Brief. */
export function BriefForm({ id, saved, primary }: { id: string; saved: ContentBrief | null; primary: boolean }) {
  const uid = useId();
  const [initial] = useState(() => drafts.get(id) ?? saved ?? EMPTY);
  const {
    register,
    control,
    handleSubmit,
    setError,
    getValues,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ContentBrief>({ defaultValues: initial });
  const { fields, append, remove } = useFieldArray({ control, name: "structure" });
  const save = useSaveForm({ handleSubmit, setError }, { action: (v) => saveBrief(id, v), saved: "Đã lưu Brief" });

  const text = (name: (typeof TEXTS)[number][0] | "cta", label: string, placeholder: string) => (
    <Field key={name} data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={`${uid}-${name}`}>{label}</FieldLabel>
      <textarea
        id={`${uid}-${name}`}
        aria-invalid={!!errors[name]}
        placeholder={placeholder}
        className={cn(textareaClass, "min-h-14")}
        {...register(name, { validate: fieldRule(ContentBriefSchema.shape[name]) })}
      />
      <FieldError>{errors[name]?.message}</FieldError>
    </Field>
  );

  return (
    <form
      onSubmit={save(() => {
        dropBriefDraft(id);
        reset(getValues());
      })}
      onBlur={() => {
        if (isDirty) drafts.set(id, structuredClone(getValues()));
      }}
      noValidate
      className="grid max-w-[720px] gap-4 px-6 py-4"
    >
      {TEXTS.map(([name, label, placeholder]) => text(name, label, placeholder))}
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-xs font-medium text-muted-foreground">Cấu trúc</legend>
        {fields.map((f, i) => {
          const error = errors.structure?.[i]?.seconds;
          return (
            <div key={f.id} className="grid grid-cols-[140px_72px_1fr_32px] items-start gap-2">
              <SelectField
                control={control}
                name={`structure.${i}.label`}
                label={`Phần ${i + 1}, vai trò`}
                items={SEGMENT_LABELS}
              />
              <Input
                type="number"
                step="any"
                aria-label={`Phần ${i + 1}, số giây`}
                title="Số giây"
                aria-invalid={!!error}
                className="tabular-nums"
                {...register(`structure.${i}.seconds`, seconds)}
              />
              <textarea
                aria-label={`Phần ${i + 1}, nội dung`}
                placeholder="Nội dung"
                className={cn(textareaClass, "field-sizing-content min-h-8")}
                {...register(`structure.${i}.content`)}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Xóa phần ${i + 1}`}
                title="Xóa phần này"
                onClick={() => remove(i)}
              >
                <XIcon />
              </Button>
              {error && <FieldError className="col-span-4">{error.message}</FieldError>}
            </div>
          );
        })}
        {/* Phần mới lấy vai trò kế tiếp: Hook, Vấn đề, Giải pháp… */}
        <Button
          variant="outline"
          className="justify-self-start"
          onClick={() => append({ label: ROLES[fields.length] ?? "other", seconds: 5, content: "" })}
        >
          <PlusIcon /> Thêm phần
        </Button>
      </fieldset>
      {text("cta", "CTA", "Xem giá trong giỏ hàng bên dưới")}
      <Button type="submit" variant={primary ? "default" : "outline"} disabled={isSubmitting} className="justify-self-start">
        {isSubmitting && <Loader2Icon className="animate-spin" aria-hidden />}
        {isSubmitting ? "Đang lưu Brief" : "Lưu Brief"}
      </Button>
    </form>
  );
}
