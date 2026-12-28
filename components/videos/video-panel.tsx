import Link from "next/link";
import { ExternalLinkIcon, SearchXIcon } from "lucide-react";
import { z } from "zod";
import { EmptyState } from "@/components/empty-state";
import { AddHookButton, HookActions } from "@/components/hooks/hook-dialogs";
import { CreateIdeaButton } from "@/components/ideas/create-idea-button";
import { NotesForm } from "@/components/products/notes-form";
import { RelatedItems } from "@/components/related-items";
import { Info, PanelSection, SidePanel } from "@/components/side-panel";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { sql } from "@/lib/db";
import { linkKind } from "@/lib/links";
import type { HookRow } from "@/lib/hooks";
import { engagementRate } from "@/lib/metrics";
import { productsOfVideo } from "@/lib/related";
import { CONTENT_TYPE_LABELS, HOOK_TYPE_LABELS, VideoAnalysisSchema } from "@/lib/schemas";
import { formatDateTime, formatDecimal, formatPercent } from "@/lib/utils";
import { videoName, type SavedAnalysis, type VideoRow } from "@/lib/videos";
import { MetricsForm } from "./metrics-form";
import { VideoAnalysisSection } from "./video-analysis";
import { VideoPanelActions } from "./video-dialogs";
import { VideoThumb } from "./video-thumb";

type MetricsRow = {
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number | null;
  recorded_at: Date;
  stale: boolean;
};

function Metrics({ latest }: { latest: MetricsRow | undefined }) {
  if (!latest) return <p className="px-6 pb-4 text-muted-foreground">Chưa có số liệu. Xem trên TikTok rồi nhập vào đây.</p>;
  return (
    <div className="grid gap-4 px-6 pb-4">
      <dl className="grid grid-cols-3 gap-4">
        <Info label="Lượt xem">{formatDecimal(latest.views)}</Info>
        <Info label="Thích">{formatDecimal(latest.likes)}</Info>
        <Info label="Bình luận">{formatDecimal(latest.comments)}</Info>
        <Info label="Chia sẻ">{formatDecimal(latest.shares)}</Info>
        <Info label="Lưu">{formatDecimal(latest.saves)}</Info>
        <Info label="Tương tác">{formatPercent(engagementRate(latest))}</Info>
      </dl>
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        Cập nhật lúc {formatDateTime(latest.recorded_at)}
        {latest.stale && <Badge variant="warning">Dữ liệu cũ, quá 7 ngày</Badge>}
      </p>
    </div>
  );
}

function SavedHooks({ hooks, video }: { hooks: HookRow[]; video: VideoRow }) {
  return (
    <div className="grid gap-2 pb-4">
      {hooks.length === 0 ? (
        <p className="px-6 text-muted-foreground">Chưa lưu Hook nào từ video này.</p>
      ) : (
        <ul>
          {hooks.map((h) => (
            <li key={h.id} className="grid gap-1 px-6 py-2">
              <p className="text-base break-words">{h.hook_text}</p>
              <div className="flex items-center gap-2">
                {h.hook_type && <Badge>{HOOK_TYPE_LABELS[h.hook_type]}</Badge>}
                <span className="min-w-0 flex-1 truncate text-muted-foreground" title={h.context ?? undefined}>
                  {h.context}
                </span>
                <HookActions hook={h} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="px-6">
        <AddHookButton variant="outline" video={{ id: video.id, category: video.category }} />
      </div>
    </div>
  );
}

async function analysesOfVideo(id: string): Promise<SavedAnalysis[]> {
  const rows = await sql<(Omit<SavedAnalysis, "analysis"> & { analysis: unknown })[]>`
    select id, transcript, ai_model, created_at,
      result || jsonb_build_object('hook_text', hook_text, 'hook_type', hook_type, 'selling_angle', selling_angle) as analysis,
      exists (select 1 from hooks where analysis_id = a.id) as hook_saved
    from video_analyses a where video_id = ${id} order by created_at desc`;
  // Bản lưu theo khuôn khác thì bỏ qua, không làm hỏng cả bảng
  return rows.flatMap((r) => {
    const p = VideoAnalysisSchema.safeParse(r.analysis);
    return p.success ? [{ ...r, analysis: p.data }] : [];
  });
}

/** Nội dung bảng bên phải của /videos?id=… */
export async function VideoPanel({ id, closeHref }: { id: string; closeHref: string }) {
  // Id không phải uuid sẽ làm Postgres báo lỗi cú pháp thay vì trả 0 dòng.
  const valid = z.uuid().safeParse(id).success;
  const [[v], [latest], products, hooks, analyses] = valid
    ? await Promise.all([
        sql<VideoRow[]>`select * from videos where id = ${id}`,
        sql<MetricsRow[]>`
          select views::float8, likes::float8, comments::float8, shares::float8, saves::float8, recorded_at,
            recorded_at < now() - interval '7 days' as stale
          from video_latest_metrics where video_id = ${id}`,
        productsOfVideo(id),
        sql<HookRow[]>`select * from hooks where video_id = ${id} order by created_at desc`,
        analysesOfVideo(id),
      ])
    : [[], [], [], [], []];

  if (!v) {
    return (
      <SidePanel label="Chi tiết video" closeHref={closeHref} title="Không tìm thấy video">
        <EmptyState
          icon={SearchXIcon}
          title="Video này không có"
          description="Link không đúng hoặc video đã bị xóa. Chọn một video khác trong danh sách."
        >
          <Link href={closeHref} replace scroll={false} className={buttonVariants({ variant: "outline" })}>
            Đóng bảng
          </Link>
        </EmptyState>
      </SidePanel>
    );
  }

  const name = videoName(v);
  return (
    <SidePanel
      label={`Chi tiết ${name}`}
      closeHref={closeHref}
      title={name}
      header={
        <div className="flex gap-4">
          <VideoThumb path={v.thumbnail_path} large />
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
            <dl className="grid grid-cols-3 gap-4">
              <Info label="Người đăng">{v.creator_name ?? "—"}</Info>
              <Info label="Loại nội dung">{v.content_type ? CONTENT_TYPE_LABELS[v.content_type] : "—"}</Info>
              <Info label="Danh mục">{v.category ?? "—"}</Info>
            </dl>
            <div className="flex items-center gap-2">
              <a
                href={v.video_url}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
              >
                <ExternalLinkIcon aria-hidden /> {linkKind(v.video_url) === "video" ? "Mở TikTok" : "Mở link"}
              </a>
              <VideoPanelActions key={v.id} video={v} closeHref={closeHref} />
              {/* Kiểu viền: nút chính của bảng này là Phân tích */}
              <CreateIdeaButton key={`idea-${v.id}`} variant="outline" idea={{ title: `Theo “${name}”`, video_id: v.id }} />
            </div>
          </div>
        </div>
      }
    >
      <PanelSection title="Phân tích">
        <VideoAnalysisSection key={v.id} video={{ id: v.id, category: v.category }} analyses={analyses} />
      </PanelSection>
      <PanelSection title="Số liệu">
        <Metrics latest={latest} />
        <MetricsForm key={v.id} id={v.id} />
      </PanelSection>
      <PanelSection title="Sản phẩm liên quan">
        <RelatedItems key={v.id} kind="product" ownerId={v.id} items={products} />
      </PanelSection>
      <PanelSection title="Hook đã lưu">
        <SavedHooks hooks={hooks} video={v} />
      </PanelSection>
      <PanelSection title="Ghi chú">
        <NotesForm kind="video" key={v.id} id={v.id} name={name} initial={v.notes ?? ""} />
      </PanelSection>
    </SidePanel>
  );
}
