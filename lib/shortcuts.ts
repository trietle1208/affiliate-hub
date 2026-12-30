/** Menu đã đóng vẫn có thể còn trong DOM ở dạng ẩn. */
function overlayOpen() {
  return [...document.querySelectorAll("[role=dialog], [role=listbox], [role=menu]")].some((el) => el.checkVisibility());
}

/** Phím tắt không chạy khi đang gõ, hoặc khi một menu hay hộp thoại đang mở. */
export function shortcutBlocked(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return true;
  if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable=true]")) return true;
  return overlayOpen();
}

/**
 * Ctrl K (Cmd K trên máy Mac), chạy cả khi đang gõ. Luôn chặn việc mặc định của trình duyệt,
 * kể cả khi trả về false vì đang có menu hay hộp thoại mở.
 */
export function searchShortcut(e: KeyboardEvent) {
  if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return false;
  e.preventDefault();
  return !e.repeat && !overlayOpen();
}
