"use client";

import { useId } from "react";
import { Loader2Icon } from "lucide-react";
import { Controller, useForm, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { saveVideoAnalysis } from "@/app/videos/actions";
import { textareaClass } from "@/components/products/product-form";
import { useSaveForm } from "@/components/save-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fieldRule, HOOK_TYPE_LABELS, SEGMENT_LABELS, VideoAnalysisSchema, type VideoAnalysis } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { ANALYSIS_TEXTS } from "./analysis-meta";
import { editAnalysis, type PendingAnalysis } from "./analysis-store";

const seconds = { valueAsNumber: true, validate: fieldRule(VideoAnalysisSchema.shape.segments.element.shape.start_s) };

export function SelectField<T extends FieldValues>({
  control,
  name,
  id,
  label,
  items,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  id?: string;
  /** Có khi ô không có nhãn riêng ở trên. */
  label?: string;
  items: Record<string, string>;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Select value={String(field.value)} onValueChange={field.onChange} items={items}>
          <SelectTrigger id={id} aria-label={label} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(items).map(([v, text]) => (
              <SelectItem key={v} value={v}>
                {text}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );
}

/** Kết quả vừa phân tích, sửa được mọi trường trước khi lưu. */
export function AnalysisForm({
  videoId,
  pending,
  onSaved,
}: {
  videoId: string;
  pending: PendingAnalysis;
  onSaved: () => void;
}) {
  const uid = useId();
  const {
    register,
    control,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<VideoAnalysis>({ defaultValues: pending.analysis });
  const save = useSaveForm(
    { handleSubmit, setError },
    {
      action: (analysis) =>
        saveVideoAnalysis({ video_id: videoId, transcript: pending.transcript, ai_model: pending.ai_model, analysis }),
      saved: "Đã lưu phân tích",
    },
  );

  return (
    <form onSubmit={save(onSaved)} onBlur={() => editAnalysis(videoId, getValues())} noValidate className="grid gap-4">
      <Field>
        <FieldLabel htmlFor={`${uid}-hook`}>Câu Hook</FieldLabel>
        <textarea id={`${uid}-hook`} className={textareaClass} {...register("hook_text")} />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${uid}-type`}>Loại Hook</FieldLabel>
        <SelectField control={control} name="hook_type" id={`${uid}-type`} items={HOOK_TYPE_LABELS} />
      </Field>
      {pending.analysis.segments.length > 0 && (
        <fieldset className="grid gap-4">
          <legend className="mb-1 text-xs font-medium text-muted-foreground">Các đoạn (giây, ước lượng từ lời thoại)</legend>
          {pending.analysis.segments.map((_, i) => {
            const error = errors.segments?.[i]?.start_s ?? errors.segments?.[i]?.end_s;
            return (
              <div key={i} className="grid grid-cols-[72px_72px_1fr] gap-2">
                <Input
                  type="number"
                  step="any"
                  aria-label={`Đoạn ${i + 1}, bắt đầu`}
                  aria-invalid={!!errors.segments?.[i]?.start_s}
                  className="tabular-nums"
                  {...register(`segments.${i}.start_s`, seconds)}
                />
                <Input
                  type="number"
                  step="any"
                  aria-label={`Đoạn ${i + 1}, kết thúc`}
                  aria-invalid={!!errors.segments?.[i]?.end_s}
                  className="tabular-nums"
                  {...register(`segments.${i}.end_s`, seconds)}
                />
                <SelectField
                  control={control}
                  name={`segments.${i}.label`}
                  label={`Đoạn ${i + 1}, vai trò`}
                  items={SEGMENT_LABELS}
                />
                {error && <FieldError className="col-span-3">{error.message}</FieldError>}
                <textarea
                  aria-label={`Đoạn ${i + 1}, nội dung`}
                  className={cn(textareaClass, "col-span-3 min-h-14")}
                  {...register(`segments.${i}.summary`)}
                />
              </div>
            );
          })}
        </fieldset>
      )}
      {ANALYSIS_TEXTS.map(([name, label]) => (
        <Field key={name}>
          <FieldLabel htmlFor={`${uid}-${name}`}>{label}</FieldLabel>
          <textarea id={`${uid}-${name}`} className={cn(textareaClass, "min-h-14")} {...register(name)} />
        </Field>
      ))}
      <Button type="submit" disabled={isSubmitting} className="justify-self-start">
        {isSubmitting && <Loader2Icon className="animate-spin" aria-hidden />}
        {isSubmitting ? "Đang lưu phân tích" : "Lưu phân tích"}
      </Button>
    </form>
  );
}
