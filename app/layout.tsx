import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { SidebarNav } from "@/components/sidebar";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "vietnamese"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Affiliate Intelligence Hub",
  description: "Công cụ cá nhân nghiên cứu sản phẩm và video affiliate TikTok",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <aside className="fixed inset-y-0 left-0 w-60 border-r border-sidebar-border bg-sidebar py-5">
          <p className="mb-6 px-5 text-sm font-semibold">Affiliate Hub</p>
          {/* Suspense: usePathname chờ được ở route động chưa biết param (cacheComponents) */}
          <Suspense>
            <SidebarNav />
          </Suspense>
        </aside>
        <main className="ml-60 min-h-screen p-8">{children}</main>
        <Toaster theme="light" />
      </body>
    </html>
  );
}
