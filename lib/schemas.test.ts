import { describe, expect, it } from "vitest";
import { AiSettings, CriterionInput, ImageInput, NewVideoInput, parseForm, parseInlineField, ProductInput } from "./schemas";
import { formatDate, formatDateTime, formatVND } from "./utils";

const errorOf = (input: object, field: string) => {
  const r = ProductInput.safeParse(input);
  return r.success ? null : r.error.issues.find((i) => i.path[0] === field)?.message;
};

describe("ProductInput", () => {
  it("Quick Add chỉ cần tên; ô trống thành null, status mặc định new", () => {
    expect(ProductInput.parse({ name: "  Máy xay  ", sale_price: "179000", commission_rate: "8.5" })).toMatchObject({
      name: "Máy xay",
      sale_price: 179000,
      commission_rate: 8.5,
      product_url: null,
      category: null,
      status: "new",
    });
  });

  it("từ chối tên rỗng, % hoa hồng ngoài 0–100, rating > 5, giá âm", () => {
    expect(errorOf({ name: "" }, "name")).toBeDefined();
    expect(errorOf({ name: "a", commission_rate: "150" }, "commission_rate")).toBeDefined();
    expect(errorOf({ name: "a", commission_rate: "-1" }, "commission_rate")).toBeDefined();
    expect(errorOf({ name: "a", rating: "5.1" }, "rating")).toBeDefined();
    expect(errorOf({ name: "a", sale_price: "-5" }, "sale_price")).toBeDefined();
    expect(errorOf({ name: "a", sold_count: "1.5" }, "sold_count")).toBeDefined();
    expect(errorOf({ name: "a", sale_price: "abc" }, "sale_price")).toBe("Phải là số");
  });

  it("chỉ nhận link http/https", () => {
    expect(errorOf({ name: "a", product_url: "not a url" }, "product_url")).toBeDefined();
    expect(errorOf({ name: "a", product_url: "javascript:alert(1)" }, "product_url")).toBeDefined();
    expect(ProductInput.safeParse({ name: "a", product_url: "https://shop.tiktok.com/p/1" }).success).toBe(true);
  });

  it("từ chối status lạ", () => {
    expect(errorOf({ name: "a", status: "done" }, "status")).toBeDefined();
  });
});

describe("số gõ kiểu Việt Nam", () => {
  it("giá 189.000 là 189 nghìn, % dùng được dấu phẩy", () => {
    const p = ProductInput.parse({ name: "a", sale_price: "189.000", original_price: "1.250.000", commission_rate: "8,5" });
    expect(p).toMatchObject({ sale_price: 189000, original_price: 1250000, commission_rate: 8.5 });
  });
});

describe("parseInlineField", () => {
  it("chỉ trả về đúng trường được sửa", () => {
    expect(parseInlineField("sale_price", "150000")).toEqual({ ok: true, data: { sale_price: 150000 } });
    expect(parseInlineField("category", "  ")).toEqual({ ok: true, data: { category: null } });
    expect(parseInlineField("status", "watching")).toEqual({ ok: true, data: { status: "watching" } });
  });

  it("từ chối trường ngoài 4 trường, giá trị thiếu và giá trị sai", () => {
    expect(parseInlineField("name", "x").ok).toBe(false);
    expect(parseInlineField("notes", "x").ok).toBe(false);
    expect(parseInlineField("status", undefined).ok).toBe(false);
    expect(parseInlineField("status", "").ok).toBe(false);
    expect(parseInlineField("sale_price", "abc")).toEqual({ ok: false, message: "Phải là số" });
    expect(parseInlineField("commission_rate", "150")).toEqual({ ok: false, message: "Tối đa 100" });
  });
});

describe("formatVND", () => {
  it("định dạng 179.000đ, làm tròn phần lẻ, null → —", () => {
    expect(formatVND(179000)).toBe("179.000đ");
    expect(formatVND("15215.50")).toBe("15.216đ");
    expect(formatVND(null)).toBe("—");
  });
});

describe("formatDate", () => {
  it("ngày đủ 2 chữ số, năm 4 chữ số", () => {
    const d = new Date(2026, 0, 5, 8, 3);
    expect(formatDate(d)).toBe("05/01/2026");
    expect(formatDateTime(d)).toBe("05/01/2026, 08:03");
  });
});

describe("AiSettings", () => {
  it("chưa lưu lần nào thì dùng 30 giây, 9:16, tối đa 8 giây mỗi cảnh", () => {
    expect(AiSettings.parse({})).toEqual({
      pronouns: "",
      tone: "",
      avoid_words: "",
      duration_seconds: 30,
      aspect_ratio: "9:16",
      max_scene_seconds: 8,
    });
  });
});

describe("CriterionInput", () => {
  it("trọng số nhận dấu phẩy, từ 1 đến 100", () => {
    const { weight } = CriterionInput.shape;
    expect(weight.parse("12,5")).toBe(12.5);
    for (const bad of ["", "abc", "0", "101"]) expect(weight.safeParse(bad).success).toBe(false);
  });
});

describe("NewVideoInput", () => {
  it("chỉ cần link; ô trống thành null", () => {
    expect(NewVideoInput.parse({ video_url: " https://www.tiktok.com/@a/video/1 ", title: "" })).toEqual({
      video_url: "https://www.tiktok.com/@a/video/1",
      title: null,
      creator_name: null,
      category: null,
      content_type: null,
      duration_seconds: null,
      notes: null,
    });
  });

  it("báo lỗi theo từng ô", () => {
    const r = parseForm(NewVideoInput, { video_url: "javascript:alert(1)", content_type: "toString", duration_seconds: "1,5" });
    expect(r).toMatchObject({
      ok: false,
      errors: {
        video_url: "Link không hợp lệ (cần http/https)",
        content_type: "Loại nội dung không hợp lệ",
        duration_seconds: "Phải là số nguyên",
      },
    });
  });
});

describe("ImageInput", () => {
  const file = (size: number, type: string) => new File([new Uint8Array(size)], "a", { type });

  it("chỉ nhận JPG, PNG, WebP tối đa 5 MB", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) expect(ImageInput.safeParse(file(10, type)).success).toBe(true);
    for (const type of ["image/svg+xml", "image/gif", "text/html", ""]) expect(ImageInput.safeParse(file(10, type)).success).toBe(false);
    expect(ImageInput.safeParse(file(5 * 1024 * 1024 + 1, "image/png")).success).toBe(false);
    expect(ImageInput.safeParse("a.png").success).toBe(false);
  });
});
