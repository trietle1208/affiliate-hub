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

// Số gõ kiểu "189.000" là 189 nghìn; Number() sẽ hiểu thành 189.
const parseGrouped = (v: string) =>
  /^\d{1,3}([.,]\d{3})+$/.test(v) ? Number(v.replace(/[.,]/g, "")) : parseDecimal(v);

const optPrice = optNum(0, MAX_PRICE, { parse: parseGrouped });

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
  sold_count: optNum(0, Number.MAX_SAFE_INTEGER, { int: true, parse: parseGrouped }),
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

/** Loại nội dung của video tham khảo. */
export const CONTENT_TYPES = [
  "review",
  "demo",
  "problem_solution",
  "comparison",
  "unboxing",
  "storytelling",
  "before_after",
  "testimonial",
] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  review: "Đánh giá",
  demo: "Trình diễn",
  problem_solution: "Vấn đề và giải pháp",
  comparison: "So sánh",
  unboxing: "Mở hộp",
  storytelling: "Kể chuyện",
  before_after: "Trước và sau",
  testimonial: "Người dùng chia sẻ",
};

export const LinkInput = z
  .string()
  .trim()
  .max(2000, "Link quá dài")
  .pipe(z.url({ protocol: /^https?$/, message: "Link không hợp lệ (cần http/https)" }));

/** Phần sửa được của video. Link là khóa của bản ghi nên chỉ nhập lúc thêm. */
export const VideoDetails = z.object({
  title: optText,
  creator_name: optText,
  category: optText,
  content_type: optText.pipe(z.enum(CONTENT_TYPES, "Loại nội dung không hợp lệ").nullable()),
  notes: optText,
});
export type VideoFormValues = z.input<typeof VideoDetails>;

/** Loại Hook. Thứ tự này cũng là thứ tự nhóm ở /hooks. */
export const HOOK_TYPES = [
  "curiosity",
  "problem",
  "benefit",
  "comparison",
  "storytelling",
  "social_proof",
  "demonstration",
  "shock",
  "before_after",
] as const;
export type HookType = (typeof HOOK_TYPES)[number];

export const HOOK_TYPE_LABELS: Record<HookType, string> = {
  curiosity: "Gây tò mò",
  problem: "Nêu vấn đề",
  benefit: "Nêu lợi ích",
  comparison: "So sánh",
  storytelling: "Kể chuyện",
  social_proof: "Nhiều người dùng",
  demonstration: "Trình diễn",
  shock: "Gây sốc",
  before_after: "Trước và sau",
};

export const HookInput = z.object({
  hook_text: z.string().trim().min(1, "Nhập câu Hook"),
  hook_type: optText.pipe(z.enum(HOOK_TYPES, "Loại Hook không hợp lệ").nullable()),
  category: optText,
  context: optText,
});
export type HookFormValues = z.input<typeof HookInput>;

/** Vai trò của một đoạn trong video. */
export const SEGMENT_LABELS = {
  hook: "Hook",
  problem: "Vấn đề",
  solution: "Giải pháp",
  proof: "Bằng chứng",
  cta: "CTA",
  other: "Khác",
} as const;
export type SegmentLabel = keyof typeof SEGMENT_LABELS;

const second = z.number("Phải là số").min(0, "Tối thiểu 0");

/**
 * Kết quả phân tích video: vừa là khuôn cho output của Claude, vừa kiểm tra lại trước khi lưu và khi đọc từ DB.
 * Phần video không có là chuỗi rỗng, để form sửa dùng thẳng được.
 */
export const VideoAnalysisSchema = z.object({
  hook_text: z.string(),
  hook_type: z.enum(HOOK_TYPES, "Loại Hook không hợp lệ"),
  segments: z.array(
    z.object({
      start_s: second,
      end_s: second,
      label: z.enum(Object.keys(SEGMENT_LABELS) as SegmentLabel[], "Vai trò không hợp lệ"),
      summary: z.string(),
    }),
  ),
  problem: z.string(),
  solution: z.string(),
  proof: z.string(),
  cta: z.string(),
  selling_angle: z.string(),
  emotional_trigger: z.string(),
  editing_style: z.string(),
  key_takeaway: z.string(),
});
export type VideoAnalysis = z.output<typeof VideoAnalysisSchema>;

export const MAX_TRANSCRIPT = 20_000;

export const AnalyzeInput = z.object({
  video_id: z.uuid("Id video không hợp lệ"),
  transcript: z
    .string("Dán lời thoại video trước")
    .trim()
    .min(1, "Dán lời thoại video trước")
    .max(MAX_TRANSCRIPT, "Lời thoại tối đa 20.000 ký tự"),
});

/** Một lần phân tích được lưu. `ai_model` là model đã thật sự trả lời. */
export const AnalysisInput = AnalyzeInput.extend({
  ai_model: z.string().min(1).max(100),
  analysis: VideoAnalysisSchema,
});
export type AnalysisInput = z.input<typeof AnalysisInput>;

export const IDEA_STAGES = ["idea", "brief", "script", "filmed", "posted"] as const;
export type IdeaStage = (typeof IDEA_STAGES)[number];

/** Ý tưởng mới chỉ cần tên; sản phẩm, video tham khảo và ghi chú có sẵn khi tạo từ các màn khác. */
export const IdeaInput = z.object({
  title: z.string().trim().min(1, "Nhập tên ý tưởng"),
  product_id: z.uuid().nullable().default(null),
  video_id: z.uuid().nullable().default(null),
  notes: optText,
});
export type IdeaInput = z.input<typeof IdeaInput>;

/** Link video đã đăng, để trống được. */
export const PostedInput = z.object({ posted_url: optUrl });
export type PostedFormValues = z.input<typeof PostedInput>;

/** Cột `content_ideas.brief`. Chưa điền thì là chuỗi rỗng, để form sửa dùng thẳng được. */
export const ContentBriefSchema = z.object({
  target_audience: z.string().trim(),
  selling_angle: z.string().trim().min(1, "Nhập góc bán"),
  hook_direction: z.string().trim(),
  structure: z.array(
    z.object({
      label: z.enum(Object.keys(SEGMENT_LABELS) as SegmentLabel[], "Vai trò không hợp lệ"),
      seconds: second,
      content: z.string().trim(),
    }),
  ),
  cta: z.string().trim(),
});
export type ContentBrief = z.output<typeof ContentBriefSchema>;

export const BriefInput = z.object({ idea_id: z.uuid("Id ý tưởng không hợp lệ") });

const metric = z
  .string()
  .trim()
  .min(1, "Nhập số, không có thì ghi 0")
  .transform(parseGrouped)
  .pipe(z.number("Phải là số, ví dụ 28.900").int("Phải là số nguyên").min(0, "Tối thiểu 0"));

/** Một lần nhập số liệu video. Lượt lưu không phải video nào cũng hiện nên được để trống. */
export const MetricsInput = z.object({
  views: metric,
  likes: metric,
  comments: metric,
  shares: metric,
  saves: optNum(0, Number.MAX_SAFE_INTEGER, { int: true, parse: parseGrouped }),
});
export type MetricsFormValues = z.input<typeof MetricsInput>;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Ảnh người dùng dán hoặc chọn. Kiểm tra ở form và lại ở server. */
export const ImageInput = z
  .file("Ảnh không hợp lệ")
  .mime(["image/jpeg", "image/png", "image/webp"], "Chỉ nhận ảnh JPG, PNG hoặc WebP")
  .max(MAX_IMAGE_BYTES, "Ảnh tối đa 5 MB");

/** Lỗi đầu tiên của từng trường, để hiện ngay dưới ô nhập. */
export const fieldErrors = (error: z.ZodError) =>
  Object.fromEntries(
    Object.entries(z.flattenError(error).fieldErrors as Record<string, string[] | undefined>).map(([k, v]) => [
      k,
      v?.[0] ?? "",
    ]),
  );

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
