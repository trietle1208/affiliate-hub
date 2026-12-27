"use client";

import { useId, type ComponentProps } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { ActionResult } from "@/app/products/actions";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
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
  full = false,
  submitLabel,
  action,
  onClose,
}: {
  defaultValues?: ProductFormValues;
  full?: boolean;
  submitLabel: string;
  action: (values: ProductFormValues) => Promise<ActionResult>;
  onClose: () => void;
}) {
  const uid = useId();
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({ defaultValues });

  const submit = handleSubmit(async (values) => {
    let res: ActionResult;
    try {
      res = await action(values);
    } catch {
      toast.error("Không lưu được, thử lại sau");
      return;
    }
    if (!res.ok) {
      for (const [name, message] of Object.entries(res.errors ?? {})) {
        setError(name as keyof ProductFormValues, { message });
      }
      toast.error(res.message);
      return;
    }
    toast.success("Đã lưu sản phẩm");
    onClose();
  });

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
  const num = { type: "number", step: "any", inputMode: "decimal" } as const;
  const cols = full ? "sm:grid-cols-3" : "sm:grid-cols-2";
  const wide = full ? "sm:col-span-3" : "sm:col-span-2";
  const section = (title: string) => (
    <h3 className={`${wide} border-b pb-1.5 text-base leading-5 font-semibold not-first:mt-2`}>{title}</h3>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <div className={`grid gap-4 ${cols}`}>
        {full && section("Thông tin chung")}
        <div className={wide}>{field("name", "Tên sản phẩm *", { autoFocus: true })}</div>
        <div className={wide}>{field("product_url", "Link sản phẩm", { placeholder: "https://…" })}</div>
        {!full && (
          <>
            {field("sale_price", "Giá bán (đ)", num)}
            {field("commission_rate", "% hoa hồng", num)}
          </>
        )}
        <div className={full ? undefined : wide}>
          {field("category", "Danh mục", { list: "product-categories", autoComplete: "off" })}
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
            {field("sold_count", "Đã bán", { ...num, step: 1 })}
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

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Đang lưu…" : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
