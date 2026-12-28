import { describe, expect, it } from "vitest";
import { AiSettings, AnalyzeInput, CriterionInput, HookInput, parseInlineField, ProductInput } from "./schemas";
import { formatDate, formatDateTime, formatVND } from "./utils";

const errorOf = (input: object, field: string) => {
  const r = ProductInput.safeParse(input);
  return r.success ? null : r.error.issues.find((i) => i.path[0] === field)?.message;
};

describe("AnalyzeInput", () => {
  it("cần lời thoại, tối đa 20.000 ký tự", () => {
    const ok = (transcript: string) => AnalyzeInput.safeParse({ video_id: crypto.randomUUID(), transcript }).success;
    expect(ok("  ")).toBe(false);
    expect(ok("a".repeat(20_000))).toBe(true);
    expect(ok("a".repeat(20_001))).toBe(false);
  });
});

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

  it("đã bán 412.000 là 412 nghìn, số lẻ vẫn bị từ chối", () => {
    expect(ProductInput.parse({ name: "a", sold_count: "412.000" }).sold_count).toBe(412000);
    expect(ProductInput.parse({ name: "a", sold_count: "1,250,000" }).sold_count).toBe(1250000);
    expect(errorOf({ name: "a", sold_count: "1,5" }, "sold_count")).toBe("Phải là số nguyên");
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

describe("HookInput", () => {
  it("chỉ bắt buộc câu Hook, ô trống thành null", () => {
    expect(HookInput.parse({ hook_text: " Đếm cùng mình nhé ", hook_type: "", category: " " })).toEqual({
      hook_text: "Đếm cùng mình nhé",
      hook_type: null,
      category: null,
      context: null,
    });
    expect(HookInput.safeParse({ hook_text: "  " }).success).toBe(false);
  });

  it("chặn loại Hook lạ", () => {
    expect(HookInput.safeParse({ hook_text: "a", hook_type: "before_after" }).success).toBe(true);
    expect(HookInput.safeParse({ hook_text: "a", hook_type: "viral" }).success).toBe(false);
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
