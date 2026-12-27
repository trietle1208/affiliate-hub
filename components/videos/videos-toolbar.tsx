"use client";

import { categoryFilter, ListToolbar } from "@/components/list-toolbar";
import { CONTENT_TYPES } from "@/lib/schemas";
import { videosHref, type VideosView } from "./meta";

export function VideosToolbar({ view, categories }: { view: VideosView; categories: string[] }) {
  return (
    <ListToolbar
      view={view}
      hrefFor={videosHref}
      searchLabel="Tìm tiêu đề, người đăng"
      filters={[
        categoryFilter(categories),
        { key: "type", label: "Lọc theo loại nội dung", allLabel: "Mọi loại", items: CONTENT_TYPES },
      ]}
    />
  );
}
