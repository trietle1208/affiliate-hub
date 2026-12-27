import Link from "next/link";
import { cache, Suspense, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, PackageIcon, SearchIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ALL, PRODUCT_SORTS, type ProductSort } from "@/components/products/meta";
import { AddProductButton, RowActions } from "@/components/products/product-dialogs";
import { ProductThumb } from "@/components/products/product-thumb";
import { ProductsSkeleton } from "@/components/products/products-skeleton";
import { ProductsToolbar } from "@/components/products/products-toolbar";
import { ScoreBadge } from "@/components/products/score-badge";
import { StatusSelect } from "@/components/products/status-select";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sql } from "@/lib/db";
import { toFormValues, type ProductRow } from "@/lib/products";
import { PRODUCT_STATUSES } from "@/lib/schemas";
import { cn, formatDate, formatVND } from "@/lib/utils";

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

/** Tiêu đề cột bấm được để sắp xếp. */
function SortHead({
  children,
  current,
  asc = false,
  href,
  className,
}: {
  children: ReactNode;
  current: boolean;
  asc?: boolean;
  href: string;
  className?: string;
}) {
  const Arrow = asc ? ArrowUpIcon : ArrowDownIcon;
  return (
    <TableHead className={cn("text-right", className)} aria-sort={current ? (asc ? "ascending" : "descending") : undefined}>
      <Link
        href={href}
        replace
        scroll={false}
        className={cn(
          "inline-flex items-center gap-1 rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
          current && "text-foreground",
        )}
      >
        {children}
        {current && <Arrow className="size-3" aria-hidden />}
      </Link>
    </TableHead>
  );
}

async function ProductList({ searchParams }: { searchParams: PageProps<"/products">["searchParams"] }) {
  const sp = await searchParams;
  const q = one(sp.q).trim();
  const status = PRODUCT_STATUSES.find((s) => s === one(sp.status)) ?? null;
  const category = one(sp.category) || null;
  const sort = PRODUCT_SORTS.find((s) => s === one(sp.sort)) ?? "updated";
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
  const filtered = Boolean(q || status || category);

  const sortHref = (next: ProductSort) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status) p.set("status", status);
    if (category) p.set("category", category);
    if (next !== "updated") p.set("sort", next);
    return `/products${p.size ? `?${p}` : ""}`;
  };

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
      {rows.length === 0 ? (
        filtered ? (
          <EmptyState
            icon={SearchIcon}
            title={q ? `Không có sản phẩm nào khớp “${q}”` : "Không có sản phẩm nào khớp bộ lọc"}
            description="Thử từ khác hoặc xóa bộ lọc để xem lại tất cả sản phẩm."
          >
            <Link href="/products" className={buttonVariants({ variant: "outline" })}>
              Xóa bộ lọc
            </Link>
          </EmptyState>
        ) : (
          <EmptyState
            icon={PackageIcon}
            title="Chưa có sản phẩm nào"
            description="Thêm sản phẩm đầu tiên để theo dõi giá và hoa hồng."
          >
            <AddProductButton />
          </EmptyState>
        )
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Sản phẩm</TableHead>
              <TableHead>Danh mục</TableHead>
              <SortHead
                current={sort === "price_desc" || sort === "price_asc"}
                asc={sort === "price_asc"}
                href={sortHref(sort === "price_desc" ? "price_asc" : "price_desc")}
              >
                Giá
              </SortHead>
              <SortHead current={sort === "commission"} href={sortHref("commission")}>
                Hoa hồng %
              </SortHead>
              <TableHead className="text-right">Ước tính</TableHead>
              <SortHead current={sort === "score"} href={sortHref("score")}>
                Điểm
              </SortHead>
              <TableHead>Trạng thái</TableHead>
              <SortHead current={sort === "updated"} href={sortHref("updated")}>
                Cập nhật
              </SortHead>
              <TableHead>
                <span className="sr-only">Thao tác</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="w-full max-w-0">
                  <div className="flex items-center gap-2.5">
                    <ProductThumb path={r.image_path} />
                    <p className="min-w-0 truncate" title={r.shop_name ? `${r.name}, ${r.shop_name}` : r.name}>
                      <Link
                        href={`/products/${r.id}`}
                        className="rounded-sm font-semibold hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        {r.name}
                      </Link>
                      {r.shop_name && <span className="text-muted-foreground"> {r.shop_name}</span>}
                    </p>
                  </div>
                </TableCell>
                <TableCell>{r.category ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{formatVND(r.sale_price)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {r.commission_rate === null ? "—" : Number(r.commission_rate).toLocaleString("vi-VN")}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatVND(r.estimated_commission)}</TableCell>
                <TableCell className="text-right">
                  <ScoreBadge score={r.score} />
                </TableCell>
                <TableCell>
                  <StatusSelect id={r.id} status={r.status} />
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatDate(r.updated_at)}</TableCell>
                <TableCell>
                  <RowActions id={r.id} name={r.name} initial={toFormValues(r)} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}

// Dùng ở hai chỗ trên đầu trang, `cache` để chỉ query một lần mỗi request.
const countProducts = cache(async () => {
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from products`;
  return n;
});

async function ProductCount() {
  return await countProducts();
}

// Danh sách trống đã có nút chính riêng, nên nút ở đầu trang chuyển sang kiểu viền.
async function HeaderAddButton() {
  return <AddProductButton variant={(await countProducts()) === 0 ? "outline" : "default"} />;
}

export default function ProductsPage(props: PageProps<"/products">) {
  return (
    <>
      <PageHeader
        title="Sản phẩm"
        count={
          <Suspense>
            <ProductCount />
          </Suspense>
        }
      >
        <Suspense>
          <HeaderAddButton />
        </Suspense>
      </PageHeader>
      {/* Suspense: searchParams + query DB là dữ liệu runtime (cacheComponents) */}
      <Suspense fallback={<ProductsSkeleton />}>
        <ProductList searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
