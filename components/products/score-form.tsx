"use client";

import { useId, useState, useTransition } from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { saveProductScore } from "@/app/products/actions";
import { Button } from "@/components/ui/button";
import { computeScore, type Criterion, type Ratings } from "@/lib/scoring";
import { formatDecimal } from "@/lib/utils";
import { ScoreBadge } from "./score-badge";

const UNTOUCHED = 5;

// Nằm ngoài React: thu gọn phần này hoặc xem sản phẩm khác thì các thanh đã kéo vẫn còn.
const drafts = new Map<string, Ratings>();

/** `criteria` chỉ gồm tiêu chí đang dùng, ít nhất một. */
export function ScoreForm({
  id,
  criteria,
  saved,
}: {
  id: string;
  criteria: Criterion[];
  /** Lần chấm gần nhất. */
  saved: { total: string; at: string; ratings: Ratings } | null;
}) {
  const uid = useId();
  const [draft, setDraft] = useState<Ratings>(() => drafts.get(id) ?? {});
  const [pending, startTransition] = useTransition();
  const ratings = Object.fromEntries(
    criteria.map((c) => [c.id, draft[c.id] ?? saved?.ratings[c.id] ?? UNTOUCHED]),
  );
  const total = String(computeScore(criteria, ratings).total);

  const rate = (criterionId: string, value: number) => {
    const next = { ...draft, [criterionId]: value };
    drafts.set(id, next);
    setDraft(next);
  };

  const save = () =>
    startTransition(async () => {
      try {
        const r = await saveProductScore(id, ratings);
        if (r.ok) toast.success("Đã lưu điểm");
        else toast.error(r.message);
      } catch {
        toast.error("Chưa lưu được điểm, thử lại sau");
      }
    });

  return (
    <div className="grid gap-4 px-6 pt-1 pb-4">
      <div className="grid gap-2">
        {criteria.map((c) => (
          <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_200px_24px] items-center gap-3">
            <label htmlFor={`${uid}-${c.id}`} className="break-words">
              {c.name}
              {c.inverted && <span className="block text-xs text-muted-foreground">Càng cao, điểm càng thấp</span>}
            </label>
            <input
              id={`${uid}-${c.id}`}
              type="range"
              min={1}
              max={10}
              value={ratings[c.id]}
              onChange={(e) => rate(c.id, e.target.valueAsNumber)}
              className="h-5 w-full cursor-pointer rounded-sm accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            <span aria-hidden className="text-right font-semibold tabular-nums">
              {ratings[c.id]}
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <span className="font-semibold">Tổng</span>
        <output role="status">
          <ScoreBadge score={total} withLabel />
        </output>
        <Button variant="outline" className="ml-auto" disabled={pending} onClick={save}>
          {pending && <Loader2Icon className="animate-spin" aria-hidden />}
          {pending ? "Đang lưu điểm" : "Lưu điểm"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {saved
          ? `Điểm đã lưu: ${formatDecimal(saved.total)}, chấm lúc ${saved.at}.`
          : `Chưa chấm lần nào. Thanh chưa kéo được tính là ${UNTOUCHED}.`}
      </p>
    </div>
  );
}
