export { cn } from "cn"

/** 179000 → "179.000đ" (VND không có phần lẻ). */
export function formatVND(value: number | string | null) {
  if (value === null) return "—"
  return new Intl.NumberFormat("vi-VN").format(Math.round(Number(value))) + "đ"
}

const dateFormat = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" });

/** 27/12/2026 */
export function formatDate(value: Date) {
  return dateFormat.format(value);
}

/** 27/12/2026, 18:02 */
export function formatDateTime(value: Date) {
  return `${dateFormat.format(value)}, ${timeFormat.format(value)}`;
}
