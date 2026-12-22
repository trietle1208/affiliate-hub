import type { Metadata } from "next";
import { Suspense } from "react";
import { Be_Vietnam_Pro, Inter } from "next/font/google";
import { TrendingUpIcon } from "lucide-react";
import { SidebarNav } from "@/components/sidebar";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// Geist không có glyph tiếng Việt nên dấu bị rơi về font hệ thống; hai font này đều có subset vietnamese.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
});

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "Affiliate Intelligence Hub",
  description: "Công cụ cá nhân nghiên cứu sản phẩm và video affiliate TikTok",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} ${beVietnam.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Bỏ qua điều hướng
        </a>
        <aside className="fixed inset-y-0 left-0 w-60 border-r border-sidebar-border bg-sidebar py-5">
          <div className="mb-7 flex items-center gap-2.5 px-5">
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <TrendingUpIcon className="size-5" aria-hidden />
            </span>
            <span className="leading-tight">
              <span className="block font-heading text-[15px] font-bold">Affiliate Hub</span>
              <span className="block text-xs text-muted-foreground">Intelligence</span>
            </span>
          </div>
          {/* Suspense: usePathname chờ được ở route động chưa biết param (cacheComponents) */}
          <Suspense>
            <SidebarNav />
          </Suspense>
        </aside>
        <main id="main" className="ml-60 min-h-screen px-10 py-8">
          {children}
        </main>
        <Toaster theme="light" />
      </body>
    </html>
  );
}
