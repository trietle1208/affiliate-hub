import Link from "next/link";
import { ExternalLinkIcon, SearchXIcon } from "lucide-react";
import { z } from "zod";
import { EmptyState } from "@/components/empty-state";
import { CreateIdeaButton } from "@/components/ideas/create-idea-button";
import { STAGE_TONES } from "@/components/ideas/meta";
import { DroppedBadge } from "@/components/ideas/stage-bar";
import { RelatedItems } from "@/components/related-items";
import { Info, PanelSection, SidePanel } from "@/components/side-panel";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getCriteria } from "@/lib/criteria";
import { sql } from "@/lib/db";
import { STAGE_LABELS, type IdeaRow } from "@/lib/ideas";
import { toFormValues, type ProductRow } from "@/lib/products";
import { videosOfProduct } from "@/lib/related";
import type { ProductStatus } from "@/lib/schemas";
import { cn, formatDateTime, formatDecimal, formatPercent, formatVND } from "@/lib/utils";
import { HistoryChart } from "./history-chart";
import { InlineField } from "./inline-field";
import { STATUS_META } from "./meta";
import { NotesForm } from "./notes-form";
import { PanelActions } from "./product-dialogs";
import { ScoreForm } from "./score-form";
import { StatusSelect } from "./status-select";

type HistoryRow = {
  sale_price: string | null;
  commission_rate: string | null;
  sold_count: string | null;
  status: ProductStatus | null;
  recorded_at: Date;
};

type ScoreRow = { total: string; breakdown: { criteria_id: string; rating: number }[]; created_at: Date };

function History({ rows }: { rows: HistoryRow[] }) {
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
      <span className={cn(row.changed.has(key) && "rounded-sm bg-tone-warning-bg px-1 py-0.5 font-semibold text-tone-warning-fg")}>
        {text}
      </span>
      {row.changed.has(key) && <span className="sr-only"> (đã đổi so với lần trước)</span>}
    </TableCell>
  );

  return (
    <>
      <div className="px-6 pb-4">
        <HistoryChart data={chart} />
      </div>
      {/* Đệm ô hẹp hơn bảng chính để đủ 5 cột trong 500px, kể cả giá hàng triệu */}
      <div className="border-t [&_td]:px-1 [&_th]:px-1">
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
                {cell(row, "commission_rate", formatPercent(row.r.commission_rate))}
                {cell(row, "sold_count", formatDecimal(row.r.sold_count))}
                {cell(row, "status", row.r.status ? STATUS_META[row.r.status].label : "—", false)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="px-6 py-3 text-xs text-muted-foreground">Ô tô nền là giá trị đã đổi so với lần ghi trước.</p>
    </>
  );
}

type IdeaItem = Pick<IdeaRow, "id" | "title" | "stage" | "dropped">;

function Ideas({ ideas }: { ideas: IdeaItem[] }) {
  if (ideas.length === 0) return <p className="px-6 pb-4 text-muted-foreground">Chưa có ý tưởng nào cho sản phẩm này.</p>;
  return (
    <ul className="pb-4">
      {ideas.map((i) => (
        <li key={i.id} className="flex min-h-8 items-center gap-2.5 px-6 py-1">
          <Link
            href={`/ideas/${i.id}`}
            title={i.title}
            className="min-w-0 truncate rounded-sm font-semibold hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            {i.title}
          </Link>
          <span className="ml-auto">
            {i.dropped ? <DroppedBadge /> : <Badge variant={STAGE_TONES[i.stage]}>{STAGE_LABELS[i.stage]}</Badge>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Nội dung bảng bên phải của /products?id=… */
export async function ProductPanel({ id, closeHref }: { id: string; closeHref: string }) {
  // Id không phải uuid sẽ làm Postgres báo lỗi cú pháp thay vì trả 0 dòng.
  const valid = z.uuid().safeParse(id).success;
  const [[p], history, [score], criteria, videos, ideas] = valid
    ? await Promise.all([
        sql<ProductRow[]>`select * from products where id = ${id}`,
        sql<HistoryRow[]>`
          select sale_price, commission_rate, sold_count, status, recorded_at
          from product_history where product_id = ${id} order by recorded_at, id`,
        sql<ScoreRow[]>`
          select total, breakdown, created_at from product_scores
          where product_id = ${id} order by created_at desc limit 1`,
        getCriteria(),
        videosOfProduct(id),
        sql<IdeaItem[]>`
          select id, title, stage, dropped_at is not null as dropped
          from content_ideas where product_id = ${id} order by dropped, created_at desc`,
      ])
    : [[], [], [], [], [], []];

  if (!p) {
    return (
      <SidePanel label="Chi tiết sản phẩm" closeHref={closeHref} title="Không tìm thấy sản phẩm">
        <EmptyState
          icon={SearchXIcon}
          title="Sản phẩm này không có"
          description="Link không đúng hoặc sản phẩm đã bị xóa. Chọn một sản phẩm khác trong danh sách."
        >
          <Link href={closeHref} replace scroll={false} className={buttonVariants({ variant: "outline" })}>
            Đóng bảng
          </Link>
        </EmptyState>
      </SidePanel>
    );
  }

  const form = toFormValues(p);
  const active = criteria.filter((c) => c.is_active);
  return (
    <SidePanel
      label={`Chi tiết ${p.name}`}
      closeHref={closeHref}
      title={p.name}
      header={
        <>
          <div className="flex items-center gap-2">
            <StatusSelect key={p.id} id={p.id} status={p.status} />
            <div className="ml-auto flex items-center gap-2">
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
              <PanelActions key={p.id} id={p.id} name={p.name} initial={form} closeHref={closeHref} />
              <CreateIdeaButton key={`idea-${p.id}`} idea={{ title: `Ý tưởng cho ${p.name}`, product_id: p.id }} />
            </div>
          </div>
          {/* key theo sản phẩm: ô đang sửa của sản phẩm này không được mang sang sản phẩm khác */}
          <dl key={p.id} className="grid grid-cols-[auto_auto_auto_minmax(0,1fr)] gap-6">
            <Info label="Giá" strong>
              <InlineField id={p.id} field="sale_price" value={form.sale_price ?? ""}>
                {formatVND(p.sale_price)}
              </InlineField>
            </Info>
            <Info label="Hoa hồng" strong>
              <InlineField id={p.id} field="commission_rate" value={form.commission_rate ?? ""}>
                {formatPercent(p.commission_rate)}
              </InlineField>
            </Info>
            <Info label="Ước tính" strong>
              {formatVND(p.estimated_commission)}
            </Info>
            <Info label="Danh mục">
              <InlineField id={p.id} field="category" value={form.category ?? ""}>
                {p.category ?? "—"}
              </InlineField>
            </Info>
          </dl>
        </>
      }
    >
      <PanelSection title="Chấm điểm">
        {active.length > 0 ? (
          <ScoreForm
            key={p.id}
            id={p.id}
            criteria={active}
            saved={
              score
                ? {
                    total: score.total,
                    at: formatDateTime(score.created_at),
                    ratings: Object.fromEntries(score.breakdown.map((b) => [b.criteria_id, b.rating])),
                  }
                : null
            }
          />
        ) : (
          <div className="grid justify-items-start gap-2 px-6 pb-4">
            <p className="text-muted-foreground">Chưa có tiêu chí nào đang dùng.</p>
            <Link href="/settings" className={buttonVariants({ variant: "outline" })}>
              Mở Cài đặt
            </Link>
          </div>
        )}
      </PanelSection>
      <PanelSection title="Ý tưởng">
        <Ideas ideas={ideas} />
      </PanelSection>
      <PanelSection title="Video liên quan">
        <RelatedItems key={p.id} kind="video" ownerId={p.id} items={videos} />
      </PanelSection>
      <PanelSection title="Lịch sử giá">
        <History rows={history} />
      </PanelSection>
      <PanelSection title="Ghi chú">
        <NotesForm kind="product" key={p.id} id={p.id} name={p.name} initial={p.notes ?? ""} />
      </PanelSection>
      <PanelSection title="Thông tin khác">
        <dl className="grid grid-cols-2 gap-4 px-6 pb-4">
          <Info label="Shop">{p.shop_name ?? "—"}</Info>
          <Info label="Mã sản phẩm TikTok">{p.tiktok_product_id ?? "—"}</Info>
          <Info label="Giá gốc">{formatVND(p.original_price)}</Info>
          <Info label="Đánh giá">{p.rating === null ? "—" : `${formatDecimal(p.rating)} / 5`}</Info>
          <Info label="Đã bán">{formatDecimal(p.sold_count)}</Info>
          <Info label="Tạo lúc">{formatDateTime(p.created_at)}</Info>
          <Info label="Cập nhật lúc">{formatDateTime(p.updated_at)}</Info>
        </dl>
      </PanelSection>
    </SidePanel>
  );
}
