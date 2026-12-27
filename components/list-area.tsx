"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { shortcutBlocked } from "@/lib/shortcuts";

/**
 * Vùng danh sách tự cuộn, nằm cạnh SidePanel. Mỗi dòng <tr> cần một link có `data-row-link`,
 * dòng đang mở thì link đó có `aria-current`. Chọn dòng bằng ↑ ↓ là đưa focus vào link,
 * nên Enter mở dòng theo cách có sẵn của trình duyệt.
 */
export function ListArea({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  // F5 khi đang mở một dòng ở cuối danh sách: cuộn tới dòng đó.
  useEffect(() => {
    root.current?.querySelector("[data-row-link][aria-current]")?.closest("tr")?.scrollIntoView({ block: "nearest" });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || shortcutBlocked(e)) return;
      const active = document.activeElement;
      if (active?.closest("[role=combobox]")) return; // ↑ ↓ mở menu của ô chọn
      const links = [...(root.current?.querySelectorAll<HTMLElement>("[data-row-link]") ?? [])];
      if (links.length === 0) return;
      e.preventDefault();

      const focused = links.findIndex((l) => l.closest("tr")?.contains(active));
      const from = focused >= 0 ? focused : links.findIndex((l) => l.hasAttribute("aria-current"));
      const to = from < 0 ? 0 : Math.min(Math.max(from + (e.key === "ArrowDown" ? 1 : -1), 0), links.length - 1);
      links[to].focus({ preventScroll: true });
      links[to].closest("tr")?.scrollIntoView({ block: "nearest" });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Bấm chỗ nào trên dòng cũng mở, trừ nút và ô nhập trong dòng.
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const el = e.target as HTMLElement;
    // Sự kiện từ hộp thoại (portal) cũng nổi lên đây dù nằm ngoài danh sách.
    if (!e.currentTarget.contains(el) || el.closest("a, button, input, [role=combobox], [role=alert]")) return;
    if (window.getSelection()?.toString()) return; // đang bôi đen để copy
    el.closest("tr")?.querySelector<HTMLElement>("[data-row-link]")?.click();
  };

  return (
    <div
      ref={root}
      onClick={onClick}
      className="relative min-w-0 flex-1 overflow-y-auto *:data-[slot=table-container]:h-full [&_tbody_tr]:scroll-mt-8 [&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:shadow-[inset_0_-1px_0_var(--border)]"
    >
      {children}
    </div>
  );
}
