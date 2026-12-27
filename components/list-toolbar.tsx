"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ALL } from "@/components/products/meta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type ToolbarFilter = {
  /** Tên tham số trong view. */
  key: string;
  label: string;
  /** {giá trị: nhãn}, chưa gồm mục "không lọc". */
  items: Record<string, string>;
  allLabel: string;
};

/** Hàng bộ lọc của một danh sách: ô tìm, các ô chọn, nút xóa bộ lọc. */
export function ListToolbar<V extends { q: string }>({
  view,
  hrefFor,
  searchLabel,
  filters,
}: {
  view: V;
  hrefFor: (view: V) => string;
  searchLabel: string;
  filters: ToolbarFilter[];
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

  // Trạng thái lọc nằm hoàn toàn trên URL; server đọc lại và lọc ở DB.
  const update = (patch: Record<string, string>) =>
    startTransition(() => router.replace(hrefFor({ ...latest.current, ...patch }), { scroll: false }));

  const valueOf = (key: string) => String(view[key as keyof V]);
  const filtered = view.q !== "" || filters.some((f) => valueOf(f.key) !== ALL);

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
      {filters.map(({ key, label, items, allLabel }) => {
        const all: Record<string, string> = { [ALL]: allLabel, ...items };
        return (
          <Select key={key} value={valueOf(key)} items={all} onValueChange={(v) => v && update({ [key]: v })}>
            <SelectTrigger aria-label={label} className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {Object.entries(all).map(([v, text]) => (
                <SelectItem key={v} value={v}>
                  {text}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      })}
      {filtered && (
        <Button
          variant="ghost"
          onClick={() => {
            clearTimeout(timer.current);
            if (search.current) search.current.value = "";
            update({ q: "", ...Object.fromEntries(filters.map((f) => [f.key, ALL])) });
          }}
        >
          Xóa bộ lọc
        </Button>
      )}
    </div>
  );
}

/** Danh mục lấy từ DB thành `items` của ô chọn. */
export const categoryFilter = (categories: string[]): ToolbarFilter => ({
  key: "category",
  label: "Lọc theo danh mục",
  allLabel: "Mọi danh mục",
  items: Object.fromEntries(categories.map((c) => [c, c])),
});
