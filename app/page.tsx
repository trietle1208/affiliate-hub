import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CalendarCheckIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ideasHref } from "@/components/ideas/meta";
import { PageHeader } from "@/components/page-header";
import { ALL } from "@/components/products/meta";
import { AddButton } from "@/components/quick-add";
import { PinnedTasks, Suggestions, TodaySection } from "@/components/today/task-lists";
import { Skeleton } from "@/components/ui/skeleton";
import { sql } from "@/lib/db";
import { STAGE_LABELS } from "@/lib/ideas";
import { IDEA_STAGES, type IdeaStage } from "@/lib/schemas";
import { localDay, rankTasks, type TaskKind } from "@/lib/today";
import { openTasks } from "@/lib/today-db";
import { videoName } from "@/lib/videos";

/** `title` là tên ý tưởng, sản phẩm hoặc video; `creator_name` chỉ có ở video. */
type Named = { task: TaskKind; target_id: string; title: string | null; creator_name: string | null };
type OpenRow = Named & { since: Date; hidden: boolean };
type PinRow = Named & { id: string; pinned_on: string; done: boolean };

const named = <T extends Named>({ title, creator_name, ...row }: T) => ({ ...row, name: videoName({ title, creator_name }) });

async function Today() {
  await connection(); // ngày hôm nay phải tính lúc mở trang
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [open, pins, stages] = await Promise.all([
    sql<OpenRow[]>`
      select t.*, exists (select from hidden_suggestions h where h.task = t.task and h.target_id = t.target_id) as hidden
      from (${openTasks}) t
      where not exists (
        select from today_pins p where p.task = t.task and p.target_id = t.target_id and p.done_at is null)`,
    // Việc của ý tưởng đã Bỏ hoặc sản phẩm đã Loại thì tạm không hiện, khôi phục là thấy lại
    sql<PinRow[]>`
      select t.id, t.task, t.target_id, t.pinned_on::text, t.done_at is not null as done,
        coalesce(i.title, p.name, v.title) as title, v.creator_name
      from today_pins t
      left join content_ideas i on i.id = t.target_id
      left join products p on p.id = t.target_id
      left join videos v on v.id = t.target_id
      where num_nonnulls(i.id, p.id, v.id) = 1
        and (t.done_at >= ${midnight}
          or (t.done_at is null and i.dropped_at is null and p.status is distinct from 'rejected'))
      order by t.done_at nulls first, t.pinned_on, i.stage_changed_at, t.id`,
    sql<{ stage: IdeaStage; n: number }[]>`
      select stage, count(*)::int as n from content_ideas where dropped_at is null group by stage`,
  ]);

  if (open.length === 0 && pins.length === 0 && stages.length === 0)
    return (
      <EmptyState
        icon={CalendarCheckIcon}
        title="Chưa có việc nào cho hôm nay"
        description="Thêm sản phẩm, video hoặc ý tưởng, app sẽ đề xuất bước tiếp theo."
      >
        <AddButton label="Thêm nhanh" />
      </EmptyState>
    );

  const tasks = rankTasks(open).map(({ task, target_id, title, creator_name, hidden }) => ({
    ...named({ task, target_id, title, creator_name }),
    hidden,
  }));
  return (
    <>
      <PinnedTasks pins={pins.map(named)} today={localDay(now)} />
      <Suggestions items={tasks.filter((t) => !t.hidden)} hidden={tasks.filter((t) => t.hidden)} />
      <TodaySection title="Quy trình">
        <ul className="grid grid-cols-5 divide-x border-t">
          {IDEA_STAGES.map((stage) => (
            <li key={stage}>
              <Link
                href={ideasHref({ q: "", stage, product: ALL, dropped: ALL })}
                className="flex items-baseline justify-between gap-2 px-6 py-3 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                {STAGE_LABELS[stage]}
                <span className="text-lg font-semibold tabular-nums">{stages.find((s) => s.stage === stage)?.n ?? 0}</span>
              </Link>
            </li>
          ))}
        </ul>
      </TodaySection>
    </>
  );
}

function TodaySkeleton() {
  return (
    <div role="status" aria-label="Đang tải việc hôm nay" className="bg-card">
      {[2, 5].map((rows) => (
        <div key={rows} className="border-b">
          <div className="flex h-10 items-center px-6">
            <Skeleton className="w-32" />
          </div>
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex h-[38px] items-center justify-between border-t px-6">
              <Skeleton className="w-1/2" />
              <Skeleton className="h-7 w-24" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function TodayPage() {
  return (
    <>
      <PageHeader title="Hôm nay" />
      <Suspense fallback={<TodaySkeleton />}>
        <Today />
      </Suspense>
    </>
  );
}
