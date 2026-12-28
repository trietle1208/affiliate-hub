import { afterEach, describe, expect, it, vi } from "vitest";
import { detectInput } from "./links";
import { creatorFromUrl, downloadThumbnail, fetchOEmbed, normalizeTikTokUrl, resolveShortLink } from "./tiktok";
import { ImageInput } from "./schemas";
import { imageExt, UPLOAD_NAME } from "./uploads";

const { saveUpload } = vi.hoisted(() => ({ saveUpload: vi.fn() }));
vi.mock("./uploads", async (original) => ({ ...(await original<typeof import("./uploads")>()), saveUpload }));

const stubFetch = (fn: (url: string) => Response | Promise<Response>) => {
  const mock = vi.fn(async (url: string) => fn(url));
  vi.stubGlobal("fetch", mock);
  return mock;
};
afterEach(() => {
  vi.unstubAllGlobals();
  saveUpload.mockReset();
});

const VIDEO = "https://www.tiktok.com/@bepnhoxinh/video/7343659812246277394";

describe("detectInput", () => {
  it("phân biệt video, sản phẩm, link lạ và chữ thường", () => {
    const kind = (s: string) => detectInput(s)?.kind;
    expect(kind(VIDEO)).toBe("video");
    expect(kind("https://vt.tiktok.com/ZSabc/")).toBe("video");
    expect(kind("https://www.tiktok.com/t/ZTabc/")).toBe("video");
    expect(kind("https://shop.tiktok.com/view/product/123")).toBe("product");
    expect(kind("https://www.tiktok.com/view/product/123?a=1")).toBe("product");
    expect(kind("https://shopee.vn/abc")).toBe("unknown");
    expect(kind("https://www.tiktok.com/@bepnhoxinh")).toBe("unknown");
    expect(kind("https://tiktok.com.evil.com/@a/video/1")).toBe("unknown");
    expect(kind("Máy xay mini")).toBe("text");
    expect(kind("https://")).toBe("text");
    expect(detectInput("  ")).toBeNull();
  });

  it("lấy link ra khỏi câu chia sẻ, thêm https:// khi thiếu", () => {
    expect(detectInput(`Xem video này nhé! ${VIDEO}?_r=1 hay lắm`)).toEqual({ kind: "video", url: `${VIDEO}?_r=1` });
    expect(detectInput("vt.tiktok.com/ZSabc")).toEqual({ kind: "video", url: "https://vt.tiktok.com/ZSabc" });
  });
});

describe("normalizeTikTokUrl", () => {
  it("bỏ query tracking, gộp các cách viết của cùng một link", () => {
    expect(normalizeTikTokUrl(`${VIDEO}?is_from_webapp=1&sender_device=pc#x`)).toBe(VIDEO);
    expect(normalizeTikTokUrl(VIDEO.replace("https://www.", "http://") + "/")).toBe(VIDEO);
    expect(normalizeTikTokUrl("https://vt.tiktok.com/ZSabc/?k=1")).toBe("https://vt.tiktok.com/ZSabc");
  });

  it("host khác, giao thức khác hoặc không phải link → null", () => {
    for (const bad of [
      "https://shop.tiktok.com/view/product/1",
      "https://tiktok.com.evil.com/@a/video/1",
      "https://evil.com/?u=www.tiktok.com",
      "javascript:alert(1)",
      "https://www.tiktok.com/",
      "abc",
    ])
      expect(normalizeTikTokUrl(bad)).toBeNull();
  });
});

describe("resolveShortLink", () => {
  const redirect = (to: string) => new Response(null, { status: 302, headers: { location: to } });

  it("đổi sang link đầy đủ, kể cả link sản phẩm", async () => {
    stubFetch(() => redirect(`${VIDEO}?_r=1`));
    expect(await resolveShortLink("https://vt.tiktok.com/ZSabc/")).toBe(`${VIDEO}?_r=1`);
    stubFetch(() => redirect("https://www.tiktok.com/view/product/9?x=1"));
    expect(await resolveShortLink("https://vt.tiktok.com/ZSabc/")).toBe("https://www.tiktok.com/view/product/9?x=1");
  });

  it("về trang chủ, sang host lạ hoặc lỗi mạng thì giữ link cũ, không gọi host lạ", async () => {
    const short = "https://vt.tiktok.com/ZSabc/";
    stubFetch(() => redirect("https://www.tiktok.com/?_r=1"));
    expect(await resolveShortLink(short)).toBe(short);
    const mock = stubFetch(() => redirect("http://127.0.0.1:5432/"));
    expect(await resolveShortLink(short)).toBe(short);
    expect(mock).toHaveBeenCalledTimes(1);
    stubFetch(() => Promise.reject(new Error("mất mạng")));
    expect(await resolveShortLink(short)).toBe(short);
  });

  it("link không rút gọn thì không gọi mạng", async () => {
    const mock = stubFetch(() => redirect(VIDEO));
    expect(await resolveShortLink("https://example.com/a")).toBe("https://example.com/a");
    expect(mock).not.toHaveBeenCalled();
  });
});

describe("fetchOEmbed", () => {
  it("đủ trường thì trả về, thiếu hoặc sai trường thì bỏ trường đó", async () => {
    stubFetch(() => Response.json({ title: " Xay sinh tố ", author_name: "Bếp", thumbnail_url: "https://cdn/x" }));
    expect(await fetchOEmbed(VIDEO)).toEqual({ title: "Xay sinh tố", author_name: "Bếp", thumbnail_url: "https://cdn/x" });
    stubFetch(() => Response.json({ type: "video", html: "<iframe>", thumbnail_url: "http://cdn/x" }));
    expect((await fetchOEmbed(VIDEO))?.thumbnail_url).toBeUndefined();
  });

  it("mã lỗi, không phải JSON hoặc mất mạng → null", async () => {
    stubFetch(() => new Response("{}", { status: 400 }));
    expect(await fetchOEmbed(VIDEO)).toBeNull();
    stubFetch(() => new Response("<html>"));
    expect(await fetchOEmbed(VIDEO)).toBeNull();
    stubFetch(() => Promise.reject(new Error("mất mạng")));
    expect(await fetchOEmbed(VIDEO)).toBeNull();
  });
});

describe("downloadThumbnail", () => {
  const image = (type: string, bytes = 10) => new Response(new Uint8Array(bytes), { headers: { "content-type": type } });

  it("lưu ảnh với đuôi theo content-type", async () => {
    saveUpload.mockResolvedValue("a.jpg");
    stubFetch(() => image("image/jpeg; charset=x"));
    expect(await downloadThumbnail("https://cdn/x")).toBe("a.jpg");
    expect(saveUpload).toHaveBeenCalledWith(expect.anything(), "jpg");
  });

  it("không phải ảnh, svg hoặc quá 5 MB → null, không ghi file", async () => {
    for (const res of [image("text/html"), image("image/svg+xml"), image("image/png", 5 * 1024 * 1024 + 1)]) {
      stubFetch(() => res);
      expect(await downloadThumbnail("https://cdn/x")).toBeNull();
    }
    expect(saveUpload).not.toHaveBeenCalled();
  });
});

it("UPLOAD_NAME chặn đường dẫn ra ngoài thư mục ảnh", () => {
  expect(UPLOAD_NAME.test("0b9c1d2e-aaaa-4bbb-8ccc-1234567890ab.jpg")).toBe(true);
  for (const bad of ["../.env.local", "..%2F.env.local", "a/b.jpg", "a.svg", "a.jpg\n", ".jpg"])
    expect(UPLOAD_NAME.test(bad)).toBe(false);
});

it("imageExt nhận ảnh theo nội dung, không theo tên hay kiểu khai báo", () => {
  const bytes = (s: string) => new Uint8Array(Buffer.from(s, "latin1"));
  expect(imageExt(bytes("\xff\xd8\xff\xe0abcdefgh"))).toBe("jpg");
  expect(imageExt(bytes("\x89PNG\r\n\x1a\nabcd"))).toBe("png");
  expect(imageExt(bytes("RIFF1234WEBPVP8 "))).toBe("webp");
  for (const bad of ["", "<svg xmlns=", "GIF89a", "RIFF1234WAVEfmt "]) expect(imageExt(bytes(bad))).toBeNull();
});

it("ImageInput chỉ nhận JPG, PNG, WebP tối đa 5 MB", () => {
  const file = (type: string, size = 10) => new File([new Uint8Array(size)], "a", { type });
  expect(ImageInput.safeParse(file("image/png", 5 * 1024 * 1024)).success).toBe(true);
  expect(ImageInput.safeParse(file("image/png", 5 * 1024 * 1024 + 1)).error?.issues[0].message).toBe("Ảnh tối đa 5 MB");
  expect(ImageInput.safeParse(file("image/gif")).success).toBe(false);
  expect(ImageInput.safeParse("a.png").success).toBe(false);
});

it("creatorFromUrl lấy @ten từ link", () => {
  expect(creatorFromUrl(VIDEO)).toBe("@bepnhoxinh");
  expect(creatorFromUrl("https://vt.tiktok.com/ZSabc")).toBeNull();
});
