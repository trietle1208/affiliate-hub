import { Suspense } from "react";
import { ImageIcon, PackageSearchIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ALL, SORT_OPTIONS, type ProductSort } from "@/components/products/meta";
import { RowActions } from "@/components/products/product-dialogs";
import { ProductsToolbar } from "@/components/products/products-toolbar";
import { StatusSelect } from "@/components/products/status-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { sql } from "@/lib/db";
import { PRODUCT_STATUSES, type ProductFormValues, type ProductStatus } from "@/lib/schemas";
import { cn, formatVND } from "@/lib/utils";

// numeric/bigint của Postgres về tới đây dưới dạng chuỗi.
type ProductRow = {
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
  updated_at: Date;
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function orderBy(sort: ProductSort) {
  switch (sort) {
    case "score":
      return sql`score desc nulls last`;
    case "commission":
      return sql`commission_rate desc nulls last`;
    case "price_asc":
      return sql`sale_price asc nulls last`;
    case "price_desc":
      return sql`sale_price desc nulls last`;
    default:
      return sql`updated_at desc`;
  }
}

function ScoreBadge({ score }: { score: string | null }) {
  if (score === null) return <span className="text-muted-foreground">—</span>;
  const n = Number(score);
  const tone =
    n >= 75 ? "bg-emerald-50 text-emerald-700" : n >= 50 ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-700";
  return <span className={cn("inline-block min-w-9 rounded-md px-2 py-0.5 text-center text-xs font-bold", tone)}>{n}</span>;
}

function toFormValues(r: ProductRow): ProductFormValues {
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

async function ProductList({ searchParams }: { searchParams: PageProps<"/products">["searchParams"] }) {
  const sp = await searchParams;
  const q = one(sp.q).trim();
  const status = PRODUCT_STATUSES.find((s) => s === one(sp.status)) ?? null;
  const category = one(sp.category) || null;
  const sort = SORT_OPTIONS.find((o) => o.value === one(sp.sort))?.value ?? "updated";
  // Escape ký tự đặc biệt của LIKE để "100%" tìm đúng chuỗi đó.
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;

  const [rows, categories] = await Promise.all([
    sql<ProductRow[]>`
      select * from products
      where true
        ${q ? sql`and name ilike ${pattern}` : sql``}
        ${status ? sql`and status = ${status}` : sql``}
        ${category ? sql`and category = ${category}` : sql``}
      order by ${orderBy(sort)}, created_at desc`,
    sql<{ category: string }[]>`
      select distinct category from products where category is not null order by category`,
  ]);
  const categoryNames = categories.map((c) => c.category);
  const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short" });

  return (
    <>
      <datalist id="product-categories">
        {categoryNames.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <ProductsToolbar
        filters={{ q, status: status ?? ALL, category: category ?? ALL, sort }}
        categories={categoryNames}
      />
      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sản phẩm</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Giá bán</TableHead>
              <TableHead className="text-right">% hoa hồng</TableHead>
              <TableHead className="text-right">Hoa hồng ước tính</TableHead>
              <TableHead className="text-right">Điểm</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Cập nhật</TableHead>
              <TableHead className="w-24" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={9} className="py-16 text-center">
                  <div className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
                    <PackageSearchIcon className="size-6" aria-hidden />
                  </div>
                  <p className="font-medium">
                    {q || status || category ? "Không có sản phẩm nào khớp bộ lọc" : "Chưa có sản phẩm nào"}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {q || status || category ? "Thử đổi từ khóa hoặc bỏ bớt bộ lọc." : "Bấm Quick Add để thêm sản phẩm đầu tiên."}
                  </p>
                </TableCell>
              </TableRow>
            )}
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="max-w-80">
                  <div className="flex items-center gap-3">
                    {r.image_path ? (
                      // eslint-disable-next-line @next/next/no-img-element -- ảnh local qua /api/files, không cần tối ưu
                      <img
                        src={`/api/files/${encodeURIComponent(r.image_path)}`}
                        alt=""
                        className="size-10 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                        <ImageIcon className="size-4" aria-hidden />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold" title={r.name}>
                        {r.name}
                      </p>
                      {r.shop_name && <p className="truncate text-xs text-muted-foreground">{r.shop_name}</p>}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">{r.category ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{formatVND(r.sale_price)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {r.commission_rate === null ? "—" : `${Number(r.commission_rate)}%`}
                </TableCell>
                <TableCell className="text-right font-semibold text-emerald-700 tabular-nums">
                  {formatVND(r.estimated_commission)}
                </TableCell>
                <TableCell className="text-right">
                  <ScoreBadge score={r.score} />
                </TableCell>
                <TableCell>
                  <StatusSelect id={r.id} status={r.status} />
                </TableCell>
                <TableCell className="text-muted-foreground tabular-nums">{date.format(r.updated_at)}</TableCell>
                <TableCell>
                  <RowActions id={r.id} name={r.name} initial={toFormValues(r)} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

export default function ProductsPage(props: PageProps<"/products">) {
  return (
    <>
      <PageHeader
        title="Sản phẩm"
        description="Danh sách sản phẩm affiliate đang theo dõi."
      />
      {/* Suspense: searchParams + query DB là dữ liệu runtime (cacheComponents) */}
      <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải…</p>}>
        <ProductList searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
