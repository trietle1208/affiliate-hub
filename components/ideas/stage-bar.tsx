import { CheckIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { STAGE_LABELS } from "@/lib/ideas";
import { IDEA_STAGES, type IdeaStage } from "@/lib/schemas";
import { cn } from "@/lib/utils";

export function DroppedBadge() {
  return <Badge className="line-through">Đã bỏ</Badge>;
}

/** Thanh 5 giai đoạn: đã qua có dấu tích, hiện tại chấm đặc, chưa tới chấm rỗng. */
export function StageBar({ stage, dropped }: { stage: IdeaStage; dropped: boolean }) {
  const current = IDEA_STAGES.indexOf(stage);
  return (
    <div className="flex min-w-0 items-center gap-2">
      <ol aria-label="Giai đoạn" className="flex gap-1">
        {IDEA_STAGES.map((s, i) => (
          <li
            key={s}
            aria-current={i === current ? "step" : undefined}
            className={cn(
              "flex h-7 items-center gap-1.5 rounded-md px-2.5 font-medium whitespace-nowrap text-muted-foreground",
              i === current && (dropped ? "bg-muted" : "bg-accent font-semibold text-accent-foreground"),
            )}
          >
            {i < current ? (
              <CheckIcon className="size-4" aria-hidden />
            ) : (
              <span aria-hidden className={cn("size-2 rounded-full border border-current", i === current && "bg-current")} />
            )}
            {STAGE_LABELS[s]}
            {i < current && <span className="sr-only"> (đã qua)</span>}
          </li>
        ))}
      </ol>
      {dropped && <DroppedBadge />}
    </div>
  );
}
