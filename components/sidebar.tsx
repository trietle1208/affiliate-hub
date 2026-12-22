"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboardIcon,
  LightbulbIcon,
  PackageIcon,
  QuoteIcon,
  SettingsIcon,
  VideoIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const groups = [
  {
    label: "WORKSPACE",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboardIcon },
      { href: "/products", label: "Sản phẩm", icon: PackageIcon },
      { href: "/videos", label: "Video", icon: VideoIcon },
      { href: "/hooks", label: "Hook Library", icon: QuoteIcon },
    ],
  },
  {
    label: "INTELLIGENCE",
    items: [
      { href: "/ideas", label: "Content Ideas", icon: LightbulbIcon },
      { href: "/settings", label: "Cài đặt", icon: SettingsIcon },
    ],
  },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-6 px-3">
      {groups.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <p className="px-3 pb-1 text-xs font-semibold tracking-wider text-muted-foreground">
            {group.label}
          </p>
          {group.items.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors duration-150",
                  active
                    ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground before:absolute before:inset-y-2 before:-left-3 before:w-1 before:rounded-r-full before:bg-sidebar-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-sidebar-foreground",
                )}
              >
                <Icon className="size-[18px]" aria-hidden />
                {label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
