import { z } from "zod";
import { isShortLink, linkKind, TIKTOK_HOSTS } from "./links";
import { MAX_IMAGE_BYTES } from "./schemas";
import { IMAGE_TYPES, saveUpload } from "./uploads";

/** Link TikTok ở dạng gọn, bỏ query tracking. Host khác 4 host đã biết → null. */
export function normalizeTikTokUrl(url: string) {
  if (!URL.canParse(url)) return null;
  const { protocol, hostname, pathname } = new URL(url);
  const path = pathname.replace(/\/+$/, "");
  if (!/^https?:$/.test(protocol) || !TIKTOK_HOSTS.includes(hostname) || !path) return null;
  return `https://${hostname === "tiktok.com" ? "www.tiktok.com" : hostname}${path}`;
}

/**
 * Link rút gọn → link đầy đủ, để cùng một video dán hai kiểu link vẫn nhận ra là một.
 * Chỉ gọi tới host của TikTok; không mở được thì giữ link rút gọn.
 */
export async function resolveShortLink(url: string) {
  let current = url;
  try {
    for (let hop = 0; hop < 3 && isShortLink(current); hop++) {
      const res = await fetch(current, { redirect: "manual", signal: AbortSignal.timeout(5_000) });
      await res.body?.cancel();
      const next = res.headers.get("location");
      if (!next) return url;
      current = new URL(next, current).href;
    }
    // Link hỏng thì TikTok chuyển về trang chủ.
    return linkKind(current) === "unknown" || isShortLink(current) ? url : current;
  } catch {
    return url;
  }
}

/** `@ten` có sẵn trong link đầy đủ. */
export function creatorFromUrl(url: string) {
  return new URL(url).pathname.match(/^\/(@[^/]+)\//)?.[1] ?? null;
}

// Từ 2026 TikTok thường không trả title, author và thumbnail nữa, nên trường nào cũng có thể thiếu.
const OEmbed = z.object({
  title: z.string().trim().max(5000).optional().catch(undefined),
  author_name: z.string().trim().max(200).optional().catch(undefined),
  thumbnail_url: z.url({ protocol: /^https$/ }).optional().catch(undefined),
});
export type OEmbed = z.output<typeof OEmbed>;

export async function fetchOEmbed(url: string): Promise<OEmbed | null> {
  try {
    const res = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, {
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok ? OEmbed.parse(await res.json()) : null;
  } catch {
    return null;
  }
}

/** Tải ảnh về data/uploads vì link ảnh của TikTok sẽ hết hạn. Không tải được → null. */
export async function downloadThumbnail(url: string) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    const type = res.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    const ext = Object.keys(IMAGE_TYPES).find((k) => IMAGE_TYPES[k] === type);
    if (!res.ok || !res.body || !ext) {
      await res.body?.cancel();
      return null;
    }
    // Đếm trong lúc tải: content-length có thể thiếu hoặc sai.
    const chunks: Uint8Array[] = [];
    let size = 0;
    const reader = res.body.getReader();
    for (let r = await reader.read(); !r.done; r = await reader.read()) {
      size += r.value.byteLength;
      if (size > MAX_IMAGE_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(r.value);
    }
    return await saveUpload(Buffer.concat(chunks), ext);
  } catch {
    return null;
  }
}
