"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon } from "lucide-react";
import { ListToolbar } from "@/components/list-toolbar";
import { Button } from "@/components/ui/button";
import { STAGE_LABELS } from "@/lib/ideas";
import { cn } from "@/lib/utils";
import { ideasHref, LAYOUT_COOKIE, type IdeasLayout, type IdeasView } from "./meta";

const LAYOUTS: { value: IdeasLayout; label: string }[] = [
  { value: "table", label: "Bảng" },
  { value: "kanban", label: "Kanban" },
];

function remember(layout: IdeasLayout) {
  document.cookie = `${LAYOUT_COOKIE}=${layout}; path=/; max-age=31536000; samesite=lax`;
}

function LayoutSwitch({ layout }: { layout: IdeasLayout }) {
  const router = useRouter();
  const [current, setCurrent] = useOptimistic(layout);
  const [, startTransition] = useTransition();

  const choose = (next: IdeasLayout) => {
    remember(next);
    startTransition(() => {
      setCurrent(next);
      router.refresh();
    });
  };

  return (
    <div role="group" aria-label="Kiểu xem" className="flex gap-1">
      {LAYOUTS.map(({ value, label }) => (
        <Button
          key={value}
          size="sm"
          variant="outline"
          aria-pressed={current === value}
          onClick={() => choose(value)}
          className={cn(
            current === value && "border-ring bg-accent font-semibold text-accent-foreground hover:bg-accent",
          )}
        >
          {current === value && <CheckIcon />}
          {label}
        </Button>
      ))}
    </div>
  );
}

export function IdeasToolbar({
  view,
  layout,
  products,
}: {
  view: IdeasView;
  layout: IdeasLayout;
  /** Tên sản phẩm theo id. */
  products: Record<string, string>;
}) {
  return (
    <ListToolbar
      view={view}
      href={ideasHref}
      searchLabel="Tìm theo tên"
      selects={[
        { key: "stage", label: "Lọc theo giai đoạn", all: "Mọi giai đoạn", items: STAGE_LABELS },
        { key: "product", label: "Lọc theo sản phẩm", all: "Mọi sản phẩm", items: products },
        { key: "dropped", label: "Ý tưởng đã bỏ", all: "Ẩn đã bỏ", items: { "1": "Hiện đã bỏ" } },
      ]}
    >
      <LayoutSwitch layout={layout} />
    </ListToolbar>
  );
}
