import type { ProductFormValues, ProductStatus } from "@/lib/schemas";

// numeric/bigint của Postgres về tới đây dưới dạng chuỗi.
export type ProductRow = {
  id: string;
  name: string;
  product_url: string | null;
  tiktok_product_id: string | null;
  shop_name: string | null;
  category: string | null;
  image_path: string | null;
  original_price: string | null;
  sale_price: string | null;
  commission_rate: string | null;
  estimated_commission: string | null;
  rating: string | null;
  sold_count: string | null;
  status: ProductStatus;
  score: string | null;
  notes: string | null;
  created_at: Date;
  updated_at: Date;
};

export function toFormValues(r: ProductRow): ProductFormValues {
  const num = (v: string | null) => (v === null ? "" : String(Number(v)));
  return {
    name: r.name,
    product_url: r.product_url ?? "",
    tiktok_product_id: r.tiktok_product_id ?? "",
    shop_name: r.shop_name ?? "",
    category: r.category ?? "",
    original_price: num(r.original_price),
    sale_price: num(r.sale_price),
    commission_rate: num(r.commission_rate),
    rating: num(r.rating),
    sold_count: num(r.sold_count),
    status: r.status,
    notes: r.notes ?? "",
  };
}
