import Link from "next/link";
import { cache, Suspense } from "react";
import { SearchIcon, VideoIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ListArea } from "@/components/list-area";
import { PageHeader } from "@/components/page-header";
import { ALL } from "@/components/products/meta";
import { ProductPanelSkeleton, ProductsSkeleton } from "@/components/products/products-skeleton";
import { AddButton } from "@/components/quick-add";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { videosHref, type VideosView } from "@/components/videos/meta";
import { VideoRowActions } from "@/components/videos/video-dialogs";
import { VideoPanel } from "@/components/videos/video-panel";
import { VideoThumb } from "@/components/videos/video-thumb";
import { VideosToolbar } from "@/components/videos/videos-toolbar";
import { sql } from "@/lib/db";
import { engagementRate, type VideoCounts } from "@/lib/metrics";
import { CONTENT_TYPE_LABELS, CONTENT_TYPES, HOOK_TYPE_LABELS, HOOK_TYPES, type HookType } from "@/lib/schemas";
import { cn, formatCompact, formatDate, formatDecimal, formatPercent, likePattern } from "@/lib/utils";
import { videoName, type VideoRow } from "@/lib/videos";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function VideoList({ searchParams }: { searchParams: PageProps<"/videos">["searchParams"] }) {
  const sp = await searchParams;
  const q = one(sp.q).trim();
  const category = one(sp.category) || null;
  const type = CONTENT_TYPES.find((t) => t === one(sp.type)) ?? null;
  const hook = HOOK_TYPES.find((t) => t === one(sp.hook)) ?? null;
  const analyzed = (["yes", "no"] as const).find((a) => a === one(sp.analyzed)) ?? null;
  const id = one(sp.id) || null;
  const view: VideosView = {
    q,
    category: category ?? ALL,
    type: type ?? ALL,
    hook: hook ?? ALL,
    analyzed: analyzed ?? ALL,
    id,
  };
  const pattern = likePattern(q);

  const [rows, categories] = await Promise.all([
    // Loại Hook lấy theo lần phân tích mới nhất
    sql<(VideoRow & VideoCounts & { analyzed: boolean; hook_type: HookType | null })[]>`
      select videos.*, m.views::float8, m.likes::float8, m.comments::float8, m.shares::float8,
        a.video_id is not null as analyzed, a.hook_type
      from videos left join video_latest_metrics m on m.video_id = videos.id
        left join lateral (
          select video_id, hook_type from video_analyses
          where video_id = videos.id order by created_at desc limit 1
        ) a on true
      where true
        ${q ? sql`and (title ilike ${pattern} or creator_name ilike ${pattern})` : sql``}
        ${category ? sql`and category = ${category}` : sql``}
        ${type ? sql`and content_type = ${type}` : sql``}
        ${hook ? sql`and a.hook_type = ${hook}` : sql``}
        ${analyzed ? sql`and (a.video_id is not null) = ${analyzed === "yes"}` : sql``}
      order by created_at desc`,
    sql<{ category: string }[]>`
      select distinct category from videos where category is not null order by category`,
  ]);

  return (
    <>
      <VideosToolbar view={view} categories={categories.map((c) => c.category)} />
      <div className="flex min-h-0 flex-1">
        <ListArea>
          {rows.length === 0 ? (
            q || category || type || hook || analyzed ? (
              <EmptyState
                icon={SearchIcon}
                title={q ? `Không có video nào khớp “${q}”` : "Không có video nào khớp bộ lọc"}
                description="Thử từ khác hoặc xóa bộ lọc để xem lại tất cả video."
              >
                <Link
                  href={videosHref({ q: "", category: ALL, type: ALL, hook: ALL, analyzed: ALL, id })}
                  replace
                  scroll={false}
                  className={buttonVariants({ variant: "outline" })}
                >
                  Xóa bộ lọc
                </Link>
              </EmptyState>
            ) : (
              <EmptyState
                icon={VideoIcon}
                title="Chưa có video nào"
                description="Dán link một video TikTok hay để lưu làm tham khảo."
              >
                <AddButton label="Thêm video" />
              </EmptyState>
            )
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Video</TableHead>
                  {!id && (
                    <>
                      <TableHead>Loại nội dung</TableHead>
                      <TableHead>Danh mục</TableHead>
                    </>
                  )}
                  <TableHead className="text-right">Lượt xem</TableHead>
                  <TableHead className="text-right">Tương tác</TableHead>
                  {!id && <TableHead>Loại Hook</TableHead>}
                  <TableHead>Phân tích</TableHead>
                  {!id && (
                    <>
                      <TableHead className="text-right">Ngày lưu</TableHead>
                      <TableHead>
                        <span className="sr-only">Thao tác</span>
                      </TableHead>
                    </>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((v) => {
                  const name = videoName(v);
                  const open = v.id === id;
                  return (
                    <TableRow
                      key={v.id}
                      className={cn(
                        "cursor-pointer has-[[data-row-link]:focus-visible]:outline-2 has-[[data-row-link]:focus-visible]:-outline-offset-2 has-[[data-row-link]:focus-visible]:outline-ring",
                        open && "bg-accent hover:bg-accent",
                      )}
                    >
                      <TableCell className="w-full max-w-0">
                        <div className="flex items-center gap-2.5">
                          <VideoThumb path={v.thumbnail_path} />
                          <p className="min-w-0 truncate" title={v.title ?? undefined}>
                            {/* Đang mở bảng mà chọn dòng khác thì thay URL, để nút Back đóng bảng chứ không lùi từng video */}
                            <Link
                              href={videosHref({ ...view, id: v.id })}
                              replace={id !== null}
                              scroll={false}
                              data-row-link
                              aria-current={open || undefined}
                              className="font-semibold outline-none hover:text-accent-foreground"
                            >
                              {name}
                            </Link>
                            {v.title && v.creator_name && (
                              <span className="text-muted-foreground"> {v.creator_name}</span>
                            )}
                          </p>
                        </div>
                      </TableCell>
                      {!id && (
                        <>
                          <TableCell>{v.content_type ? CONTENT_TYPE_LABELS[v.content_type] : "—"}</TableCell>
                          <TableCell>
                            <span className="block max-w-40 truncate">{v.category ?? "—"}</span>
                          </TableCell>
                        </>
                      )}
                      <TableCell
                        className="text-right tabular-nums"
                        title={v.views === null ? undefined : formatDecimal(v.views)}
                      >
                        {formatCompact(v.views)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatPercent(engagementRate(v))}</TableCell>
                      {!id && <TableCell>{v.hook_type ? HOOK_TYPE_LABELS[v.hook_type] : "—"}</TableCell>}
                      <TableCell className={v.analyzed ? undefined : "text-muted-foreground"}>
                        {v.analyzed ? "Rồi" : "Chưa"}
                      </TableCell>
                      {!id && (
                        <>
                          <TableCell className="text-right tabular-nums">{formatDate(v.created_at)}</TableCell>
                          <TableCell>
                            <VideoRowActions video={v} />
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
          <Suspense fallback={<ProductPanelSkeleton label="Đang tải video" />}>
            <VideoPanel id={id} closeHref={videosHref({ ...view, id: null })} />
          </Suspense>
        )}
      </div>
    </>
  );
}

// Dùng ở hai chỗ trên đầu trang, `cache` để chỉ query một lần mỗi request.
const countVideos = cache(async () => {
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from videos`;
  return n;
});

async function VideoCount() {
  return await countVideos();
}

// Bảng bên phải đang mở hoặc danh sách trống thì nút ở đầu trang chuyển sang kiểu viền.
async function HeaderAddButton({ searchParams }: Pick<PageProps<"/videos">, "searchParams">) {
  const [sp, count] = await Promise.all([searchParams, countVideos()]);
  return <AddButton label="Thêm video" variant={one(sp.id) || count === 0 ? "outline" : "default"} />;
}

export default function VideosPage(props: PageProps<"/videos">) {
  return (
    // Cao đúng một màn hình: danh sách và bảng bên phải cuộn riêng
    <div className="flex h-screen flex-col">
      <PageHeader
        title="Video"
        count={
          <Suspense>
            <VideoCount />
          </Suspense>
        }
      >
        <Suspense>
          <HeaderAddButton searchParams={props.searchParams} />
        </Suspense>
      </PageHeader>
      <Suspense fallback={<ProductsSkeleton label="Đang tải video" />}>
        <VideoList searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
