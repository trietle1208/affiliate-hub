"use client";

import { useId, type ComponentProps } from "react";
import { Controller, useForm } from "react-hook-form";
import type { ActionResult } from "@/app/products/actions";
import { SaveFormFooter, useSaveForm } from "@/components/save-form";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PRODUCT_STATUSES, type ProductFormValues } from "@/lib/schemas";
import { STATUS_ITEMS, STATUS_META } from "./meta";

type TextName = Exclude<keyof ProductFormValues, "status">;

export const textareaClass =
  "min-h-20 w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-sm placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring aria-invalid:border-destructive";

/** `full` = mọi trường của products (trừ score, image_path); mặc định là form thêm nhanh. */
export function ProductForm({
  defaultValues,
  values,
  full = false,
  autoFocus = true,
  submitLabel,
  action,
  onClose,
  onSaveMore,
}: {
  defaultValues?: ProductFormValues;
  /** Giá trị điền sẵn còn thay đổi khi form đang mở; ô người dùng đã sửa thì giữ nguyên. */
  values?: ProductFormValues;
  full?: boolean;
  autoFocus?: boolean;
  submitLabel: string;
  action: (values: ProductFormValues) => Promise<ActionResult>;
  onClose: () => void;
  onSaveMore?: () => void;
}) {
  const uid = useId();
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({ defaultValues, values, resetOptions: { keepDirtyValues: true } });
  const save = useSaveForm({ handleSubmit, setError }, { action, saved: "Đã lưu sản phẩm", path: "/products?id=" });

  const field = (name: TextName, label: string, props: ComponentProps<typeof Input> = {}) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={`${uid}-${name}`}>{label}</FieldLabel>
      <Input
        id={`${uid}-${name}`}
        aria-invalid={!!errors[name]}
        {...register(name)}
        {...props}
      />
      <FieldError>{errors[name]?.message}</FieldError>
    </Field>
  );
  // Không dùng type="number": gõ "1.250.000" thì trình duyệt trả về chuỗi rỗng và giá trị bị mất.
  const num = { inputMode: "decimal", autoComplete: "off" } as const;
  const cols = full ? "sm:grid-cols-3" : "sm:grid-cols-2";
  const wide = full ? "sm:col-span-3" : "sm:col-span-2";
  const section = (title: string) => (
    <h3 className={`${wide} border-b pb-1.5 text-base leading-5 font-semibold not-first:mt-2`}>{title}</h3>
  );

  return (
    <form onSubmit={save(onClose)} noValidate className="grid gap-4">
      <div className={`grid gap-4 ${cols}`}>
        {full && section("Thông tin chung")}
        <div className={wide}>{field("name", "Tên sản phẩm *", { autoFocus })}</div>
        <div className={wide}>{field("product_url", "Link sản phẩm", { placeholder: "https://…" })}</div>
        {!full && (
          <>
            {field("sale_price", "Giá bán (đ)", num)}
            {field("commission_rate", "% hoa hồng", num)}
          </>
        )}
        <div className={full ? undefined : wide}>
          {field("category", "Danh mục", { list: "categories", autoComplete: "off" })}
        </div>

        {full && (
          <>
            {field("shop_name", "Tên shop")}
            {field("tiktok_product_id", "Mã sản phẩm TikTok")}
            {section("Giá và hoa hồng")}
            {field("sale_price", "Giá bán (đ)", num)}
            {field("original_price", "Giá gốc (đ)", num)}
            {field("commission_rate", "% hoa hồng", num)}
            {section("Đánh giá và trạng thái")}
            {field("rating", "Đánh giá (0–5)", num)}
            {field("sold_count", "Đã bán", num)}
            <Field data-invalid={!!errors.status}>
              <FieldLabel htmlFor={`${uid}-status`}>Trạng thái</FieldLabel>
              <Controller
                control={control}
                name="status"
                render={({ field: f }) => (
                  <Select value={f.value ?? "new"} onValueChange={(v) => f.onChange(v)} items={STATUS_ITEMS}>
                    <SelectTrigger id={`${uid}-status`} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRODUCT_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {STATUS_META[s].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError>{errors.status?.message}</FieldError>
            </Field>
            <Field className={wide} data-invalid={!!errors.notes}>
              <FieldLabel htmlFor={`${uid}-notes`}>Ghi chú</FieldLabel>
              <textarea id={`${uid}-notes`} className={textareaClass} {...register("notes")} />
              <FieldError>{errors.notes?.message}</FieldError>
            </Field>
          </>
        )}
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
