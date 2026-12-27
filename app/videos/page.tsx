import Link from "next/link";
import { cache, Suspense } from "react";
import { ExternalLinkIcon, PencilIcon, SearchIcon, VideoIcon } from "lucide-react";
import { z } from "zod";
import { EmptyState } from "@/components/empty-state";
import { ListArea } from "@/components/list-area";
import { PageHeader } from "@/components/page-header";
import { ALL } from "@/components/products/meta";
import { ProductsSkeleton } from "@/components/products/products-skeleton";
import { AddVideoButton } from "@/components/quick-add";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { videosHref, type VideosView } from "@/components/videos/meta";
import { DeleteVideoButton, VideoDialog } from "@/components/videos/video-dialogs";
import { VideoThumb } from "@/components/videos/video-thumb";
import { VideosToolbar } from "@/components/videos/videos-toolbar";
import { sql } from "@/lib/db";
import { CONTENT_TYPES, isContentType } from "@/lib/schemas";
import { cn, formatDate, likePattern, one } from "@/lib/utils";
import { videoTitle, type VideoRow } from "@/lib/videos";

/** Video đang mở; tìm riêng vì có thể nằm ngoài bộ lọc. */
async function OpenVideo({ id, closeHref }: { id: string; closeHref: string }) {
  // Id không phải uuid sẽ làm Postgres báo lỗi cú pháp thay vì trả 0 dòng.
  const [video] = z.uuid().safeParse(id).success
    ? await sql<VideoRow[]>`select * from videos where id = ${id}`
    : [];
  return <VideoDialog key={id} video={video ?? null} closeHref={closeHref} />;
}

async function VideoList({ searchParams }: Pick<PageProps<"/videos">, "searchParams">) {
  const sp = await searchParams;
  const q = one(sp.q).trim();
  const category = one(sp.category) || null;
  const type = isContentType(one(sp.type)) ? one(sp.type) : null;
  const id = one(sp.id) || null;
  const view: VideosView = { q, category: category ?? ALL, type: type ?? ALL, id };

  const [rows, categories] = await Promise.all([
    sql<VideoRow[]>`
      select * from videos
      where true
        ${q ? sql`and (title ilike ${likePattern(q)} or creator_name ilike ${likePattern(q)})` : sql``}
        ${category ? sql`and category = ${category}` : sql``}
        ${type ? sql`and content_type = ${type}` : sql``}
      order by created_at desc`,
    sql<{ category: string }[]>`
      select distinct category from videos where category is not null order by category`,
  ]);
  const filtered = Boolean(q || category || type);

  return (
    <>
      <VideosToolbar view={view} categories={categories.map((c) => c.category)} />
      <div className="flex min-h-0 flex-1">
        <ListArea>
          {rows.length === 0 ? (
            filtered ? (
              <EmptyState
                icon={SearchIcon}
                title={q ? `Không có video nào khớp “${q}”` : "Không có video nào khớp bộ lọc"}
                description="Thử từ khác hoặc xóa bộ lọc để xem lại tất cả video."
              >
                <Link
                  href={videosHref({ q: "", category: ALL, type: ALL, id })}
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
                description="Dán link một video TikTok đáng học để lưu làm tham khảo."
              >
                <AddVideoButton />
              </EmptyState>
            )
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Video</TableHead>
                  <TableHead>Loại nội dung</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead className="text-right">Ngày lưu</TableHead>
                  <TableHead>
                    <span className="sr-only">Thao tác</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((v) => {
                  const title = videoTitle(v);
                  const open = v.id === id;
                  const href = videosHref({ ...view, id: v.id });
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
                          <p className="min-w-0 truncate" title={v.creator_name ? `${title}, ${v.creator_name}` : title}>
                            <Link
                              href={href}
                              scroll={false}
                              data-row-link
                              aria-current={open || undefined}
                              className="font-semibold outline-none hover:text-accent-foreground"
                            >
                              {title}
                            </Link>
                            {v.creator_name && <span className="text-muted-foreground"> {v.creator_name}</span>}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>{v.content_type ? <Badge>{CONTENT_TYPES[v.content_type]}</Badge> : "—"}</TableCell>
                      <TableCell>{v.category ?? "—"}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatDate(v.created_at)}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <a
                            href={v.video_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Mở link gốc của ${title}`}
                            title="Mở link gốc"
                            className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                          >
                            <ExternalLinkIcon aria-hidden />
                          </a>
                          <Link
                            href={href}
                            scroll={false}
                            aria-label={`Sửa ${title}`}
                            title="Sửa"
                            className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                          >
                            <PencilIcon aria-hidden />
                          </Link>
                          <DeleteVideoButton id={v.id} name={title} />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </ListArea>
      </div>
      {id && (
        <Suspense>
          <OpenVideo id={id} closeHref={videosHref({ ...view, id: null })} />
        </Suspense>
      )}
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

// Danh sách trống đã có nút chính riêng.
async function HeaderAddButton() {
  return <AddVideoButton variant={(await countVideos()) === 0 ? "outline" : "default"} />;
}

export default function VideosPage(props: PageProps<"/videos">) {
  return (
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
          <HeaderAddButton />
        </Suspense>
      </PageHeader>
      <Suspense fallback={<ProductsSkeleton label="Đang tải video" />}>
        <VideoList searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
