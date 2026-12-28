import Link from "next/link";
import { cache, Suspense } from "react";
import { QuoteIcon, SearchIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { AddHookButton, HookActions } from "@/components/hooks/hook-dialogs";
import { HookGroup } from "@/components/hooks/hook-group";
import { HooksToolbar } from "@/components/hooks/hooks-toolbar";
import { hooksHref, type HooksView } from "@/components/hooks/meta";
import { ListArea } from "@/components/list-area";
import { PageHeader } from "@/components/page-header";
import { ALL } from "@/components/products/meta";
import { ProductsSkeleton } from "@/components/products/products-skeleton";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sql } from "@/lib/db";
import type { HookRow } from "@/lib/hooks";
import { HOOK_TYPE_LABELS, HOOK_TYPES } from "@/lib/schemas";
import { likePattern } from "@/lib/utils";
import { videoName, type VideoRow } from "@/lib/videos";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

type Row = HookRow & Pick<VideoRow, "title" | "creator_name">;

function HookTableRow({ hook: h }: { hook: Row }) {
  const source = videoName(h);
  return (
    <TableRow className="cursor-pointer has-[[data-row-link]:focus-visible]:outline-2 has-[[data-row-link]:focus-visible]:-outline-offset-2 has-[[data-row-link]:focus-visible]:outline-ring">
      <TableCell className="w-full max-w-0">
        <p className="truncate text-base" title={h.hook_text}>
          {h.hook_text}
        </p>
      </TableCell>
      <TableCell>
        <span className="block max-w-32 truncate" title={h.category ?? undefined}>
          {h.category ?? "—"}
        </span>
      </TableCell>
      <TableCell>
        <span className="block max-w-48 truncate" title={h.context ?? undefined}>
          {h.context ?? "—"}
        </span>
      </TableCell>
      <TableCell>
        {h.video_id ? (
          <Link
            href={`/videos?id=${h.video_id}`}
            title={source}
            className="block max-w-40 truncate rounded-sm font-medium hover:text-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            {source}
          </Link>
        ) : (
          "—"
        )}
      </TableCell>
      <TableCell>
        <HookActions hook={h} />
      </TableCell>
    </TableRow>
  );
}

async function HookList({ searchParams }: { searchParams: PageProps<"/hooks">["searchParams"] }) {
  const sp = await searchParams;
  const q = one(sp.q).trim();
  const type = HOOK_TYPES.find((t) => t === one(sp.type)) ?? null;
  const category = one(sp.category) || null;
  const favorite = one(sp.favorite) === "1";
  const view: HooksView = { q, type: type ?? ALL, category: category ?? ALL, favorite: favorite ? "1" : ALL };
  const pattern = likePattern(q);

  const [rows, categories] = await Promise.all([
    sql<Row[]>`
      select h.*, v.title, v.creator_name
      from hooks h left join videos v on v.id = h.video_id
      where true
        ${q ? sql`and (h.hook_text ilike ${pattern} or h.context ilike ${pattern})` : sql``}
        ${type ? sql`and h.hook_type = ${type}` : sql``}
        ${category ? sql`and h.category = ${category}` : sql``}
        ${favorite ? sql`and h.is_favorite` : sql``}
      order by h.created_at desc`,
    sql<{ category: string }[]>`
      select distinct category from hooks where category is not null order by category`,
  ]);

  return (
    <>
      <HooksToolbar view={view} categories={categories.map((c) => c.category)} />
      <div className="flex min-h-0 flex-1">
        <ListArea>
          {rows.length === 0 ? (
            q || type || category || favorite ? (
              <EmptyState
                icon={SearchIcon}
                title={q ? `Không có Hook nào khớp “${q}”` : "Không có Hook nào khớp bộ lọc"}
                description="Thử từ khác hoặc xóa bộ lọc để xem lại tất cả Hook."
              >
                <Link
                  href={hooksHref({ q: "", type: ALL, category: ALL, favorite: ALL })}
                  replace
                  scroll={false}
                  className={buttonVariants({ variant: "outline" })}
                >
                  Xóa bộ lọc
                </Link>
              </EmptyState>
            ) : (
              <EmptyState
                icon={QuoteIcon}
                title="Chưa có Hook nào"
                description="Lưu lại câu mở đầu hay để dùng cho kịch bản. Muốn ghi cả video nguồn thì thêm từ bảng của video đó."
              >
                <AddHookButton />
              </EmptyState>
            )
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Hook</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead>Dùng khi</TableHead>
                  <TableHead>Video nguồn</TableHead>
                  <TableHead>
                    <span className="sr-only">Thao tác</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              {[...HOOK_TYPES, null].map((t) => {
                const group = rows.filter((h) => h.hook_type === t);
                return (
                  group.length > 0 && (
                    <HookGroup
                      key={t ?? "none"}
                      label={t ? HOOK_TYPE_LABELS[t] : "Chưa chọn loại"}
                      count={group.length}
                      columns={5}
                    >
                      {group.map((h) => (
                        <HookTableRow key={h.id} hook={h} />
                      ))}
                    </HookGroup>
                  )
                );
              })}
            </Table>
          )}
        </ListArea>
      </div>
    </>
  );
}

// Dùng ở hai chỗ trên đầu trang, `cache` để chỉ query một lần mỗi request.
const countHooks = cache(async () => {
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from hooks`;
  return n;
});

async function HookCount() {
  return await countHooks();
}

// Danh sách trống đã có nút chính riêng.
async function HeaderAddButton() {
  return <AddHookButton variant={(await countHooks()) === 0 ? "outline" : "default"} />;
}

export default function HooksPage(props: PageProps<"/hooks">) {
  return (
    <div className="flex h-screen flex-col">
      <PageHeader
        title="Hook"
        count={
          <Suspense>
            <HookCount />
          </Suspense>
        }
      >
        <Suspense>
          <HeaderAddButton />
        </Suspense>
      </PageHeader>
      <Suspense fallback={<ProductsSkeleton label="Đang tải Hook" />}>
        <HookList searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
