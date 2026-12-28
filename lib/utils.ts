export { cn } from "cn"

/** 179000 → "179.000đ" (VND không có phần lẻ). */
export function formatVND(value: number | string | null) {
  if (value === null) return "—"
  return new Intl.NumberFormat("vi-VN").format(Math.round(Number(value))) + "đ"
}

/** "12.500" → "12,5"; số nguyên có dấu chấm hàng nghìn. */
export function formatDecimal(value: number | string | null) {
  return value === null ? "—" : Number(value).toLocaleString("vi-VN");
}

/** 7.61 → "7,61%" */
export function formatPercent(value: number | string | null) {
  return value === null ? "—" : `${formatDecimal(value)}%`;
}

/** Số lớn trong bảng: 412000 → "412K", 1250000 → "1,25M". */
export function formatCompact(value: number | null) {
  if (value === null || value < 1000) return formatDecimal(value);
  const thousands = Math.round(value / 10) / 100;
  if (thousands < 1000) return `${formatDecimal(thousands)}K`;
  return `${formatDecimal(Math.round(value / 10_000) / 100)}M`;
}

/** Mẫu cho `ilike`: tìm đúng chuỗi người dùng gõ, kể cả khi có % hoặc _. */
export function likePattern(q: string) {
  return `%${q.replace(/[\\%_]/g, "\\$&")}%`;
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
