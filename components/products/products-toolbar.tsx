"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ALL, STATUS_ITEMS } from "./meta";

export type Filters = { q: string; status: string; category: string; sort: string };

const hrefOf = (f: Filters) => {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.status !== ALL) p.set("status", f.status);
  if (f.category !== ALL) p.set("category", f.category);
  if (f.sort !== "updated") p.set("sort", f.sort);
  const qs = p.toString();
  return qs ? `/products?${qs}` : "/products";
};

function FilterSelect({
  label,
  className,
  value,
  items,
  onChange,
}: {
  label: string;
  className: string;
  value: string;
  items: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} items={items} onValueChange={(v) => v && onChange(v)}>
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {Object.entries(items).map(([v, text]) => (
          <SelectItem key={v} value={v}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function ProductsToolbar({ filters, categories }: { filters: Filters; categories: string[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const search = useRef<HTMLInputElement>(null);

  // Lọc bị xóa từ nơi khác (nút ở khối trống) thì ô tìm cũng phải trống theo.
  useEffect(() => {
    if (!filters.q && search.current && document.activeElement !== search.current) search.current.value = "";
  }, [filters.q]);

  // Trạng thái lọc nằm hoàn toàn trên URL; server đọc lại và lọc ở DB.
  const update = (patch: Partial<Filters>) =>
    startTransition(() => router.replace(hrefOf({ ...filters, ...patch }), { scroll: false }));

  const filtered = filters.q !== "" || filters.status !== ALL || filters.category !== ALL;

  return (
    <div aria-busy={pending} className="flex h-12 shrink-0 items-center gap-2 border-b bg-card px-6">
      <Input
        ref={search}
        className="w-[220px]"
        placeholder="Tìm theo tên"
        aria-label="Tìm theo tên"
        defaultValue={filters.q}
        onChange={(e) => {
          clearTimeout(timer.current);
          const q = e.target.value.trim();
          timer.current = setTimeout(() => update({ q }), 300);
        }}
      />
      <FilterSelect
        label="Lọc theo trạng thái"
        className="w-[140px]"
        value={filters.status}
        items={{ [ALL]: "Mọi trạng thái", ...STATUS_ITEMS }}
        onChange={(status) => update({ status })}
      />
      <FilterSelect
        label="Lọc theo danh mục"
        className="w-[140px]"
        value={filters.category}
        items={{ [ALL]: "Mọi danh mục", ...Object.fromEntries(categories.map((c) => [c, c])) }}
        onChange={(category) => update({ category })}
      />
      {filtered && (
        <Button
          variant="ghost"
          onClick={() => {
            clearTimeout(timer.current);
            if (search.current) search.current.value = "";
            update({ q: "", status: ALL, category: ALL });
          }}
        >
          Xóa bộ lọc
        </Button>
      )}
    </div>
  );
}
