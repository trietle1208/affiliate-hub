import { cn } from "@/lib/utils";

export function ScoreBadge({ score }: { score: string | null }) {
  if (score === null) return <span className="text-muted-foreground">—</span>;
  const n = Number(score);
  const tone =
    n >= 75 ? "bg-emerald-50 text-emerald-700" : n >= 50 ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-700";
  return <span className={cn("inline-block min-w-9 rounded-md px-2 py-0.5 text-center text-xs font-bold", tone)}>{n}</span>;
}
