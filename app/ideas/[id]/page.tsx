import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { z } from "zod";
import { renameIdea } from "@/app/ideas/actions";
import { BriefTab } from "@/components/ideas/brief-form";
import { WorkspaceActions } from "@/components/ideas/idea-actions";
import { StageBar } from "@/components/ideas/stage-bar";
import { WorkspaceNextStep, WorkspaceTabs } from "@/components/ideas/workspace-tabs";
import { InlineEdit } from "@/components/products/inline-field";
import { NotesForm } from "@/components/products/notes-form";
import { ScoreBadge } from "@/components/products/score-badge";
import { RelatedItems } from "@/components/related-items";
import { Info } from "@/components/side-panel";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { sql } from "@/lib/db";
import { nextStep, type IdeaRow } from "@/lib/ideas";
import { ideaColumns } from "@/lib/ideas-db";
import { productOfIdea, videosOfIdea } from "@/lib/related";
import { ContentBriefSchema } from "@/lib/schemas";
import { formatVND } from "@/lib/utils";

type Row = IdeaRow & {
  notes: string | null;
  brief: unknown;
  sale_price: string | null;
  estimated_commission: string | null;
  score: string | null;
};

type AnalysisRow = { video_id: string; hook_text: string | null; selling_angle: string | null; key_takeaway: string | null };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b">
      <h2 className="flex h-10 items-center px-6 text-base leading-5 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function VideoDetail({ id, analysis: a }: { id: string; analysis: AnalysisRow | undefined }) {
  if (!a)
    return (
      <div className="px-6 pt-1 pb-3">
        <Link href={`/videos?id=${id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
          Phân tích
        </Link>
      </div>
    );
  return (
    <dl className="grid gap-2 px-6 pt-1 pb-3">
      <Info label="Hook">{a.hook_text || "—"}</Info>
      <Info label="Góc bán">{a.selling_angle || "—"}</Info>
      <Info label="Điều rút ra">{a.key_takeaway || "—"}</Info>
    </dl>
  );
}

async function Workspace({ params }: { params: PageProps<"/ideas/[id]">["params"] }) {
  const { id } = await params;
  // Id không phải uuid sẽ làm Postgres báo lỗi cú pháp thay vì trả 0 dòng.
  if (!z.uuid().safeParse(id).success) notFound();
  const [[idea], product, videos, analyses] = await Promise.all([
    sql<Row[]>`
      select ${ideaColumns}, i.notes, i.brief, p.sale_price, p.estimated_commission, p.score
      from content_ideas i left join products p on p.id = i.product_id where i.id = ${id}`,
    productOfIdea(id),
    videosOfIdea(id),
    sql<AnalysisRow[]>`
      select distinct on (video_id) video_id, hook_text, selling_angle, result->>'key_takeaway' as key_takeaway
      from video_analyses where video_id in (select video_id from idea_videos where idea_id = ${id})
      order by video_id, created_at desc`,
  ]);
  if (!idea) notFound();

  const { notes, brief, sale_price, estimated_commission, score, ...row } = idea;
  return (
    // key theo ý tưởng: tên và Brief đang sửa của ý tưởng này không được mang sang ý tưởng khác
    <div key={id} data-workspace className="flex h-screen flex-col">
      <header className="flex h-[52px] shrink-0 items-center gap-6 border-b bg-card px-6">
        <h1 className="min-w-0 flex-1 text-xl font-semibold">
          <InlineEdit label="Tên ý tưởng" action={renameIdea.bind(null, id)} value={row.title}>
            {row.title}
          </InlineEdit>
        </h1>
        <div className="flex shrink-0 items-center gap-2">
          <WorkspaceActions idea={row} />
          <WorkspaceNextStep idea={row} />
        </div>
      </header>
      <div className="flex h-12 shrink-0 items-center border-b bg-card px-6">
        <StageBar stage={row.stage} dropped={row.dropped} />
      </div>
      <div className="flex min-h-0 flex-1">
        <aside aria-label="Chất liệu" className="relative w-80 shrink-0 overflow-y-auto border-r bg-card">
          <Section title="Sản phẩm">
            <RelatedItems
              forIdea
              kind="product"
              ownerId={id}
              items={product}
              details={Object.fromEntries(
                product.map((p) => [
                  p.id,
                  <dl key={p.id} className="grid grid-cols-2 gap-2 px-6 pt-1 pb-3">
                    <Info label="Giá">{formatVND(sale_price)}</Info>
                    <Info label="Hoa hồng ước tính">{formatVND(estimated_commission)}</Info>
                    <Info label="Điểm">
                      <ScoreBadge score={score} withLabel />
                    </Info>
                  </dl>,
                ]),
              )}
            />
          </Section>
          <Section title="Video tham khảo">
            <RelatedItems
              forIdea
              kind="video"
              ownerId={id}
              items={videos}
              details={Object.fromEntries(
                videos.map((v) => [
                  v.id,
                  <VideoDetail key={v.id} id={v.id} analysis={analyses.find((a) => a.video_id === v.id)} />,
                ]),
              )}
            />
          </Section>
          <Section title="Ghi chú">
            <NotesForm kind="idea" id={id} name={row.title} initial={notes ?? ""} />
          </Section>
        </aside>
        <WorkspaceTabs
          brief={
            <BriefTab
              id={id}
              saved={ContentBriefSchema.safeParse(brief).data ?? null}
              primary={!row.dropped && nextStep(row)?.to === "brief"}
              notice={
                analyses.length > 0
                  ? null
                  : `Chưa có video tham khảo nào đã phân tích. Brief chỉ dựa trên ${product.length > 0 ? "thông tin sản phẩm" : "tên ý tưởng và ghi chú"}.`
              }
            />
          }
        />
      </div>
    </div>
  );
}

function WorkspaceSkeleton() {
  return (
    <div role="status" aria-label="Đang tải ý tưởng" className="flex h-screen flex-col">
      <div className="flex h-[52px] shrink-0 items-center justify-between border-b bg-card px-6">
        <Skeleton className="h-5 w-64" />
        <Skeleton className="h-8 w-32" />
      </div>
      <div className="flex h-12 shrink-0 items-center border-b bg-card px-6">
        <Skeleton className="h-7 w-96" />
      </div>
      <div className="flex min-h-0 flex-1 bg-card">
        <div className="grid w-80 shrink-0 content-start gap-4 border-r px-6 py-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-8" />
          ))}
        </div>
        <div className="grid max-w-[720px] flex-1 content-start gap-4 px-6 py-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function IdeaPage(props: PageProps<"/ideas/[id]">) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <Workspace params={props.params} />
    </Suspense>
  );
}
