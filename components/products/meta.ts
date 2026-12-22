import type { ProductStatus } from "@/lib/schemas";

// Giá trị "không lọc" của status/category trong UI (không bao giờ nằm trên URL).
export const ALL = "__all__";

export const STATUS_META: Record<ProductStatus, { label: string; className: string }> = {
  inbox: { label: "Inbox", className: "border-slate-200 bg-slate-50 text-slate-700" },
  researching: { label: "Researching", className: "border-blue-200 bg-blue-50 text-blue-700" },
  testing: { label: "Testing", className: "border-amber-200 bg-amber-50 text-amber-800" },
  active: { label: "Active", className: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  rejected: { label: "Rejected", className: "border-rose-200 bg-rose-50 text-rose-700" },
};

// Dạng {value: nhãn} mà prop `items` của Select hiểu.
export const STATUS_ITEMS = Object.fromEntries(
  Object.entries(STATUS_META).map(([k, v]) => [k, v.label]),
);

export const SORT_OPTIONS = [
  { value: "updated", label: "Mới cập nhật" },
  { value: "score", label: "Điểm cao nhất" },
  { value: "commission", label: "% hoa hồng cao nhất" },
  { value: "price_asc", label: "Giá thấp → cao" },
  { value: "price_desc", label: "Giá cao → thấp" },
] as const;
export type ProductSort = (typeof SORT_OPTIONS)[number]["value"];

export const SORT_ITEMS = Object.fromEntries(SORT_OPTIONS.map((o) => [o.value, o.label]));
