import Link from "next/link";
import { cookies } from "next/headers";
import { cache, Suspense } from "react";
import { LightbulbIcon, SearchIcon } from "lucide-react";
import { z } from "zod";
import { EmptyState } from "@/components/empty-state";
import { HookGroup } from "@/components/hooks/hook-group";
import { NextStepButton } from "@/components/ideas/idea-actions";
import { IdeasToolbar } from "@/components/ideas/ideas-toolbar";
import { Kanban } from "@/components/ideas/kanban";
import { formatDays, ideasHref, LAYOUT_COOKIE, type IdeasLayout, type IdeasView } from "@/components/ideas/meta";
import { DroppedBadge } from "@/components/ideas/stage-bar";
import { ListArea } from "@/components/list-area";
import { PageHeader } from "@/components/page-header";
import { ALL } from "@/components/products/meta";
import { ProductsSkeleton } from "@/components/products/products-skeleton";
import { AddButton } from "@/components/quick-add";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sql } from "@/lib/db";
import { STAGE_LABELS, type IdeaRow } from "@/lib/ideas";
import { ideaColumns } from "@/lib/ideas-db";
import { IDEA_STAGES } from "@/lib/schemas";
import { formatDecimal, likePattern } from "@/lib/utils";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** `seconds`: tổng số giây của kịch bản mới nhất, chưa có thì theo cấu trúc của Brief. */
type Row = IdeaRow & { videos: number; seconds: number | null };

function IdeasTable({ rows }: { rows: Row[] }) {
  return (
    <ListArea>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Ý tưởng</TableHead>
            <TableHead>Sản phẩm</TableHead>
            <TableHead className="text-right">Video tham khảo</TableHead>
            <TableHead className="text-right">Thời lượng</TableHead>
            <TableHead className="text-right">Ở giai đoạn này</TableHead>
            <TableHead>Bước tiếp theo</TableHead>
          </TableRow>
        </TableHeader>
        {IDEA_STAGES.map((stage) => {
          const group = rows.filter((r) => r.stage === stage);
          return (
            group.length > 0 && (
              <HookGroup key={stage} label={STAGE_LABELS[stage]} count={group.length} columns={6}>
                {group.map((r) => (
                  <TableRow
                    key={r.id}
                    className="cursor-pointer has-[[data-row-link]:focus-visible]:outline-2 has-[[data-row-link]:focus-visible]:-outline-offset-2 has-[[data-row-link]:focus-visible]:outline-ring"
                  >
                    <TableCell className="w-full max-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/ideas/${r.id}`}
                          data-row-link
                          title={r.title}
                          className="min-w-0 truncate font-semibold outline-none hover:text-accent-foreground"
                        >
                          {r.title}
                        </Link>
                        {r.dropped && <DroppedBadge />}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="block max-w-56 truncate" title={r.product_name ?? undefined}>
                        {r.product_name ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{r.videos}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {r.seconds === null ? "—" : `${formatDecimal(r.seconds)} giây`}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatDays(r.days)}</TableCell>
                    <TableCell>
                      <NextStepButton idea={r} />
                    </TableCell>
                  </TableRow>
                ))}
              </HookGroup>
            )
          );
        })}
      </Table>
    </ListArea>
  );
}

async function IdeaList({ searchParams }: { searchParams: PageProps<"/ideas">["searchParams"] }) {
  const [sp, jar] = await Promise.all([searchParams, cookies()]);
  const layout: IdeasLayout = jar.get(LAYOUT_COOKIE)?.value === "kanban" ? "kanban" : "table";
  const q = one(sp.q).trim();
  const stage = IDEA_STAGES.find((s) => s === one(sp.stage)) ?? null;
  const product = z.uuid().safeParse(one(sp.product)).data ?? null;
  const dropped = one(sp.dropped) === "1";
  const view: IdeasView = { q, stage: stage ?? ALL, product: product ?? ALL, dropped: dropped ? "1" : ALL };

  const [rows, products] = await Promise.all([
    sql<Row[]>`
      select ${ideaColumns},
        (select count(*)::int from idea_videos where idea_id = i.id) as videos,
        (select sum((s->>'seconds')::float8) from jsonb_array_elements(coalesce(
          (select scenes from idea_scripts where idea_id = i.id order by created_at desc limit 1),
          i.brief->'structure')) s) as seconds
      from content_ideas i left join products p on p.id = i.product_id
      where true
        ${q ? sql`and i.title ilike ${likePattern(q)}` : sql``}
        ${stage ? sql`and i.stage = ${stage}` : sql``}
        ${product ? sql`and i.product_id = ${product}` : sql``}
        ${dropped ? sql`` : sql`and i.dropped_at is null`}
      order by i.stage_changed_at desc, i.created_at desc`,
    // Kèm sản phẩm đang lọc, để ô chọn vẫn hiện tên khi không còn ý tưởng nào của nó
    sql<{ id: string; name: string }[]>`
      select id, name from products
      where id in (select product_id from content_ideas) ${product ? sql`or id = ${product}` : sql``}
      order by name`,
  ]);

  const filtered = Boolean(q || stage || product || dropped);
  return (
    <>
      <IdeasToolbar
        view={view}
        layout={layout}
        products={Object.fromEntries(products.map((p) => [p.id, p.name]))}
      />
      {rows.length === 0 ? (
        filtered ? (
          <EmptyState
            icon={SearchIcon}
            title={q ? `Không có ý tưởng nào khớp “${q}”` : "Không có ý tưởng nào khớp bộ lọc"}
            description="Thử từ khác hoặc xóa bộ lọc để xem lại các ý tưởng đang làm."
          >
            <Link
              href={ideasHref({ q: "", stage: ALL, product: ALL, dropped: ALL })}
              replace
              scroll={false}
              className={buttonVariants({ variant: "outline" })}
            >
              Xóa bộ lọc
            </Link>
          </EmptyState>
        ) : (
          <EmptyState
            icon={LightbulbIcon}
            title="Chưa có ý tưởng nào đang làm"
            description="Ghi nhanh một câu, rồi gắn sản phẩm và viết Brief sau."
          >
            <AddButton label="Thêm ý tưởng" />
          </EmptyState>
        )
      ) : layout === "kanban" ? (
        <Kanban ideas={rows} />
      ) : (
        <div className="flex min-h-0 flex-1">
          <IdeasTable rows={rows} />
        </div>
      )}
    </>
  );
}

// Dùng ở hai chỗ trên đầu trang, `cache` để chỉ query một lần mỗi request.
const countIdeas = cache(async () => {
  const [{ n }] = await sql<{ n: number }[]>`
    select count(*)::int as n from content_ideas where dropped_at is null`;
  return n;
});

async function IdeaCount() {
  return await countIdeas();
}

// Danh sách trống đã có nút chính riêng.
async function HeaderAddButton() {
  return <AddButton label="Thêm ý tưởng" variant={(await countIdeas()) === 0 ? "outline" : "default"} />;
}

export default function IdeasPage(props: PageProps<"/ideas">) {
  return (
    <div className="flex h-screen flex-col">
      <PageHeader
        title="Ý tưởng"
        count={
          <Suspense>
            <IdeaCount />
          </Suspense>
        }
      >
        <Suspense>
          <HeaderAddButton />
        </Suspense>
      </PageHeader>
      <Suspense fallback={<ProductsSkeleton label="Đang tải ý tưởng" />}>
        <IdeaList searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
