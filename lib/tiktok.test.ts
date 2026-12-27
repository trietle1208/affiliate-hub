import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanLink, detectLink, normalizeTikTokUrl, resolveLink, videoFromLink } from "./tiktok";

const VIDEO = "https://www.tiktok.com/@bepnhoxinh/video/7106594312292453675";

describe("normalizeTikTokUrl", () => {
  it("bỏ query tracking, dấu / cuối, cổng và tài khoản; thêm www và https", () => {
    expect(normalizeTikTokUrl(` ${VIDEO}/?is_from_webapp=1&sender_device=pc#x `)).toBe(VIDEO);
    expect(normalizeTikTokUrl("http://a:b@tiktok.com:8080/@bepnhoxinh/video/7106594312292453675")).toBe(VIDEO);
    expect(normalizeTikTokUrl("https://vt.tiktok.com/ZSabc/")).toBe("https://vt.tiktok.com/ZSabc");
  });

  it("từ chối host khác, kể cả host giả và giao thức lạ", () => {
    for (const bad of [
      "https://youtube.com/watch?v=1",
      "https://tiktok.com.evil.com/@a/video/1",
      "https://eviltiktok.com/@a/video/1",
      "https://m.tiktok.com/v/1",
      "javascript:alert(1)//tiktok.com",
      "không phải link",
    ])
      expect(normalizeTikTokUrl(bad)).toBeNull();
  });
});

describe("detectLink", () => {
  it("nhận ra video, sản phẩm, link lạ và chữ thường", () => {
    expect(detectLink(VIDEO)).toBe("video");
    expect(detectLink("https://vm.tiktok.com/ZMabc/")).toBe("video");
    expect(detectLink("https://www.tiktok.com/t/ZTabc")).toBe("video");
    expect(detectLink("https://shop.tiktok.com/view/product/123?region=VN")).toBe("product");
    expect(detectLink("https://www.tiktok.com/view/product/123")).toBe("product");
    expect(detectLink("https://vt.tiktok.com/ZSabc/?page=TikTokShop")).toBe("product");
    expect(detectLink("https://www.tiktok.com/@bepnhoxinh")).toBe("unknown");
    expect(detectLink("https://shopee.vn/x-i.1.2")).toBe("unknown");
    expect(detectLink("Máy xay mini")).toBeNull();
    expect(detectLink("")).toBeNull();
  });
});

describe("cleanLink", () => {
  it("chỉ bỏ query của link TikTok", () => {
    expect(cleanLink("https://shop.tiktok.com/view/product/123?region=VN")).toBe("https://shop.tiktok.com/view/product/123");
    expect(cleanLink("https://shop.vn/item?id=5")).toBe("https://shop.vn/item?id=5");
  });
});

describe("videoFromLink", () => {
  it("đọc người đăng và mã video", () => {
    expect(videoFromLink(VIDEO)).toEqual({ creator: "@bepnhoxinh", id: "7106594312292453675" });
    expect(videoFromLink("https://www.tiktok.com/@/video/12")).toEqual({ creator: null, id: "12" });
    expect(videoFromLink("https://vt.tiktok.com/ZSabc")).toBeNull();
  });
});

describe("resolveLink", () => {
  afterEach(() => vi.unstubAllGlobals());
  const redirectTo = (location: string) => {
    const fetch = vi.fn(async () => new Response(null, { status: 302, headers: { location } }));
    vi.stubGlobal("fetch", fetch);
    return fetch;
  };

  it("đổi link rút gọn về link đầy đủ", async () => {
    redirectTo(`${VIDEO}?_r=1&_t=abc`);
    expect(await resolveLink("https://vt.tiktok.com/ZSabc/")).toBe(VIDEO);
  });

  it("giữ link rút gọn khi bị chuyển về trang chủ, sang host khác, hoặc mất mạng", async () => {
    for (const location of ["https://www.tiktok.com/?_r=1", "https://evil.com/@a/video/1"]) {
      redirectTo(location);
      expect(await resolveLink("https://vt.tiktok.com/ZSabc/")).toBe("https://vt.tiktok.com/ZSabc");
    }
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await resolveLink("https://vt.tiktok.com/ZSabc/")).toBe("https://vt.tiktok.com/ZSabc");
  });

  it("không gọi mạng với link đầy đủ hoặc link ngoài TikTok", async () => {
    const fetch = redirectTo("https://evil.com");
    expect(await resolveLink(VIDEO)).toBe(VIDEO);
    expect(await resolveLink("http://127.0.0.1:5432/t/x")).toBe("http://127.0.0.1:5432/t/x");
    expect(fetch).not.toHaveBeenCalled();
  });
});
