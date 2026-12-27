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

/** Loại nội dung của video và nhãn hiển thị. */
export const CONTENT_TYPES = {
  review: "Đánh giá",
  demo: "Trình diễn",
  problem_solution: "Vấn đề và giải pháp",
  comparison: "So sánh",
  unboxing: "Mở hộp",
  storytelling: "Kể chuyện",
  before_after: "Trước và sau",
  testimonial: "Người dùng chia sẻ",
} as const;
export type ContentType = keyof typeof CONTENT_TYPES;
export const isContentType = (v: string): v is ContentType => Object.hasOwn(CONTENT_TYPES, v);

export const VideoInput = z.object({
  title: optText,
  creator_name: optText,
  category: optText,
  content_type: optText.pipe(z.string().refine(isContentType, "Loại nội dung không hợp lệ").nullable()),
  duration_seconds: optNum(1, 36_000, { int: true }),
  notes: optText,
});
export type VideoFormValues = z.input<typeof VideoInput>;

export const LinkInput = z
  .string()
  .trim()
  .max(2000, "Link quá dài")
  .pipe(z.url({ protocol: /^https?$/, message: "Link không hợp lệ (cần http/https)" }));
export const NewVideoInput = VideoInput.extend({ video_url: LinkInput });

/** Loại ảnh nhận được và đuôi file khi lưu. */
export const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
export const ImageInput = z
  .file("Ảnh không hợp lệ")
  .min(1, "Ảnh trống")
  .max(5 * 1024 * 1024, "Ảnh tối đa 5 MB")
  .mime(Object.keys(IMAGE_TYPES) as (keyof typeof IMAGE_TYPES)[], "Chỉ nhận ảnh JPG, PNG hoặc WebP");

export const RatingsInput = z.record(z.string(), z.number().int().min(1).max(10));

/** Một dòng ở Cài đặt, phần Chấm điểm. Thứ tự là vị trí trong danh sách gửi lên. */
export const CriterionInput = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1, "Nhập tên tiêu chí"),
  weight: z
    .string()
    .transform(parseDecimal)
    .pipe(z.number("Phải là số").min(1, "Từ 1 đến 100").max(100, "Từ 1 đến 100")),
  inverted: z.boolean(),
  is_active: z.boolean(),
});
export type CriterionFormValues = z.input<typeof CriterionInput>;

export const ASPECT_RATIOS = ["9:16", "1:1", "16:9"] as const;

const seconds = (max: number, initial: number) =>
  z.number("Phải là số").int("Phải là số nguyên").min(1, "Tối thiểu 1").max(max, `Tối đa ${max}`).default(initial);

/** Cột `app_settings.ai`. Đọc từ DB cũng qua schema này để khóa thiếu nhận giá trị mặc định. */
export const AiSettings = z.object({
  pronouns: z.string().trim().default(""),
  tone: z.string().trim().default(""),
  avoid_words: z.string().trim().default(""),
  duration_seconds: seconds(600, 30),
  aspect_ratio: z.enum(ASPECT_RATIOS).default("9:16"),
  max_scene_seconds: seconds(60, 8),
});
export type AiSettings = z.output<typeof AiSettings>;

/** Dùng một trường của schema làm `validate` của React Hook Form. */
export const fieldRule = (schema: z.ZodType) => (value: unknown) => {
  const r = schema.safeParse(value);
  return r.success || r.error.issues[0].message;
};

/** Kiểm tra dữ liệu form ở Server Action; lỗi trả về theo từng ô. */
export function parseForm<T extends z.ZodType>(schema: T, input: unknown) {
  const r = schema.safeParse(input);
  if (r.success) return { ok: true as const, data: r.data };
  const errors: Record<string, string> = {};
  for (const i of r.error.issues) errors[String(i.path[0])] ??= i.message;
  return { ok: false as const, message: "Dữ liệu chưa hợp lệ", errors };
}
