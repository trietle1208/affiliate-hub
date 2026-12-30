"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  CalendarCheckIcon,
  LightbulbIcon,
  MoonIcon,
  PackageIcon,
  QuoteIcon,
  SettingsIcon,
  SunIcon,
  VideoIcon,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const MAIN = [
  { href: "/", label: "Hôm nay", icon: CalendarCheckIcon },
  { href: "/ideas", label: "Ý tưởng", icon: LightbulbIcon },
  { href: "/products", label: "Sản phẩm", icon: PackageIcon },
  { href: "/videos", label: "Video", icon: VideoIcon },
  { href: "/hooks", label: "Hook", icon: QuoteIcon },
];

const itemClass =
  "flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function NavLink({ href, label, icon: Icon }: { href: string; label: string; icon: LucideIcon }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        itemClass,
        active && "bg-accent font-semibold text-accent-foreground hover:bg-accent hover:text-accent-foreground",
      )}
    >
      <Icon className="size-4" aria-hidden />
      {label}
    </Link>
  );
}

// Nhãn đổi bằng CSS vì server không biết nền đang dùng.
function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button type="button" className={itemClass} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
      <span className="flex items-center gap-2.5 dark:hidden">
        <MoonIcon className="size-4" aria-hidden /> Nền tối
      </span>
      <span className="hidden items-center gap-2.5 dark:flex">
        <SunIcon className="size-4" aria-hidden /> Nền sáng
      </span>
    </button>
  );
}

export function SidebarNav() {
  return (
    <>
      <nav aria-label="Menu chính" className="flex flex-col gap-0.5">
        {MAIN.map((item) => (
          <NavLink key={item.href} {...item} />
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-0.5">
        <NavLink href="/settings" label="Cài đặt" icon={SettingsIcon} />
        <ThemeToggle />
      </div>
    </>
  );
}
