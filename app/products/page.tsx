import Link from "next/link";
import { cache, Suspense, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, PackageIcon, SearchIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { ListArea } from "@/components/list-area";
import { InlineField } from "@/components/products/inline-field";
import { ALL, PRODUCT_SORTS, productsHref, type ProductSort, type ProductsView } from "@/components/products/meta";
import { AddProductButton, RowActions } from "@/components/products/product-dialogs";
import { ProductPanel } from "@/components/products/product-panel";
import { ProductThumb } from "@/components/products/product-thumb";
import { ProductPanelSkeleton, ProductsSkeleton } from "@/components/products/products-skeleton";
import { ProductsToolbar } from "@/components/products/products-toolbar";
import { ScoreBadge } from "@/components/products/score-badge";
import { StatusSelect } from "@/components/products/status-select";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sql } from "@/lib/db";
import { toFormValues, type ProductRow } from "@/lib/products";
import { PRODUCT_STATUSES } from "@/lib/schemas";
import { cn, formatDate, formatDecimal, formatVND, likePattern } from "@/lib/utils";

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
  const id = one(sp.id) || null;
  const view: ProductsView = { q, status: status ?? ALL, category: category ?? ALL, sort, id };
  const pattern = likePattern(q);

  const [rows, categories] = await Promise.all([
    sql<(ProductRow & { ideas: number })[]>`
      select *,
        (select count(*)::int from content_ideas where product_id = products.id and dropped_at is null) as ideas
      from products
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

  const sortHref = (next: ProductSort) => productsHref({ ...view, sort: next });

  return (
    <>
      <ProductsToolbar
        filters={view}
        categories={categoryNames}
      />
      <div className="flex min-h-0 flex-1">
        <ListArea>
          {rows.length === 0 ? (
            filtered ? (
              <EmptyState
                icon={SearchIcon}
                title={q ? `Không có sản phẩm nào khớp “${q}”` : "Không có sản phẩm nào khớp bộ lọc"}
                description="Thử từ khác hoặc xóa bộ lọc để xem lại tất cả sản phẩm."
              >
                <Link
                  href={productsHref({ ...view, q: "", status: ALL, category: ALL })}
                  replace
                  scroll={false}
                  className={buttonVariants({ variant: "outline" })}
                >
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
                  {!id && <TableHead>Danh mục</TableHead>}
                  <SortHead
                    current={sort === "price_desc" || sort === "price_asc"}
                    asc={sort === "price_asc"}
                    href={sortHref(sort === "price_desc" ? "price_asc" : "price_desc")}
                  >
                    Giá
                  </SortHead>
                  {!id && (
                    <>
                      <SortHead current={sort === "commission"} href={sortHref("commission")}>
                        Hoa hồng %
                      </SortHead>
                      <TableHead className="text-right">Ước tính</TableHead>
                    </>
                  )}
                  <SortHead current={sort === "score"} href={sortHref("score")}>
                    Điểm
                  </SortHead>
                  <TableHead>Trạng thái</TableHead>
                  {!id && (
                    <>
                      <TableHead className="text-right">Ý tưởng</TableHead>
                      <SortHead current={sort === "updated"} href={sortHref("updated")}>
                        Cập nhật
                      </SortHead>
                      <TableHead>
                        <span className="sr-only">Thao tác</span>
                      </TableHead>
                    </>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => {
                  const form = toFormValues(r);
                  const open = r.id === id;
                  return (
                    <TableRow
                      key={r.id}
                      className={cn(
                        "cursor-pointer has-[[data-row-link]:focus-visible]:outline-2 has-[[data-row-link]:focus-visible]:-outline-offset-2 has-[[data-row-link]:focus-visible]:outline-ring",
                        open && "bg-accent hover:bg-accent",
                      )}
                    >
                      <TableCell className="w-full max-w-0">
                        <div className="flex items-center gap-2.5">
                          <ProductThumb path={r.image_path} />
                          <p className="min-w-0 truncate" title={r.shop_name ? `${r.name}, ${r.shop_name}` : r.name}>
                            {/* Đang mở bảng mà chọn dòng khác thì thay URL, để nút Back đóng bảng chứ không lùi từng sản phẩm */}
                            <Link
                              href={productsHref({ ...view, id: r.id })}
                              replace={id !== null}
                              scroll={false}
                              data-row-link
                              aria-current={open || undefined}
                              className="font-semibold outline-none hover:text-accent-foreground"
                            >
                              {r.name}
                            </Link>
                            {r.shop_name && <span className="text-muted-foreground"> {r.shop_name}</span>}
                          </p>
                        </div>
                      </TableCell>
                      {!id && (
                        <TableCell>
                          <InlineField id={r.id} field="category" value={form.category ?? ""}>
                            {r.category ?? "—"}
                          </InlineField>
                        </TableCell>
                      )}
                      <TableCell className="text-right">
                        <InlineField id={r.id} field="sale_price" value={form.sale_price ?? ""} alignRight>
                          {formatVND(r.sale_price)}
                        </InlineField>
                      </TableCell>
                      {!id && (
                        <>
                          <TableCell className="text-right">
                            <InlineField id={r.id} field="commission_rate" value={form.commission_rate ?? ""} alignRight>
                              {formatDecimal(r.commission_rate)}
                            </InlineField>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{formatVND(r.estimated_commission)}</TableCell>
                        </>
                      )}
                      <TableCell className="text-right">
                        <ScoreBadge score={r.score} />
                      </TableCell>
                      <TableCell>
                        <StatusSelect id={r.id} status={r.status} />
                      </TableCell>
                      {!id && (
                        <>
                          <TableCell className="text-right tabular-nums">{r.ideas}</TableCell>
                          <TableCell className="text-right tabular-nums">{formatDate(r.updated_at)}</TableCell>
                          <TableCell>
                            <RowActions id={r.id} name={r.name} initial={form} />
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </ListArea>
        {id && (
          <Suspense fallback={<ProductPanelSkeleton />}>
            <ProductPanel id={id} closeHref={productsHref({ ...view, id: null })} />
          </Suspense>
        )}
      </div>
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

// Bảng bên phải đang mở hoặc danh sách trống thì nút ở đầu trang chuyển sang kiểu viền.
async function HeaderAddButton({ searchParams }: Pick<PageProps<"/products">, "searchParams">) {
  const [sp, count] = await Promise.all([searchParams, countProducts()]);
  return <AddProductButton variant={one(sp.id) || count === 0 ? "outline" : "default"} />;
}

export default function ProductsPage(props: PageProps<"/products">) {
  return (
    // Cao đúng một màn hình: danh sách và bảng bên phải cuộn riêng
    <div className="flex h-screen flex-col">
      <PageHeader
        title="Sản phẩm"
        count={
          <Suspense>
            <ProductCount />
          </Suspense>
        }
      >
        <Suspense>
          <HeaderAddButton searchParams={props.searchParams} />
        </Suspense>
      </PageHeader>
      {/* Suspense: searchParams + query DB là dữ liệu runtime (cacheComponents) */}
      <Suspense fallback={<ProductsSkeleton />}>
        <ProductList searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
