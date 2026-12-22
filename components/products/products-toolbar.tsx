"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PRODUCT_STATUSES } from "@/lib/schemas";
import { ALL, SORT_ITEMS, SORT_OPTIONS, STATUS_META } from "./meta";
import { QuickAddButton } from "./product-dialogs";

export type Filters = { q: string; status: string; category: string; sort: string };

export function ProductsToolbar({
  filters,
  categories,
}: {
  filters: Filters;
  categories: string[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Trạng thái lọc nằm hoàn toàn trên URL; server đọc lại và lọc ở DB.
  const update = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
    const p = new URLSearchParams();
    if (next.q) p.set("q", next.q);
    if (next.status !== ALL) p.set("status", next.status);
    if (next.category !== ALL) p.set("category", next.category);
    if (next.sort !== "updated") p.set("sort", next.sort);
    const qs = p.toString();
    startTransition(() => router.replace(qs ? `/products?${qs}` : "/products", { scroll: false }));
  };

  const categoryItems = { [ALL]: "Tất cả category", ...Object.fromEntries(categories.map((c) => [c, c])) };

  return (
    <div className={`mb-4 flex flex-col gap-3 ${pending ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-64">
          <SearchIcon className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Tìm theo tên…"
            aria-label="Tìm theo tên"
            defaultValue={filters.q}
            onChange={(e) => {
              clearTimeout(timer.current);
              const q = e.target.value.trim();
              timer.current = setTimeout(() => update({ q }), 300);
            }}
          />
        </div>
        <Select
          value={filters.category}
          items={categoryItems}
          onValueChange={(v) => v && update({ category: v })}
        >
          <SelectTrigger aria-label="Lọc theo category" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {Object.entries(categoryItems).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filters.sort} items={SORT_ITEMS} onValueChange={(v) => v && update({ sort: v })}>
          <SelectTrigger aria-label="Sắp xếp" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {SORT_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ml-auto">
          <QuickAddButton />
        </div>
      </div>

      <Tabs value={filters.status} onValueChange={(v) => update({ status: String(v) })}>
        <TabsList>
          <TabsTrigger value={ALL}>Tất cả</TabsTrigger>
          {PRODUCT_STATUSES.map((s) => (
            <TabsTrigger key={s} value={s}>
              {STATUS_META[s].label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
}
