"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { updateProductField } from "@/app/products/actions";
import { badgeVariants } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { PRODUCT_STATUSES, type ProductStatus } from "@/lib/schemas";
import { STATUS_ITEMS, STATUS_META } from "./meta";

export function StatusSelect({ id, status }: { id: string; status: ProductStatus }) {
  const [value, setValue] = useOptimistic(status);
  const [, startTransition] = useTransition();

  const change = (next: ProductStatus) =>
    startTransition(async () => {
      setValue(next);
      try {
        const r = await updateProductField(id, "status", next);
        if (r.ok) toast.success(`Đã chuyển sang ${STATUS_META[next].label}`);
        else toast.error(r.message);
      } catch {
        toast.error("Không đổi được trạng thái, thử lại sau");
      }
    });

  return (
    <Select
      value={value}
      items={STATUS_ITEMS}
      onValueChange={(v) => v && change(v as ProductStatus)}
    >
      <SelectTrigger
        size="sm"
        aria-label={`Đổi trạng thái, đang là ${STATUS_META[value].label}`}
        className={cn(
          badgeVariants({ variant: STATUS_META[value].tone }),
          "gap-1 border-0 data-[size=sm]:h-5 hover:bg-[color-mix(in_oklch,currentColor_12%,var(--card))] [&_svg]:text-current",
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {PRODUCT_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {STATUS_META[s].label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
