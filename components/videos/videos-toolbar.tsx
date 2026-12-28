"use client";

import { ListToolbar } from "@/components/list-toolbar";
import { CONTENT_TYPE_LABELS, HOOK_TYPE_LABELS } from "@/lib/schemas";
import { videosHref, type VideosView } from "./meta";

export function VideosToolbar({ view, categories }: { view: VideosView; categories: string[] }) {
  return (
    <ListToolbar
      view={view}
      href={videosHref}
      searchLabel="Tìm tiêu đề, người đăng"
      selects={[
        {
          key: "category",
          label: "Lọc theo danh mục",
          all: "Mọi danh mục",
          items: Object.fromEntries(categories.map((c) => [c, c])),
        },
        { key: "type", label: "Lọc theo loại nội dung", all: "Mọi loại", items: CONTENT_TYPE_LABELS },
        { key: "hook", label: "Lọc theo loại Hook", all: "Mọi loại Hook", items: HOOK_TYPE_LABELS },
        {
          key: "analyzed",
          label: "Lọc theo phân tích",
          all: "Mọi phân tích",
          items: { yes: "Đã phân tích", no: "Chưa phân tích" },
        },
      ]}
    />
  );
}
