"use client";

import { ListToolbar } from "@/components/list-toolbar";
import { HOOK_TYPE_LABELS } from "@/lib/schemas";
import { hooksHref, type HooksView } from "./meta";

export function HooksToolbar({ view, categories }: { view: HooksView; categories: string[] }) {
  return (
    <ListToolbar
      view={view}
      href={hooksHref}
      searchLabel="Tìm câu Hook, dùng khi"
      selects={[
        { key: "type", label: "Lọc theo loại Hook", all: "Mọi loại", items: HOOK_TYPE_LABELS },
        {
          key: "category",
          label: "Lọc theo danh mục",
          all: "Mọi danh mục",
          items: Object.fromEntries(categories.map((c) => [c, c])),
        },
        { key: "favorite", label: "Lọc theo yêu thích", all: "Mọi Hook", items: { "1": "Yêu thích" } },
      ]}
    />
  );
}
