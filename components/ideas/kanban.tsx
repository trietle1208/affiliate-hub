"use client";

import Link from "next/link";
import { useOptimistic, useState, type DragEvent } from "react";
import { STAGE_LABELS, type IdeaRow } from "@/lib/ideas";
import { IDEA_STAGES, type IdeaStage } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { NextStepButton, StageMenu, useMoveIdea } from "./idea-actions";
import { formatDays } from "./meta";
import { DroppedBadge } from "./stage-bar";

/** 5 cột theo giai đoạn. Kéo thẻ bằng kéo thả của trình duyệt, hoặc dùng menu trên thẻ. */
export function Kanban({ ideas }: { ideas: IdeaRow[] }) {
  const [items, moveItem] = useOptimistic(ideas, (list, { id, to }: { id: string; to: IdeaStage }) =>
    list.map((i) => (i.id === id ? { ...i, stage: to, days: 0 } : i)),
  );
  const { move, dialog } = useMoveIdea((id, to) => moveItem({ id, to }));
  const [dragging, setDragging] = useState<IdeaRow | null>(null);
  const [over, setOver] = useState<IdeaStage | null>(null);

  const stop = () => {
    setDragging(null);
    setOver(null);
  };

  const accept = (e: DragEvent, stage: IdeaStage) => {
    if (!dragging) return; // file hay chữ kéo từ nơi khác
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setOver(stage);
  };

  return (
    <div className="flex min-h-0 flex-1 divide-x">
      {IDEA_STAGES.map((stage) => {
        const cards = items.filter((i) => i.stage === stage);
        const target = over === stage && dragging !== null && dragging.stage !== stage;
        return (
          <section
            key={stage}
            aria-label={STAGE_LABELS[stage]}
            // Nhận cả ở dragenter: vẩy chuột nhanh thì thả trước khi có dragover
            onDragEnter={(e) => accept(e, stage)}
            onDragOver={(e) => accept(e, stage)}
            onDragLeave={(e) => {
              if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
              setOver((now) => (now === stage ? null : now)); // cột mới đã nhận trước khi cột cũ báo rời
            }}
            onDrop={(e) => {
              if (!dragging) return;
              e.preventDefault();
              move(dragging, stage);
              stop();
            }}
            className="flex min-w-0 flex-1 flex-col"
          >
            <h2 className="flex h-9 shrink-0 items-center gap-2 border-b bg-muted px-3 font-sans font-semibold">
              {STAGE_LABELS[stage]}
              <span className="font-normal text-muted-foreground tabular-nums">{cards.length}</span>
            </h2>
            <ul
              className={cn(
                "relative flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto border-2 border-transparent p-2",
                target && "border-dashed border-ring bg-accent",
              )}
            >
              {cards.map((idea) => (
                <li
                  key={idea.id}
                  draggable={!idea.dropped}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", idea.title); // Firefox cần có dữ liệu mới cho kéo
                    setDragging(idea);
                  }}
                  onDragEnd={stop}
                  className={cn(
                    "grid shrink-0 grid-cols-1 gap-2 rounded-lg border bg-card px-3 py-2.5",
                    !idea.dropped && "cursor-grab",
                    dragging?.id === idea.id && "border-ring shadow-float",
                  )}
                >
                  <Link
                    href={`/ideas/${idea.id}`}
                    draggable={false}
                    className="line-clamp-3 rounded-sm font-semibold break-words hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {idea.title}
                  </Link>
                  <p className="flex gap-2 text-xs text-muted-foreground">
                    <span className="min-w-0 flex-1 truncate" title={idea.product_name ?? undefined}>
                      {idea.product_name ?? "Chưa gắn sản phẩm"}
                    </span>
                    <span className="shrink-0 tabular-nums" title="Thời gian ở giai đoạn này">
                      {formatDays(idea.days)}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {idea.dropped ? (
                      <>
                        <DroppedBadge />
                        <NextStepButton idea={idea} />
                      </>
                    ) : (
                      <StageMenu size="sm" idea={idea} move={move} />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {dialog}
    </div>
  );
}
