import { Badge } from "@/components/ui/badge";
import { formatDecimal } from "@/lib/utils";

export function ScoreBadge({ score, withLabel = false }: { score: string | null; withLabel?: boolean }) {
  if (score === null) return <Badge>Chưa có</Badge>;
  const n = Number(score);
  const [tone, label] =
    n >= 75
      ? (["success", "Tiềm năng cao"] as const)
      : n >= 50
        ? (["warning", "Trung bình"] as const)
        : (["neutral", "Thấp"] as const);
  return (
    <Badge variant={tone} className="tabular-nums" title={label}>
      {formatDecimal(score)}
      {withLabel ? ` · ${label}` : <span className="sr-only"> điểm, {label}</span>}
    </Badge>
  );
}
