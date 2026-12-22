import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { ArrowLeftIcon, ExternalLinkIcon, ImageIcon } from "lucide-react";
import { z } from "zod";
import { HistoryChart } from "@/components/products/history-chart";
import { STATUS_META } from "@/components/products/meta";
import { NotesForm } from "@/components/products/notes-form";
import { EditProductButton } from "@/components/products/product-dialogs";
import { ScoreBadge } from "@/components/products/score-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { sql } from "@/lib/db";
import { toFormValues, type ProductRow } from "@/lib/products";
import type { ProductStatus } from "@/lib/schemas";
import { cn, formatVND } from "@/lib/utils";

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "videos", label: "Videos" },
  { value: "history", label: "History" },
  { value: "notes", label: "Notes" },
] as const;
type Tab = (typeof TABS)[number]["value"];

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const pct = (v: string | null) => (v === null ? "—" : `${Number(v)}%`);
const num = (v: string | null) => (v === null ? "—" : new Intl.NumberFormat("vi-VN").format(Number(v)));
const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

type HistoryRow = {
  sale_price: string | null;
  commission_rate: string | null;
  sold_count: string | null;
  status: ProductStatus | null;
  recorded_at: Date;
};

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl border bg-card px-4 py-3 shadow-sm">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-xl font-bold tabular-nums", tone)}>{value}</p>
    </div>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words">{children}</dd>
    </div>
  );
}

function Overview({ p }: { p: ProductRow }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <Card>
        <CardHeader>
          <CardTitle>Thông tin sản phẩm</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
            <Info label="Link sản phẩm">
              {p.product_url ? (
                <a href={p.product_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  {p.product_url}
                </a>
              ) : (
                "—"
              )}
            </Info>
            <Info label="TikTok product ID">{p.tiktok_product_id ?? "—"}</Info>
            <Info label="Shop">{p.shop_name ?? "—"}</Info>
            <Info label="Category">{p.category ?? "—"}</Info>
            <Info label="Giá gốc">{formatVND(p.original_price)}</Info>
            <Info label="Giá bán">{formatVND(p.sale_price)}</Info>
            <Info label="% hoa hồng">{pct(p.commission_rate)}</Info>
            <Info label="Hoa hồng ước tính">{formatVND(p.estimated_commission)}</Info>
            <Info label="Rating">{p.rating === null ? "—" : `${Number(p.rating)} / 5`}</Info>
            <Info label="Đã bán">{num(p.sold_count)}</Info>
            <Info label="Tạo lúc">{dateTime.format(p.created_at)}</Info>
            <Info label="Cập nhật lúc">{dateTime.format(p.updated_at)}</Info>
          </dl>
        </CardContent>
      </Card>
      <div className="grid content-start gap-4">
        {p.image_path && (
          <Card>
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh local qua /api/files, không cần tối ưu */}
            <img src={`/api/files/${encodeURIComponent(p.image_path)}`} alt={p.name} className="w-full object-cover" />
          </Card>
        )}
        {/* Chỗ của khối "Chấm điểm" — phase 04 */}
        <Card>
          <CardHeader>
            <CardTitle>Chấm điểm</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground">Chưa có điểm. Tính năng chấm điểm sẽ có ở phase sau.</CardContent>
        </Card>
      </div>
    </div>
  );
}

async function History({ id }: { id: string }) {
  const rows = await sql<HistoryRow[]>`
    select sale_price, commission_rate, sold_count, status, recorded_at
    from product_history where product_id = ${id} order by recorded_at, id`;

  const chart = rows.map((r) => ({
    label: dateTime.format(r.recorded_at),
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

  const cell = (row: (typeof table)[number], key: (typeof keys)[number], text: string) => (
    <TableCell className={cn("tabular-nums", row.changed.has(key) && "bg-amber-50 font-semibold text-amber-900")}>
      {text}
      {row.changed.has(key) && <span className="sr-only"> (đã đổi so với lần trước)</span>}
    </TableCell>
  );

  return (
    <div className="grid gap-4">
      <Card>
        <CardContent>
          <HistoryChart data={chart} />
        </CardContent>
      </Card>
      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Thời điểm</TableHead>
              <TableHead>Giá bán</TableHead>
              <TableHead>% hoa hồng</TableHead>
              <TableHead>Đã bán</TableHead>
              <TableHead>Trạng thái</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {table.map((row) => (
              <TableRow key={row.i}>
                <TableCell className="text-muted-foreground tabular-nums">{dateTime.format(row.r.recorded_at)}</TableCell>
                {cell(row, "sale_price", formatVND(row.r.sale_price))}
                {cell(row, "commission_rate", pct(row.r.commission_rate))}
                {cell(row, "sold_count", num(row.r.sold_count))}
                {cell(row, "status", row.r.status ? STATUS_META[row.r.status].label : "—")}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">
        Ô màu vàng là giá trị đã đổi so với lần ghi trước. Chỉ giá bán, % hoa hồng, đã bán và trạng thái được ghi lịch sử.
      </p>
    </div>
  );
}

async function ProductDetail({ params, searchParams }: Pick<PageProps<"/products/[id]">, "params" | "searchParams">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  // Id không phải uuid sẽ làm Postgres báo lỗi cú pháp thay vì trả 0 dòng.
  if (!z.uuid().safeParse(id).success) notFound();
  const [p] = await sql<ProductRow[]>`select * from products where id = ${id}`;
  if (!p) notFound();

  const tab: Tab = TABS.find((t) => t.value === one(sp.tab))?.value ?? "overview";

  return (
    <>
      <Link href="/products" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" aria-hidden /> Sản phẩm
      </Link>
      <header className="mb-6 border-b pb-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight">{p.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {p.shop_name && <span>{p.shop_name}</span>}
              {p.category && <Badge variant="secondary">{p.category}</Badge>}
              <Badge variant="outline" className={STATUS_META[p.status].className}>
                {STATUS_META[p.status].label}
              </Badge>
              {p.score !== null && (
                <span className="inline-flex items-center gap-1.5">
                  Điểm <ScoreBadge score={p.score} />
                </span>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            {p.product_url && (
              <a
                href={p.product_url}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
              >
                <ExternalLinkIcon /> Mở link
              </a>
            )}
            <EditProductButton id={p.id} initial={toFormValues(p)} />
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Stat label="Giá bán" value={formatVND(p.sale_price)} />
          <Stat label="% hoa hồng" value={pct(p.commission_rate)} />
          <Stat label="Hoa hồng ước tính" value={formatVND(p.estimated_commission)} tone="text-emerald-700" />
        </div>
      </header>

      <Tabs value={tab}>
        <TabsList variant="line" className="mb-4">
          {TABS.map((t) => (
            <TabsTrigger
              key={t.value}
              value={t.value}
              className="px-3"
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
            <div className="grid place-items-center rounded-xl border border-dashed bg-card py-16 text-muted-foreground">
              <ImageIcon className="mb-2 size-6" aria-hidden />
              Chưa có video liên kết
            </div>
          )}
          {tab === "history" && <History id={p.id} />}
          {tab === "notes" && <NotesForm id={p.id} initial={p.notes ?? ""} />}
        </TabsContent>
      </Tabs>
    </>
  );
}

export default function ProductDetailPage(props: PageProps<"/products/[id]">) {
  return (
    // Suspense: params + query DB là dữ liệu runtime (cacheComponents)
    <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải…</p>}>
      <ProductDetail params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
