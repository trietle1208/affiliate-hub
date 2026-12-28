"use client";

import { useId, type ComponentProps } from "react";
import { Controller, useForm } from "react-hook-form";
import type { ActionResult } from "@/app/products/actions";
import { textareaClass } from "@/components/products/product-form";
import { SaveFormFooter, useSaveForm } from "@/components/save-form";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CONTENT_TYPE_LABELS, type VideoFormValues } from "@/lib/schemas";

const NONE = "__none__";
const TYPE_ITEMS: Record<string, string> = { [NONE]: "Chưa chọn", ...CONTENT_TYPE_LABELS };

export function VideoForm({
  defaultValues,
  submitLabel,
  action,
  onClose,
  onSaveMore,
}: {
  defaultValues: VideoFormValues;
  submitLabel: string;
  action: (values: VideoFormValues) => Promise<ActionResult>;
  onClose: () => void;
  onSaveMore?: () => void;
}) {
  const uid = useId();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VideoFormValues>({ defaultValues });
  const save = useSaveForm({ handleSubmit, setError }, { action, saved: "Đã lưu video", path: "/videos" });

  const field = (name: "title" | "creator_name" | "category", label: string, props: ComponentProps<typeof Input> = {}) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={`${uid}-${name}`}>{label}</FieldLabel>
      <Input id={`${uid}-${name}`} aria-invalid={!!errors[name]} autoComplete="off" {...register(name)} {...props} />
      <FieldError>{errors[name]?.message}</FieldError>
    </Field>
  );

  return (
    <form onSubmit={save(onClose)} noValidate className="grid gap-4">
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
