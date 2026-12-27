"use client";

import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { toast } from "sonner";
import { saveCriteria } from "@/app/settings/actions";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CriterionInput, fieldRule, type CriterionFormValues } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { SaveRow } from "./save-row";

const { name: nameSchema, weight: weightSchema } = CriterionInput.shape;
const checkboxClass =
  "block size-4 cursor-pointer accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export function CriteriaForm({ initial }: { initial: CriterionFormValues[] }) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({ defaultValues: { rows: initial } });
  // keyName: mặc định useFieldArray ghi đè chính trường `id`.
  const { fields, move } = useFieldArray({ control, name: "rows", keyName: "key" });
  const rows = useWatch({ control, name: "rows" });

  const weights = rows.filter((r) => r.is_active).map((r) => weightSchema.safeParse(r.weight).data ?? 0);
  const sum = Math.round(weights.reduce((a, b) => a + b, 0) * 100) / 100;

  const submit = handleSubmit(async (values) => {
    try {
      const r = await saveCriteria(values.rows);
      if (!r.ok) return void toast.error(r.message);
      reset(values);
      toast.success("Đã lưu tiêu chí");
    } catch {
      toast.error("Chưa lưu được tiêu chí, thử lại sau");
    }
  });

  return (
    <form onSubmit={submit} noValidate className="grid max-w-[720px] gap-4">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent [&_th]:bg-card [&_th]:first:pl-0">
            <TableHead>Thứ tự</TableHead>
            <TableHead className="w-full">Tên</TableHead>
            <TableHead className="text-right">Trọng số</TableHead>
            <TableHead>Đảo ngược</TableHead>
            <TableHead>Đang dùng</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {fields.map((f, i) => {
            const label = rows[i]?.name || `tiêu chí ${i + 1}`;
            const rowErrors = errors.rows?.[i];
            // aria-disabled thay cho disabled: tới đầu hoặc cuối danh sách thì nút không bị mất focus.
            const arrow = (text: string, to: number, Icon: typeof ArrowUpIcon) => {
              const blocked = to < 0 || to >= fields.length;
              return (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${text} ${label}`}
                  title={text}
                  aria-disabled={blocked}
                  className={cn(blocked && "opacity-50")}
                  onClick={() => !blocked && move(i, to)}
                >
                  <Icon />
                </Button>
              );
            };
            return (
              <TableRow key={f.key} className="hover:bg-transparent [&_td]:py-1 [&_td]:align-top [&_td]:first:pl-0">
                <TableCell>
                  <div className="flex">
                    {arrow("Đưa lên", i - 1, ArrowUpIcon)}
                    {arrow("Đưa xuống", i + 1, ArrowDownIcon)}
                  </div>
                </TableCell>
                <TableCell>
                  <Input
                    aria-label={`Tên tiêu chí ${i + 1}`}
                    aria-invalid={!!rowErrors?.name}
                    className="h-7"
                    {...register(`rows.${i}.name`, { validate: fieldRule(nameSchema) })}
                  />
                  <FieldError>{rowErrors?.name?.message}</FieldError>
                </TableCell>
                <TableCell>
                  <Input
                    aria-label={`Trọng số ${label}`}
                    aria-invalid={!!rowErrors?.weight}
                    inputMode="decimal"
                    autoComplete="off"
                    className="h-7 w-24 text-right tabular-nums"
                    {...register(`rows.${i}.weight`, { validate: fieldRule(weightSchema) })}
                  />
                  <FieldError>{rowErrors?.weight?.message}</FieldError>
                </TableCell>
                <TableCell>
                  <input
                    type="checkbox"
                    aria-label={`Đảo ngược ${label}`}
                    className={cn(checkboxClass, "my-1.5")}
                    {...register(`rows.${i}.inverted`)}
                  />
                </TableCell>
                <TableCell>
                  <input
                    type="checkbox"
                    aria-label={`Đang dùng ${label}`}
                    className={cn(checkboxClass, "my-1.5")}
                    {...register(`rows.${i}.is_active`)}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <p role="status" className={cn("w-fit", sum !== 100 && "rounded-md bg-tone-warning-bg px-2 py-1 text-tone-warning-fg")}>
        Tổng trọng số đang dùng: <span className="font-semibold tabular-nums">{sum.toLocaleString("vi-VN")}</span>
        {sum !== 100 && ", khác 100. Vẫn lưu được, app tự quy về tỉ lệ khi tính điểm."}
      </p>
      <SaveRow label="Lưu tiêu chí" dirty={isDirty} saving={isSubmitting} />
    </form>
  );
}
