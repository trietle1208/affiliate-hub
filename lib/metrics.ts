/** Số liệu mới nhất của một video; null khi chưa nhập lần nào. */
export type VideoCounts = Record<"views" | "likes" | "comments" | "shares", number | null>;

/** Tỉ lệ tương tác (%), 2 chữ số. Chưa có số liệu hoặc 0 lượt xem thì không tính được. */
export function engagementRate({ views, likes, comments, shares }: VideoCounts) {
  if (!views) return null;
  return Math.round((((likes ?? 0) + (comments ?? 0) + (shares ?? 0)) * 10_000) / views) / 100;
}
