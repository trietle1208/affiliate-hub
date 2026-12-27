/** Phím tắt không chạy khi đang gõ, hoặc khi một menu hay hộp thoại đang mở. */
export function shortcutBlocked(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return true;
  if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable=true]")) return true;
  // Menu đã đóng vẫn có thể còn trong DOM ở dạng ẩn.
  return [...document.querySelectorAll("[role=dialog], [role=listbox], [role=menu]")].some((el) => el.checkVisibility());
}
