"use client";

import { ListToolbar } from "@/components/list-toolbar";
import { productsHref, STATUS_ITEMS, type ProductsView } from "./meta";

export function ProductsToolbar({ filters, categories }: { filters: ProductsView; categories: string[] }) {
  return (
    <ListToolbar
      view={filters}
      href={productsHref}
      searchLabel="Tìm theo tên"
      selects={[
        { key: "status", label: "Lọc theo trạng thái", all: "Mọi trạng thái", items: STATUS_ITEMS },
        {
          key: "category",
          label: "Lọc theo danh mục",
          all: "Mọi danh mục",
          items: Object.fromEntries(categories.map((c) => [c, c])),
        },
      ]}
    />
  );
}
