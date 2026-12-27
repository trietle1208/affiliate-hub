/** Loại bản ghi mà một link có thể tạo ra. */
export type LinkKind = "video" | "product";

const VIDEO_HOSTS = new Set(["tiktok.com", "www.tiktok.com", "vm.tiktok.com", "vt.tiktok.com"]);
const VIDEO_PATH = /^\/@([^/]*)\/(?:video|photo)\/(\d+)\/?$/;

function parseLink(text: string) {
  const url = URL.parse(text.trim());
  return url && /^https?:$/.test(url.protocol) ? url : null;
}

export const isTikTok = (url: URL) => url.hostname === "tiktok.com" || url.hostname.endsWith(".tiktok.com");

// vt.tiktok.com/ZS…, vm.tiktok.com/ZM…, www.tiktok.com/t/ZT…
const isShort = (url: URL) => /^v[mt]\.tiktok\.com$/.test(url.hostname) || url.pathname.startsWith("/t/");

/** Dạng dùng để lưu và so trùng: link TikTok bỏ query tracking, link khác giữ nguyên vì query có thể là mã sản phẩm. */
export function cleanLink(text: string) {
  const url = parseLink(text);
  if (!url || !isTikTok(url)) return text.trim();
  const host = url.hostname === "tiktok.com" ? "www.tiktok.com" : url.hostname;
  return `https://${host}${url.pathname.replace(/\/+$/, "")}`;
}

/** Link TikTok đã bỏ query tracking; null nếu không phải host của video TikTok. */
export function normalizeTikTokUrl(text: string) {
  const url = parseLink(text);
  return url && VIDEO_HOSTS.has(url.hostname) ? cleanLink(text) : null;
}

/** null = không phải link; "unknown" = là link nhưng phải hỏi người dùng. */
export function detectLink(text: string): LinkKind | "unknown" | null {
  const url = parseLink(text);
  if (!url) return null;
  if (!isTikTok(url)) return "unknown";
  if (
    url.hostname.endsWith("shop.tiktok.com") ||
    /^\/(view\/product|shop)\//.test(url.pathname) ||
    url.searchParams.get("page") === "TikTokShop"
  )
    return "product";
  return normalizeTikTokUrl(text) && (isShort(url) || VIDEO_PATH.test(url.pathname)) ? "video" : "unknown";
}

/** Người đăng và mã video đọc được từ link đầy đủ dạng /@ten/video/123. */
export function videoFromLink(text: string) {
  const url = parseLink(text);
  const match = url && isTikTok(url) ? VIDEO_PATH.exec(url.pathname) : null;
  return match && { creator: match[1] ? `@${match[1]}` : null, id: match[2] };
}

/**
 * Như cleanLink, nhưng đổi link rút gọn về link đầy đủ: mỗi lần chia sẻ TikTok sinh một mã khác,
 * giữ nguyên thì không nhận ra link trùng. Không đổi được (mất mạng, link hỏng) thì giữ link rút gọn.
 */
export async function resolveLink(text: string) {
  const url = parseLink(text);
  const clean = cleanLink(text);
  if (!url || !isTikTok(url) || !isShort(url)) return clean;
  try {
    const res = await fetch(clean, { redirect: "manual", signal: AbortSignal.timeout(5000) });
    const target = URL.parse(res.headers.get("location") ?? "", clean);
    // Link hỏng bị chuyển về trang chủ TikTok, nên chỉ nhận đích là video hoặc sản phẩm.
    if (target && !isShort(target) && ["video", "product"].includes(detectLink(target.href) ?? "")) {
      return cleanLink(target.href);
    }
  } catch {}
  return clean;
}
