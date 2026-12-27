import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { ArrowLeftIcon, ExternalLinkIcon, VideoIcon } from "lucide-react";
import { z } from "zod";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { HistoryChart } from "@/components/products/history-chart";
import { STATUS_META } from "@/components/products/meta";
import { NotesForm } from "@/components/products/notes-form";
import { EditProductButton } from "@/components/products/product-dialogs";
import { ScoreBadge } from "@/components/products/score-badge";
import { StatusSelect } from "@/components/products/status-select";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { sql } from "@/lib/db";
import { toFormValues, type ProductRow } from "@/lib/products";
import type { ProductStatus } from "@/lib/schemas";
import { cn, formatDateTime, formatVND } from "@/lib/utils";

const TABS = [
  { value: "overview", label: "Tổng quan" },
  { value: "videos", label: "Video" },
  { value: "history", label: "Lịch sử" },
  { value: "notes", label: "Ghi chú" },
] as const;
type Tab = (typeof TABS)[number]["value"];

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const dec = (v: string | null) => (v === null ? null : Number(v).toLocaleString("vi-VN"));
const pct = (v: string | null) => (v === null ? "—" : `${dec(v)}%`);

type HistoryRow = {
  sale_price: string | null;
  commission_rate: string | null;
  sold_count: string | null;
  status: ProductStatus | null;
  recorded_at: Date;
};

function Info({ label, children, strong = false }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className={cn("break-words tabular-nums", strong && "text-lg font-semibold")}>{children}</dd>
    </div>
  );
}

function Overview({ p }: { p: ProductRow }) {
  return (
    <dl className="grid max-w-[900px] grid-cols-3 gap-x-6 gap-y-4 px-6 py-5">
      <Info label="Shop">{p.shop_name ?? "—"}</Info>
      <Info label="Danh mục">{p.category ?? "—"}</Info>
      <Info label="Mã sản phẩm TikTok">{p.tiktok_product_id ?? "—"}</Info>
      <Info label="Giá gốc">{formatVND(p.original_price)}</Info>
      <Info label="Đánh giá">{p.rating === null ? "—" : `${dec(p.rating)} / 5`}</Info>
      <Info label="Đã bán">{dec(p.sold_count) ?? "—"}</Info>
      <Info label="Tạo lúc">{formatDateTime(p.created_at)}</Info>
      <Info label="Cập nhật lúc">{formatDateTime(p.updated_at)}</Info>
    </dl>
  );
}

async function History({ id }: { id: string }) {
  const rows = await sql<HistoryRow[]>`
    select sale_price, commission_rate, sold_count, status, recorded_at
    from product_history where product_id = ${id} order by recorded_at, id`;

  const chart = rows.map((r) => ({
    label: formatDateTime(r.recorded_at),
    price: r.sale_price === null ? null : Number(r.sale_price),
    rate: r.commission_rate === null ? null : Number(r.commission_rate),
  }));
  // Trường nào khác dòng liền trước thì đánh dấu; dòng đầu (lúc tạo) không có gì để so.
  const keys = ["sale_price", "commission_rate", "sold_count", "status"] as const;
  const table = rows
    .map((r, i) => ({
      i,
      r,
      changed: new Set(i === 0 ? [] : keys.filter((k) => r[k] !== rows[i - 1][k])),
    }))
    .reverse();

  const cell = (row: (typeof table)[number], key: (typeof keys)[number], text: string, right = true) => (
    <TableCell className={cn("tabular-nums", right && "text-right")}>
      <span className={cn(row.changed.has(key) && "rounded-sm bg-tone-warning-bg px-1.5 py-0.5 font-semibold text-tone-warning-fg")}>
        {text}
      </span>
      {row.changed.has(key) && <span className="sr-only"> (đã đổi so với lần trước)</span>}
    </TableCell>
  );

  return (
    <>
      <div className="px-6 py-5">
        <HistoryChart data={chart} />
      </div>
      <div className="border-t">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Thời điểm</TableHead>
              <TableHead className="text-right">Giá bán</TableHead>
              <TableHead className="text-right">Hoa hồng</TableHead>
              <TableHead className="text-right">Đã bán</TableHead>
              <TableHead>Trạng thái</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {table.map((row) => (
              <TableRow key={row.i}>
                <TableCell className="tabular-nums">{formatDateTime(row.r.recorded_at)}</TableCell>
                {cell(row, "sale_price", formatVND(row.r.sale_price))}
                {cell(row, "commission_rate", pct(row.r.commission_rate))}
                {cell(row, "sold_count", dec(row.r.sold_count) ?? "—")}
                {cell(row, "status", row.r.status ? STATUS_META[row.r.status].label : "—", false)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="px-6 py-3 text-muted-foreground">
        Ô được tô nền là giá trị đã đổi so với lần ghi trước. Chỉ giá bán, hoa hồng, đã bán và trạng thái được ghi lịch sử.
      </p>
    </>
  );
}

// Trang tạm: phase 05 chuyển toàn bộ nội dung này vào bảng bên phải của /products.
async function ProductDetail({ params, searchParams }: Pick<PageProps<"/products/[id]">, "params" | "searchParams">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  // Id không phải uuid sẽ làm Postgres báo lỗi cú pháp thay vì trả 0 dòng.
  if (!z.uuid().safeParse(id).success) notFound();
  const [p] = await sql<ProductRow[]>`select * from products where id = ${id}`;
  if (!p) notFound();

  const tab: Tab = TABS.find((t) => t.value === one(sp.tab))?.value ?? "overview";

  return (
    <>
      <PageHeader title={p.name}>
        <Link href="/products" className={buttonVariants({ variant: "ghost" })}>
          <ArrowLeftIcon aria-hidden /> Sản phẩm
        </Link>
        {p.product_url && (
          <a
            href={p.product_url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            <ExternalLinkIcon aria-hidden /> Mở link
          </a>
        )}
        <EditProductButton id={p.id} initial={toFormValues(p)} />
      </PageHeader>
      <div className="flex-1 bg-card">
        <dl className="flex gap-12 border-b px-6 py-4">
          <Info label="Giá" strong>{formatVND(p.sale_price)}</Info>
          <Info label="Hoa hồng" strong>{pct(p.commission_rate)}</Info>
          <Info label="Ước tính" strong>{formatVND(p.estimated_commission)}</Info>
          <Info label="Điểm">
            <ScoreBadge score={p.score} withLabel />
          </Info>
          <Info label="Trạng thái">
            <StatusSelect id={p.id} status={p.status} />
          </Info>
        </dl>

        <Tabs value={tab}>
          <TabsList className="border-b px-6">
            {TABS.map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                nativeButton={false}
                render={<Link href={`/products/${p.id}?tab=${t.value}`} replace />}
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value={tab}>
            {tab === "overview" && <Overview p={p} />}
            {tab === "videos" && (
              <EmptyState icon={VideoIcon} title="Chưa có video liên quan" description="Phần liên kết video chưa làm xong." />
            )}
            {tab === "history" && <History id={p.id} />}
            {tab === "notes" && (
              <div className="px-6 py-5">
                <NotesForm id={p.id} initial={p.notes ?? ""} />
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Đang tải sản phẩm">
      <div className="flex h-[52px] items-center border-b bg-card px-6">
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="flex gap-12 border-b bg-card px-6 py-6">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-5 w-24" />
        ))}
      </div>
    </div>
  );
}

export default function ProductDetailPage(props: PageProps<"/products/[id]">) {
  return (
    // Suspense: params + query DB là dữ liệu runtime (cacheComponents)
    <Suspense fallback={<DetailSkeleton />}>
      <ProductDetail params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
