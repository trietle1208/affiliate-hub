import type { Metadata } from "next";
import { Suspense } from "react";
import { Be_Vietnam_Pro, Inter } from "next/font/google";
import { CategoryOptions } from "@/components/category-options";
import { QuickAddButton } from "@/components/quick-add";
import { SidebarNav } from "@/components/sidebar";
import { ThemeProvider } from "@/components/theme-provider";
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
  title: "Affiliate Hub",
  description: "Công cụ cá nhân nghiên cứu sản phẩm và video affiliate TikTok",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // next-themes gắn class nền lên <html> trước khi React hydrate
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${inter.variable} ${beVietnam.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <ThemeProvider>
          <a
            href="#main"
            className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
          >
            Bỏ qua điều hướng
          </a>
          <aside className="fixed inset-y-0 left-0 flex w-[200px] flex-col gap-4 border-r bg-sidebar px-3 py-4">
            <p className="px-2.5 font-heading text-base leading-5 font-bold">Affiliate Hub</p>
            <QuickAddButton />
            {/* Suspense: usePathname chờ được ở route động chưa biết param (cacheComponents) */}
            <Suspense>
              <SidebarNav />
            </Suspense>
          </aside>
          <main id="main" className="ml-[200px] flex min-h-screen flex-col">
            {children}
          </main>
          <Suspense>
            <CategoryOptions />
          </Suspense>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
