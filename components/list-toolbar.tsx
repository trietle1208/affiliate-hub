"use client";

import { useEffect, useRef, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ALL } from "@/components/products/meta";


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

/** Hàng bộ lọc: ô tìm và các ô chọn. Trạng thái lọc nằm hoàn toàn trên URL; server đọc lại và lọc ở DB. */
export function ListToolbar<V extends { q: string }>({
  view,
  href,
  searchLabel,
  selects,
  children,
}: {
  view: V;
  href: (view: V) => string;
  searchLabel: string;
  selects: { key: Exclude<keyof V & string, "q">; label: string; all: string; items: Record<string, string> }[];
  /** Phần ở mép phải, ví dụ nút đổi kiểu xem. */
  children?: ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const search = useRef<HTMLInputElement>(null);

  // Lọc bị xóa từ nơi khác (nút ở khối trống) thì ô tìm cũng phải trống theo.
  useEffect(() => {
    if (!view.q && search.current && document.activeElement !== search.current) search.current.value = "";
  }, [view.q]);

  // Ô tìm chờ 300ms mới lọc; trong lúc đó dòng đang mở có thể đã đổi, nên luôn đọc giá trị mới nhất.
  const latest = useRef(view);
  useEffect(() => {
    latest.current = view;
  }, [view]);

  const update = (patch: Record<string, string>) =>
    startTransition(() => router.replace(href({ ...latest.current, ...patch }), { scroll: false }));

  const filtered = view.q !== "" || selects.some(({ key }) => view[key] !== ALL);

  return (
    <div aria-busy={pending} className="flex h-12 shrink-0 items-center gap-2 border-b bg-card px-6">
      <Input
        ref={search}
        className="w-[220px]"
        placeholder={searchLabel}
        aria-label={searchLabel}
        defaultValue={view.q}
        onChange={(e) => {
          clearTimeout(timer.current);
          const q = e.target.value.trim();
          timer.current = setTimeout(() => update({ q }), 300);
        }}
      />
      {selects.map(({ key, label, all, items }) => (
        <FilterSelect
          key={key}
          label={label}
          className="w-[140px]"
          value={String(view[key])}
          items={{ [ALL]: all, ...items }}
          onChange={(value) => update({ [key]: value })}
        />
      ))}
      {filtered && (
        <Button
          variant="ghost"
          onClick={() => {
            clearTimeout(timer.current);
            if (search.current) search.current.value = "";
            update({ q: "", ...Object.fromEntries(selects.map(({ key }) => [key, ALL])) });
          }}
        >
          Xóa bộ lọc
        </Button>
      )}
      {children && <div className="ml-auto flex items-center gap-2">{children}</div>}
    </div>
  );
}
