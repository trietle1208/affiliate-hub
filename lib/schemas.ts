import { z } from "zod";

export const PRODUCT_STATUSES = ["new", "watching", "rejected"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

// Form gửi lên toàn chuỗi; ô trống → null. Schema này là nơi duy nhất quyết định giá trị nào hợp lệ.
const optText = z
  .string()
  .trim()
  .default("")
  .transform((v) => v || null);

const optUrl = optText.pipe(
  z.url({ protocol: /^https?$/, message: "Link không hợp lệ (cần http/https)" }).nullable(),
);

const parseDecimal = (v: string) => Number(v.replace(",", "."));

const optNum = (min: number, max: number, { int = false, parse = parseDecimal } = {}) => {
  let num = z
    .number("Phải là số")
    .min(min, `Tối thiểu ${min}`)
    .max(max, `Tối đa ${max}`);
  if (int) num = num.int("Phải là số nguyên");
  return optText.transform((v) => (v === null ? null : parse(v))).pipe(num.nullable());
};

// Giá tối đa 10 tỷ để giá × % hoa hồng không tràn numeric(14,2) của cột estimated_commission.
const MAX_PRICE = 10_000_000_000;

// Giá gõ kiểu "189.000" là 189 nghìn; Number() sẽ hiểu thành 189.
const optPrice = optNum(0, MAX_PRICE, {
  parse: (v) => (/^\d{1,3}([.,]\d{3})+$/.test(v) ? Number(v.replace(/[.,]/g, "")) : parseDecimal(v)),
});

export const ProductInput = z.object({
  name: z.string().trim().min(1, "Nhập tên sản phẩm"),
  product_url: optUrl,
  tiktok_product_id: optText,
  shop_name: optText,
  category: optText,
  original_price: optPrice,
  sale_price: optPrice,
  commission_rate: optNum(0, 100),
  rating: optNum(0, 5),
  sold_count: optNum(0, Number.MAX_SAFE_INTEGER, { int: true }),
  status: z.enum(PRODUCT_STATUSES, "Trạng thái không hợp lệ").default("new"),
  notes: optText,
});

export const INLINE_FIELDS = ["sale_price", "commission_rate", "category", "status"] as const;
export type InlineField = (typeof INLINE_FIELDS)[number];

/**
 * Kiểm tra một trường sửa tại chỗ bằng đúng quy tắc của ProductInput.
 * Không dùng ProductInput.partial(): trường thiếu vẫn nhận giá trị mặc định và ghi đè dữ liệu cũ thành null.
 */
export function parseInlineField(field: unknown, value: unknown) {
  const key = z.enum(INLINE_FIELDS).safeParse(field);
  const text = z.string().safeParse(value);
  if (!key.success || !text.success) return { ok: false as const, message: "Dữ liệu không hợp lệ" };
  const r = ProductInput.shape[key.data].safeParse(text.data);
  if (!r.success) return { ok: false as const, message: r.error.issues[0].message };
  return { ok: true as const, data: { [key.data]: r.data } };
}

/** Giá trị form (toàn chuỗi) — đầu vào của schema. */
export type ProductFormValues = z.input<typeof ProductInput>;
