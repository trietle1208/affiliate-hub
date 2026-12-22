import { z } from "zod";

export const PRODUCT_STATUSES = [
  "inbox",
  "researching",
  "testing",
  "active",
  "rejected",
] as const;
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

const optNum = (min: number, max: number, int = false) => {
  let num = z
    .number("Phải là số")
    .min(min, `Tối thiểu ${min}`)
    .max(max, `Tối đa ${max}`);
  if (int) num = num.int("Phải là số nguyên");
  return optText.transform((v) => (v === null ? null : Number(v))).pipe(num.nullable());
};

// Giá tối đa 10 tỷ để giá × % hoa hồng không tràn numeric(14,2) của cột estimated_commission.
const MAX_PRICE = 10_000_000_000;

export const ProductInput = z.object({
  name: z.string().trim().min(1, "Nhập tên sản phẩm"),
  product_url: optUrl,
  tiktok_product_id: optText,
  shop_name: optText,
  category: optText,
  original_price: optNum(0, MAX_PRICE),
  sale_price: optNum(0, MAX_PRICE),
  commission_rate: optNum(0, 100),
  rating: optNum(0, 5),
  sold_count: optNum(0, Number.MAX_SAFE_INTEGER, true),
  status: z.enum(PRODUCT_STATUSES, "Trạng thái không hợp lệ").default("inbox"),
  notes: optText,
});

/** Giá trị form (toàn chuỗi) — đầu vào của schema. */
export type ProductFormValues = z.input<typeof ProductInput>;
