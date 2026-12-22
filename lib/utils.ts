export { cn } from "cn"

/** 179000 → "179.000đ" (VND không có phần lẻ). */
export function formatVND(value: number | string | null) {
  if (value === null) return "—"
  return new Intl.NumberFormat("vi-VN").format(Math.round(Number(value))) + "đ"
}
