/** Nhận ra nội dung ở ô Thêm nhanh. Chạy được ở cả trình duyệt và server. */

export const TIKTOK_HOSTS = ["tiktok.com", "www.tiktok.com", "vm.tiktok.com", "vt.tiktok.com"];

export type LinkKind = "video" | "product";
export type Detected = { kind: LinkKind | "unknown"; url: string } | { kind: "text"; text: string };

/** Link rút gọn, ví dụ vt.tiktok.com/ZS…: phải mở ra mới biết là video hay sản phẩm. */
export function isShortLink(url: string) {
  const { hostname, pathname } = new URL(url);
  if (pathname === "/") return false;
  return /^v[mt]\.tiktok\.com$/.test(hostname) || (/^(www\.)?tiktok\.com$/.test(hostname) && pathname.startsWith("/t/"));
}

export function linkKind(url: string): LinkKind | "unknown" {
  const { hostname, pathname } = new URL(url);
  if (hostname === "shop.tiktok.com") return "product";
  if (!TIKTOK_HOSTS.includes(hostname)) return "unknown";
  if (/^\/(view\/product|shop)\//.test(pathname)) return "product";
  if (/^\/@[^/]*\/(video|photo)\/\d+/.test(pathname) || isShortLink(url)) return "video";
  return "unknown";
}

export function detectInput(input: string): Detected | null {
  const text = input.trim();
  if (!text) return null;
  // Nút Chia sẻ của TikTok có khi copy cả câu kèm link; link gõ tay có khi thiếu https://
  const found =
    text.match(/https?:\/\/\S+/i)?.[0] ?? (/^([a-z]+\.)?tiktok\.com\/\S+$/i.test(text) ? `https://${text}` : null);
  if (!found || !URL.canParse(found)) return { kind: "text", text };
  return { kind: linkKind(found), url: found };
}
