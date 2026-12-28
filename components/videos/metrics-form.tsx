"use client";

import { useId } from "react";
import { Loader2Icon } from "lucide-react";
import { useForm } from "react-hook-form";
import { addVideoMetrics } from "@/app/videos/actions";
import { useSaveForm } from "@/components/save-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { fieldRule, MetricsInput, type MetricsFormValues } from "@/lib/schemas";

const FIELDS = [
  ["views", "Lượt xem"],
  ["likes", "Thích"],
  ["comments", "Bình luận"],
  ["shares", "Chia sẻ"],
  ["saves", "Lưu"],
] as const;

const EMPTY: MetricsFormValues = { views: "", likes: "", comments: "", shares: "", saves: "" };

/** Nhập tay số đang thấy trên TikTok. Ô luôn trống lúc đầu để không lưu nhầm số cũ thành số mới. */
export function MetricsForm({ id }: { id: string }) {
  const uid = useId();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MetricsFormValues>({ defaultValues: EMPTY });
  const save = useSaveForm(
    { handleSubmit, setError },
    { action: (values) => addVideoMetrics(id, values), saved: "Đã lưu số liệu", path: "/videos" },
  );

  return (
    <form onSubmit={save(() => reset(EMPTY))} noValidate className="grid grid-cols-3 items-start gap-4 px-6 pb-4">
      {FIELDS.map(([name, label]) => (
        <Field key={name} data-invalid={!!errors[name]}>
          <FieldLabel htmlFor={`${uid}-${name}`}>{name === "saves" ? `${label} (nếu có)` : label}</FieldLabel>
          <Input
            id={`${uid}-${name}`}
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={!!errors[name]}
            aria-describedby={errors[name] ? `${uid}-${name}-error` : undefined}
            className="tabular-nums"
            {...register(name, { validate: fieldRule(MetricsInput.shape[name]) })}
          />
          <FieldError id={`${uid}-${name}-error`}>{errors[name]?.message}</FieldError>
        </Field>
      ))}
      <Button type="submit" variant="outline" disabled={isSubmitting} className="mt-5">
        {isSubmitting && <Loader2Icon className="animate-spin" aria-hidden />}
        {isSubmitting ? "Đang lưu số liệu" : "Lưu số liệu"}
      </Button>
    </form>
  );
}
