export { cn } from "cn"

/** Một giá trị của searchParams; tham số lặp lại thì lấy cái đầu. */
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""

/** Mẫu cho `ilike`. Escape ký tự đặc biệt để "100%" tìm đúng chuỗi đó. */
export const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`

/** 179000 → "179.000đ" (VND không có phần lẻ). */
export function formatVND(value: number | string | null) {
  if (value === null) return "—"
  return new Intl.NumberFormat("vi-VN").format(Math.round(Number(value))) + "đ"
}

/** "12.500" → "12,5"; số nguyên có dấu chấm hàng nghìn. */
export function formatDecimal(value: string | null) {
  return value === null ? "—" : Number(value).toLocaleString("vi-VN");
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
