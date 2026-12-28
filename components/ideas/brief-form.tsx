"use client";

import { useEffect, useId, useState } from "react";
import { Loader2Icon, PlusIcon, XIcon } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";
import { saveBrief } from "@/app/ideas/actions";
import { AiRunControls } from "@/components/ai-draft";
import { textareaClass } from "@/components/products/product-form";
import { useSaveForm } from "@/components/save-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/videos/analysis-form";
import { ContentBriefSchema, fieldRule, SEGMENT_LABELS, type ContentBrief, type SegmentLabel } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { cancelBrief, editBrief, finishSavedBrief, useBriefDraft, writeBrief } from "./brief-store";

const EMPTY: ContentBrief = { target_audience: "", selling_angle: "", hook_direction: "", structure: [], cta: "" };
const ROLES = Object.keys(SEGMENT_LABELS) as SegmentLabel[];

const seconds = {
  valueAsNumber: true,
  validate: fieldRule(ContentBriefSchema.shape.structure.element.shape.seconds),
};

const TEXTS = [
  ["target_audience", "Đối tượng", "Người đi làm, sáng nào cũng vội"],
  ["selling_angle", "Góc bán *", "Nhỏ gọn, dùng ngay tại bàn làm việc"],
  ["hook_direction", "Hướng Hook", "Gây tò mò bằng kích thước"],
] as const;

/**
 * Claude viết nháp hoặc nhập tay, sửa rồi Lưu Brief.
 * `primary`: tab này giữ nút chính của trang, khi ý tưởng đang ở bước tạo Brief. `notice`: nhắc khi thiếu chất liệu.
 */
export function BriefTab({
  id,
  saved,
  primary,
  notice,
}: {
  id: string;
  saved: ContentBrief | null;
  primary: boolean;
  notice: string | null;
}) {
  const draft = useBriefDraft(id);
  const current = draft?.brief ?? saved;
  return (
    <div className="grid max-w-[720px] gap-4 px-6 py-4">
      {notice && <p className="rounded-md bg-tone-info-bg px-3 py-2 text-tone-info-fg">{notice}</p>}
      <AiRunControls
        draft={draft}
        label={current ? "Viết lại nháp" : "Viết nháp"}
        runningLabel="Đang viết nháp"
        status="Claude đang viết Brief"
        kept="Nội dung đang có vẫn được giữ."
        primary={primary && !current}
        onRun={() => void writeBrief(id, saved)}
        onCancel={() => cancelBrief(id)}
      />
      <BriefForm key={draft?.at} id={id} initial={current ?? EMPTY} primary={primary && !!current} />
    </div>
  );
}

function BriefForm({ id, initial, primary }: { id: string; initial: ContentBrief; primary: boolean }) {
  const uid = useId();
  const [defaultValues] = useState(initial);
  const {
    register,
    control,
    handleSubmit,
    setError,
    getValues,
    subscribe,
    formState: { errors, isSubmitting },
  } = useForm<ContentBrief>({ defaultValues });
  const { fields, append, remove } = useFieldArray({ control, name: "structure" });
  const save = useSaveForm({ handleSubmit, setError }, { action: (v) => saveBrief(id, v), saved: "Đã lưu Brief" });

  // Giữ mọi thay đổi ngay khi gõ, kể cả thêm và xóa phần: bản nháp của Claude có thể về giữa chừng.
  useEffect(() => {
    let last = JSON.stringify(getValues());
    return subscribe({
      formState: { values: true },
      callback: () => {
        // Rời ô nhập cũng gọi vào đây dù không sửa gì
        const now = JSON.stringify(getValues());
        if (now === last) return;
        last = now;
        editBrief(id, getValues());
      },
    });
  }, [id, getValues, subscribe]);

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
    <form onSubmit={save(() => finishSavedBrief(id))} noValidate className="grid gap-4">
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
