"use client";

import { useId, useState, useTransition } from "react";
import { CheckIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { createHook } from "@/app/hooks/actions";
import { textareaClass } from "@/components/products/product-form";
import { Info } from "@/components/side-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HOOK_TYPE_LABELS, SEGMENT_LABELS } from "@/lib/schemas";
import { cn, formatDateTime, formatDecimal } from "@/lib/utils";
import type { SavedAnalysis } from "@/lib/videos";
import { AnalysisForm } from "./analysis-form";
import { ANALYSIS_TEXTS } from "./analysis-meta";
import { cancelAnalysis, editTranscript, finishSaved, runAnalysis, useAnalysisDraft } from "./analysis-store";

type Video = { id: string; category: string | null };

function SaveHookButton({ video, saved }: { video: Video; saved: SavedAnalysis }) {
  const [pending, startTransition] = useTransition();
  const { hook_text, hook_type } = saved.analysis;

  const save = () =>
    startTransition(async () => {
      try {
        const r = await createHook(
          { hook_text, hook_type, category: video.category ?? "", context: "" },
          video.id,
          saved.id,
        );
        if (r.ok) toast.success("Đã lưu Hook");
        else toast.error(r.errors?.hook_text ?? r.message);
      } catch {
        toast.error("Không lưu được, thử lại sau");
      }
    });

  if (saved.hook_saved)
    return (
      <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <CheckIcon className="size-3" aria-hidden /> Đã lưu Hook
      </p>
    );
  return (
    <Button variant="outline" disabled={pending || !hook_text} onClick={save} className="justify-self-start">
      {pending && <Loader2Icon className="animate-spin" aria-hidden />}
      {pending ? "Đang lưu Hook" : "Lưu Hook"}
    </Button>
  );
}

/** Một bản phân tích đã lưu, chỉ đọc. */
function SavedView({ video, saved }: { video: Video; saved: SavedAnalysis }) {
  const { analysis } = saved;
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Badge>{HOOK_TYPE_LABELS[analysis.hook_type]}</Badge>
        <p className="text-base break-words">{analysis.hook_text || "Không tìm thấy câu Hook."}</p>
        <SaveHookButton key={saved.id} video={video} saved={saved} />
      </div>
      {analysis.segments.length > 0 && (
        <ol aria-label="Các đoạn, thời gian ước lượng từ lời thoại" className="grid gap-2">
          {analysis.segments.map((s, i) => (
            <li key={i} className="grid grid-cols-[88px_1fr] gap-x-2">
              <span className="text-muted-foreground tabular-nums">
                {formatDecimal(s.start_s)}–{formatDecimal(s.end_s)} giây
              </span>
              <span className="min-w-0 break-words">
                <span className="font-medium">{SEGMENT_LABELS[s.label]}.</span> {s.summary}
              </span>
            </li>
          ))}
        </ol>
      )}
      <dl className="grid gap-4">
        {ANALYSIS_TEXTS.map(([name, label]) => (
          <Info key={name} label={label}>
            {analysis[name] || "—"}
          </Info>
        ))}
      </dl>
    </div>
  );
}

/** Dán lời thoại → Claude phân tích → sửa → lưu. `analyses` là các bản đã lưu, mới nhất trước. */
export function VideoAnalysisSection({ video, analyses }: { video: Video; analyses: SavedAnalysis[] }) {
  const uid = useId();
  const { id } = video;
  const draft = useAnalysisDraft(id);
  const [selected, setSelected] = useState<string | null>(null);
  const saved = analyses.find((a) => a.id === selected) ?? analyses[0];
  const transcript = draft?.transcript ?? analyses[0]?.transcript ?? "";
  const running = !!draft?.run;
  const result = draft?.result;
  const again = !!result || analyses.length > 0;
  const items = Object.fromEntries(analyses.map((a) => [a.id, formatDateTime(a.created_at)]));

  return (
    <div className="grid gap-4 px-6 pb-4">
      <div className="grid gap-1">
        <Label htmlFor={uid}>Lời thoại video</Label>
        <textarea
          id={uid}
          value={transcript}
          onChange={(e) => editTranscript(id, e.target.value)}
          placeholder="Dán lời thoại hoặc phụ đề của video vào đây"
          className={cn(textareaClass, "max-h-60 min-h-32")}
        />
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant={again ? "outline" : "default"}
          disabled={running || !transcript.trim()}
          onClick={() => void runAnalysis(id, transcript)}
        >
          {running && <Loader2Icon className="animate-spin" aria-hidden />}
          {running ? "Đang phân tích" : again ? "Phân tích lại" : "Phân tích"}
        </Button>
        {running && (
          <Button variant="ghost" onClick={() => cancelAnalysis(id)}>
            Hủy
          </Button>
        )}
        <p role="status" className="min-w-0 text-xs text-muted-foreground">
          {running && "Claude đang đọc lời thoại, có thể mất khoảng một phút."}
        </p>
      </div>
      {draft?.error && !running && (
        <div role="alert" className="flex items-center gap-2 rounded-md bg-tone-danger-bg px-3 py-2 text-tone-danger-fg">
          <p className="min-w-0 flex-1 break-words">{draft.error}. Lời thoại đã dán vẫn được giữ.</p>
          <Button variant="outline" size="sm" onClick={() => void runAnalysis(id, transcript)}>
            Thử lại
          </Button>
        </div>
      )}
      {result ? (
        <AnalysisForm
          key={result.at}
          videoId={id}
          pending={result}
          onSaved={() => {
            setSelected(null);
            finishSaved(id);
          }}
        />
      ) : (
        saved && (
          <>
            {analyses.length > 1 && (
              <div className="grid gap-1">
                <Label htmlFor={`${uid}-saved`}>Lần phân tích</Label>
                <Select value={saved.id} items={items} onValueChange={setSelected}>
                  <SelectTrigger id={`${uid}-saved`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(items).map(([v, text]) => (
                      <SelectItem key={v} value={v}>
                        {text}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <SavedView video={video} saved={saved} />
            <p className="text-xs text-muted-foreground">
              Phân tích lúc {formatDateTime(saved.created_at)} bằng {saved.ai_model}
            </p>
          </>
        )
      )}
    </div>
  );
}
