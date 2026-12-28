"use client";

import { useId, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SCENE_ROLE_LABELS, type ScriptScene, type ScriptVersion } from "@/lib/schemas";
import { pairScenes, totalSeconds } from "@/lib/script";
import { cn, formatDateTime } from "@/lib/utils";
import { restoreScript, useScript, type ScriptOwner } from "./script-store";

const ORIGINS: Record<ScriptVersion["origin"], string> = {
  ai_write: "AI viết",
  ai_rewrite: "AI viết lại",
  ai_prompt: "AI viết prompt",
  manual: "Lưu tay",
  restore: "Khôi phục",
};
const originLabel = ({ origin, origin_scene }: ScriptVersion) =>
  `${ORIGINS[origin]}${origin_scene ? ` cảnh ${origin_scene}` : ""}`;

const FIELDS = [
  ["line", "Lời thoại"],
  ["visual", "Mô tả hình ảnh"],
  ["on_screen", "Chữ màn hình"],
  ["prompt", "Prompt"],
] as const;

/** Chỗ khác bản kia có nền và chữ "khác". */
function Value({ label, text, changed }: { label: string; text: string; changed: boolean }) {
  return (
    <div className={cn("rounded-md px-2 py-1", changed && "bg-tone-info-bg text-tone-info-fg")}>
      <dt className={cn("text-xs font-medium", !changed && "text-muted-foreground")}>
        {label}
        {changed && " (khác)"}
      </dt>
      <dd className="break-words whitespace-pre-wrap">{text || "—"}</dd>
    </div>
  );
}

function Scene({ scene, at, other }: { scene: ScriptScene | undefined; at: number; other: ScriptScene | undefined }) {
  if (!scene) return <p className="px-2 py-1 text-muted-foreground">Bản này không có cảnh tương ứng</p>;
  const title = (s: ScriptScene) => `${SCENE_ROLE_LABELS[s.role]}, ${s.seconds} giây`;
  return (
    <dl className="grid content-start gap-1">
      <Value label={`Cảnh ${at}`} text={title(scene)} changed={!other || title(scene) !== title(other)} />
      {FIELDS.map(([key, label]) => (
        <Value key={key} label={label} text={scene[key]} changed={!other || scene[key] !== other[key]} />
      ))}
    </dl>
  );
}

/** Danh sách phiên bản, và hai bản đặt cạnh nhau: bản chọn trong danh sách và bản chọn ở ô bên phải. */
export function ScriptVersions({
  owner,
  versions,
  onClose,
}: {
  owner: ScriptOwner;
  versions: ScriptVersion[];
  onClose: () => void;
}) {
  const uid = useId();
  const [leftId, setLeft] = useState<string | null>(null);
  const [rightId, setRight] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { draft } = useScript(owner);

  const latest = versions[0];
  if (!latest) return null;
  // Phiên bản "Lưu tay" sửa tiếp thì giữ id, nên chọn theo id không bị lệch
  const left = versions.find((v) => v.id === leftId) ?? versions[1] ?? latest;
  const right = versions.find((v) => v.id === rightId) ?? latest;
  const name = (v: ScriptVersion) => `${formatDateTime(v.created_at)}, ${originLabel(v)}${v === latest ? " (hiện tại)" : ""}`;

  return (
    <div className="flex items-start">
      <section aria-label="Danh sách phiên bản" className="w-60 shrink-0 border-r border-b">
        <h2 className="flex h-10 items-center pl-6 text-base leading-5 font-semibold">Phiên bản</h2>
        <ul>
          {versions.map((v) => (
            <li key={v.id}>
              <button
                type="button"
                aria-pressed={v === left}
                onClick={() => setLeft(v.id)}
                className="grid w-full justify-items-start gap-1 border-t py-2 pr-3 pl-6 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-pressed:bg-accent aria-pressed:text-accent-foreground"
              >
                <span className="font-medium">{originLabel(v)}</span>
                <span className="text-xs tabular-nums">{formatDateTime(v.created_at)}</span>
                {(v === latest || v.locked_at) && (
                  <span className="flex gap-1">
                    {v === latest && <Badge variant="info">Hiện tại</Badge>}
                    {v.locked_at && <Badge variant="progress">Đã chốt</Badge>}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="So sánh hai phiên bản" className="min-w-0 flex-1 px-6 py-3">
        {versions.length === 1 ? (
          <p className="text-muted-foreground">Mới có một phiên bản. Sửa hoặc viết lại rồi quay lại đây để so sánh.</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div className="flex flex-col items-start gap-2">
              <p className="font-semibold">{name(left)}</p>
              {left !== latest && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending || (!!draft && draft.status !== "saved")}
                  onClick={() =>
                    startTransition(async () => {
                      await restoreScript(owner, left);
                      onClose();
                    })
                  }
                >
                  {pending ? "Đang khôi phục" : "Khôi phục bản này"}
                </Button>
              )}
            </div>
            <div className="grid content-start gap-1">
              <Label htmlFor={uid}>So với</Label>
              <Select value={right.id} onValueChange={setRight} items={Object.fromEntries(versions.map((v) => [v.id, name(v)]))}>
                <SelectTrigger id={uid} className="w-full min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {versions.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {name(v)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {[left, right].map((v, i) => (
              <dl key={i} className="grid content-start gap-1">
                <Value label="Hook" text={v.hook.text} changed={left.hook.text !== right.hook.text} />
                <Value
                  label="Tổng thời lượng"
                  text={`${totalSeconds(v.scenes)} giây`}
                  changed={totalSeconds(left.scenes) !== totalSeconds(right.scenes)}
                />
              </dl>
            ))}
            {pairScenes(left.scenes, right.scenes).map(([a, b]) => (
              <div key={`${a?.id}-${b?.id}`} className="col-span-2 grid grid-cols-subgrid border-t pt-3">
                <Scene scene={a} other={b} at={a ? left.scenes.indexOf(a) + 1 : 0} />
                <Scene scene={b} other={a} at={b ? right.scenes.indexOf(b) + 1 : 0} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
