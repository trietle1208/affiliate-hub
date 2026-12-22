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
          <p className="px-2 pb-1 text-xs font-medium tracking-wide text-muted-foreground">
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
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                )}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
