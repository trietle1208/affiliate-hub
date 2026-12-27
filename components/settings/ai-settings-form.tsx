"use client";

import { useId, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { saveAiSettings } from "@/app/settings/actions";
import { textareaClass } from "@/components/products/product-form";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AiSettings, ASPECT_RATIOS, fieldRule } from "@/lib/schemas";
import { SaveRow } from "./save-row";

export function AiSettingsForm({ initial }: { initial: AiSettings }) {
  const uid = useId();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<AiSettings>({ defaultValues: initial });

  const submit = handleSubmit(async (values) => {
    try {
      const r = await saveAiSettings(values);
      if (!r.ok) return void toast.error(r.message);
      reset(values);
      toast.success("Đã lưu thiết lập AI");
    } catch {
      toast.error("Chưa lưu được thiết lập AI, thử lại sau");
    }
  });

  const field = (name: keyof AiSettings, label: string, control: ReactNode, className?: string) => (
    <Field className={className} data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={`${uid}-${name}`}>{label}</FieldLabel>
      {control}
      <FieldError>{errors[name]?.message}</FieldError>
    </Field>
  );
  const seconds = (name: "duration_seconds" | "max_scene_seconds") => (
    <Input
      id={`${uid}-${name}`}
      type="number"
      inputMode="numeric"
      aria-invalid={!!errors[name]}
      {...register(name, { valueAsNumber: true, validate: fieldRule(AiSettings.shape[name]) })}
    />
  );

  return (
    <form onSubmit={submit} noValidate className="grid max-w-[720px] gap-4">
      <div className="grid grid-cols-3 gap-4">
        {field(
          "pronouns",
          "Xưng hô",
          <Input id={`${uid}-pronouns`} placeholder="Ví dụ: xưng mình, gọi người xem là bạn" {...register("pronouns")} />,
          "col-span-3",
        )}
        {field(
          "tone",
          "Giọng văn",
          <Input id={`${uid}-tone`} placeholder="Ví dụ: gần gũi, câu ngắn, ít quảng cáo" {...register("tone")} />,
          "col-span-3",
        )}
        {field(
          "avoid_words",
          "Từ cần tránh, cách nhau bằng dấu phẩy",
          <textarea
            id={`${uid}-avoid_words`}
            className={textareaClass}
            placeholder="Ví dụ: tốt nhất, cam kết, chữa khỏi"
            {...register("avoid_words")}
          />,
          "col-span-3",
        )}
        {field("duration_seconds", "Thời lượng mặc định (giây)", seconds("duration_seconds"))}
        {field(
          "aspect_ratio",
          "Tỉ lệ khung hình",
          <Controller
            control={control}
            name="aspect_ratio"
            render={({ field: f }) => (
              <Select value={f.value} onValueChange={(v) => f.onChange(v)}>
                <SelectTrigger id={`${uid}-aspect_ratio`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASPECT_RATIOS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />,
        )}
        {field("max_scene_seconds", "Tối đa mỗi cảnh (giây)", seconds("max_scene_seconds"))}
      </div>
      <SaveRow label="Lưu thiết lập AI" dirty={isDirty} saving={isSubmitting} />
    </form>
  );
}
