"use client";

import { categoryFilter, ListToolbar } from "@/components/list-toolbar";
import { productsHref, STATUS_ITEMS, type ProductsView } from "./meta";

export function ProductsToolbar({ filters, categories }: { filters: ProductsView; categories: string[] }) {
  return (
    <ListToolbar
      view={filters}
      hrefFor={productsHref}
      searchLabel="Tìm theo tên"
      filters={[
        { key: "status", label: "Lọc theo trạng thái", allLabel: "Mọi trạng thái", items: STATUS_ITEMS },
        categoryFilter(categories),
      ]}
    />
  );
}
