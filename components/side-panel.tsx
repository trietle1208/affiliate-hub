"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronDownIcon, XIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { shortcutBlocked } from "@/lib/shortcuts";
import { cn } from "@/lib/utils";

/**
 * Bảng bên phải 500px, đặt cạnh danh sách trong một hàng flex nên đẩy danh sách chứ không che.
 * Đóng bằng nút X hoặc Esc: cả hai đi tới `closeHref`, focus quay về dòng đang mở.
 */
export function SidePanel({
  label,
  closeHref,
  title,
  header,
  children,
}: {
  label: string;
  closeHref: string;
  title: ReactNode;
  /** Phần cố định dưới tên, không cuộn. */
  header?: ReactNode;
  children: ReactNode;
}) {
  const close = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !shortcutBlocked(e)) close.current?.click();
    };
    // Bắt ở pha capture để đọc trạng thái trước khi menu tự đóng; có extension Chrome còn gọi preventDefault cho mọi phím Esc.
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);

  return (
    <aside
      aria-label={label}
      className="flex w-[500px] shrink-0 flex-col border-l bg-card duration-150 animate-in fade-in-0"
    >
      <div className="flex shrink-0 flex-col gap-4 border-b px-6 py-4">
        <div className="flex items-start gap-2">
          <h2 className="min-w-0 flex-1 py-1 font-sans text-lg font-semibold break-words">{title}</h2>
          <Link
            ref={close}
            href={closeHref}
            replace
            scroll={false}
            aria-label="Đóng bảng bên phải"
            title="Đóng (Esc)"
            className={buttonVariants({ variant: "ghost", size: "icon" })}
            onClick={(e) =>
              // Chỉ tìm trong danh sách cạnh bảng: Next giữ trang vừa rời đi ở dạng ẩn, cũng có dòng đang mở.
              e.currentTarget
                .closest("aside")
                ?.parentElement?.querySelector<HTMLElement>("[data-row-link][aria-current]")
                ?.focus({ preventScroll: true })
            }
          >
            <XIcon aria-hidden />
          </Link>
        </div>
        {header}
      </div>
      <div className="relative min-h-0 flex-1 overflow-y-auto">{children}</div>
    </aside>
  );
}

/** Một phần thu gọn được trong bảng bên phải. */
export function PanelSection({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className="border-b">
      <h3 className="text-base leading-5 font-semibold">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex h-10 w-full items-center justify-between px-6 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          {title}
          <ChevronDownIcon
            aria-hidden
            className={cn("size-4 text-muted-foreground transition-transform duration-150", !open && "-rotate-90")}
          />
        </button>
      </h3>
      <div id={id} hidden={!open}>
        {open && children}
      </div>
    </section>
  );
}

/** Một ô nhãn và giá trị trong <dl> của bảng bên phải. */
export function Info({ label, children, strong = false }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className={cn("break-words tabular-nums", strong && "flex min-h-7 items-center text-lg font-semibold")}>
        {children}
      </dd>
    </div>
  );
}
