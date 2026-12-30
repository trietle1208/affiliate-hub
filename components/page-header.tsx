import type { ReactNode } from "react";
import { SearchButton } from "@/components/search";

/** Đầu trang cao 52px: tên trang, số lượng, rồi ô tìm và nút hành động ở bên phải. */
export function PageHeader({ title, count, children }: { title: string; count?: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex h-[52px] shrink-0 items-center gap-3 border-b bg-card px-6">
      <h1 className="truncate text-xl font-semibold">{title}</h1>
      {count !== undefined && <span className="text-muted-foreground tabular-nums">{count}</span>}
      <div className="ml-auto flex items-center gap-2">
        <SearchButton />
        {children}
      </div>
    </header>
  );
}
