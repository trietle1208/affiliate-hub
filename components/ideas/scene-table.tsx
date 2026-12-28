"use client";

import { useId, useState, type ComponentProps } from "react";
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, CopyIcon, PlusIcon, RefreshCwIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { copyText } from "@/components/copy-text";
import { textareaClass } from "@/components/products/product-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SCENE_ROLE_LABELS, SCENE_ROLES, ScriptScene, type SceneRole, type Script, type ScriptIssue } from "@/lib/schemas";
import { editScene, moveScene, totalSeconds } from "@/lib/script";
import { cn } from "@/lib/utils";
import { editScript, flushScript, rewriteScene, type ScriptOwner } from "./script-store";

const lineId = (scene: string) => `scene-line-${scene}`;

/** Cuộn tới một cảnh và đặt con trỏ vào lời thoại. */
export function showScene(scene: string) {
  const line = document.getElementById(lineId(scene));
  line?.closest("tr")?.scrollIntoView({ block: "center" });
  line?.focus({ preventScroll: true });
}

const cellInput =
  "block w-full resize-none rounded-md bg-transparent px-1.5 py-1 placeholder:text-muted-foreground read-only:cursor-default hover:bg-background focus-visible:bg-background focus-visible:outline-2 focus-visible:outline-ring";

const CellText = ({ className, ...props }: ComponentProps<"textarea">) => (
  <textarea rows={1} className={cn(cellInput, "field-sizing-content", className)} {...props} />
);

/** Chỉ nhận số hợp lệ; đang gõ dở thì giữ chữ, rời ô thì về số gần nhất. */
function SecondsInput({ value, onCommit, ...props }: { value: number; onCommit: (n: number) => void } & ComponentProps<typeof Input>) {
  const [text, setText] = useState<string | null>(null);
  const invalid = text !== null && !ScriptScene.shape.seconds.safeParse(Number(text)).success;
  return (
    <Input
      {...props}
      inputMode="numeric"
      autoComplete="off"
      value={text ?? value}
      aria-invalid={invalid}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        setText(e.target.value);
        const n = ScriptScene.shape.seconds.safeParse(Number(e.target.value));
        if (n.success) onCommit(n.data);
      }}
      onBlur={(e) => {
        setText(null);
        props.onBlur?.(e);
      }}
      className="h-7 px-1 text-right tabular-nums"
    />
  );
}

/** Thu gọn hai dòng, bấm để mở và sửa. */
function PromptCell({ scene, label, readOnly, onChange, onBlur }: {
  scene: ScriptScene;
  label: string;
  readOnly: boolean;
  onChange: (prompt: string) => void;
  onBlur: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid justify-items-start gap-1">
      {open ? (
        <CellText
          autoFocus
          aria-label={label}
          readOnly={readOnly}
          value={scene.prompt}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => {
            setOpen(false);
            onBlur();
          }}
          className="text-xs"
        />
      ) : (
        <button type="button" aria-label={`Mở ${label}`} onClick={() => setOpen(true)} className={cn(cellInput, "text-left text-xs")}>
          <span className={cn("line-clamp-2 break-words", !scene.prompt && "text-muted-foreground")}>
            {scene.prompt || "Chưa có prompt"}
          </span>
        </button>
      )}
      {scene.prompt_stale && (
        <Badge variant="warning" title="Hình ảnh hoặc số giây đã đổi sau khi viết prompt">
          Cần viết lại
        </Badge>
      )}
    </div>
  );
}

function RewriteDialog({ owner, scene, at, onClose }: { owner: ScriptOwner; scene: string | null; at: number; onClose: () => void }) {
  const uid = useId();
  const [request, setRequest] = useState("");
  return (
    <Dialog open={scene !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Viết lại cảnh {at}</DialogTitle>
          <DialogDescription>Chỉ cảnh này đổi, vai trò và số giây giữ nguyên. Bản hiện tại vẫn còn trong Phiên bản.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!scene || !request.trim()) return;
            rewriteScene(owner, scene, request.trim());
            setRequest("");
            onClose();
          }}
        >
          <div className="grid gap-1">
            <Label htmlFor={uid}>Yêu cầu</Label>
            <textarea
              id={uid}
              autoFocus
              required
              maxLength={1000}
              value={request}
              onChange={(e) => setRequest(e.target.value)}
              placeholder="Ngắn hơn, bớt quảng cáo"
              className={textareaClass}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={!request.trim()}>
              Viết lại cảnh {at}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const COLUMNS = [
  ["Vai trò", "12%"],
  ["Giây", "6%"],
  ["Lời thoại", "29%"],
  ["Mô tả hình ảnh", "19%"],
  ["Chữ màn hình", "13%"],
  ["Prompt", "14%"],
  ["Thao tác", "7%"],
] as const;

/** Bước 2 và 3: sửa trong ô, tự lưu; nhận xét nằm ngay dưới lời thoại của cảnh. */
export function SceneTable({
  owner,
  script,
  target,
  maxSeconds,
  running,
  rewriting,
  onSelect,
}: {
  owner: ScriptOwner;
  script: Script;
  target: number;
  maxSeconds: number;
  running: boolean;
  /** Id cảnh Claude đang viết lại, khóa để chữ gõ thêm không bị ghi đè. */
  rewriting: string | undefined;
  onSelect: (scene: string) => void;
}) {
  const [asking, setAsking] = useState<{ scene: string; at: number } | null>(null);
  const { scenes, issues } = script;
  const total = totalSeconds(scenes);
  const flush = () => void flushScript(owner.id);

  const setScenes = (change: (scenes: ScriptScene[]) => ScriptScene[]) =>
    editScript(owner, (s) => ({ ...s, scenes: change(s.scenes) }));
  const edit = (id: string, change: Partial<ScriptScene>) =>
    setScenes((all) => all.map((s) => (s.id === id ? editScene(s, change) : s)));

  const move = (from: number, to: number, button: HTMLElement) => {
    setScenes((all) => moveScene(all, from, to));
    // React có thể dời chính dòng này trong DOM, lúc đó nút mất focus
    requestAnimationFrame(() => button.focus());
  };

  const remove = (scene: ScriptScene, at: number) => {
    setScenes((all) => all.filter((s) => s.id !== scene.id));
    toast.success(`Đã xóa cảnh ${at + 1}, ${SCENE_ROLE_LABELS[scene.role]}`, {
      action: { label: "Hoàn tác", onClick: () => setScenes((all) => all.toSpliced(at, 0, scene)) },
    });
  };

  const add = () =>
    setScenes((all) => [
      ...all,
      {
        id: crypto.randomUUID(),
        role: SCENE_ROLES.find((r) => !all.some((s) => s.role === r)) ?? "cta",
        seconds: Math.min(5, maxSeconds),
        line: "",
        visual: "",
        on_screen: "",
        prompt: "",
        prompt_stale: false,
      },
    ]);

  const setResolved = (issue: ScriptIssue, resolved: boolean) =>
    editScript(owner, (s) => ({
      ...s,
      issues: s.issues.map((x) => (x.scene === issue.scene && x.message === issue.message ? { ...x, resolved } : x)),
    }));

  return (
    <>
      <Table className="table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {COLUMNS.map(([label, width]) => (
              <TableHead key={label} style={{ width }} className={cn("px-1.5", label === "Giây" && "text-right")}>
                {/* Cột hẹp nhất, nút bên dưới đã có tên riêng */}
                {label === "Thao tác" ? <span className="sr-only">{label}</span> : label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {scenes.map((scene, i) => {
            const n = i + 1;
            const locked = scene.id === rewriting;
            return (
              <TableRow
                key={scene.id}
                aria-busy={locked || undefined}
                onFocusCapture={() => onSelect(scene.id)}
                className="*:px-1.5 *:py-2.5 *:align-top *:whitespace-normal aria-busy:opacity-60"
              >
                <TableCell>
                  <Select
                    value={scene.role}
                    items={SCENE_ROLE_LABELS}
                    disabled={locked}
                    onValueChange={(v) => v && edit(scene.id, { role: v as SceneRole })}
                  >
                    <SelectTrigger
                      size="sm"
                      aria-label={`Vai trò cảnh ${n}, đang là ${SCENE_ROLE_LABELS[scene.role]}`}
                      className="-ml-1.5 w-[calc(100%+6px)] gap-0.5 border-transparent bg-transparent px-1.5 font-semibold whitespace-normal hover:bg-background data-[size=sm]:h-auto data-[size=sm]:min-h-7 *:data-[slot=select-value]:line-clamp-none"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false} align="start">
                      {SCENE_ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {SCENE_ROLE_LABELS[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="-ml-1.5 flex flex-wrap">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Đưa cảnh ${n} lên trước`}
                      title="Lên trước"
                      disabled={i === 0}
                      onClick={(e) => move(i, i - 1, e.currentTarget)}
                    >
                      <ArrowUpIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Đưa cảnh ${n} xuống sau`}
                      title="Xuống sau"
                      disabled={i === scenes.length - 1}
                      onClick={(e) => move(i, i + 1, e.currentTarget)}
                    >
                      <ArrowDownIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Xóa cảnh ${n}`}
                      title="Xóa cảnh này"
                      disabled={locked}
                      onClick={() => remove(scene, i)}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                </TableCell>
                <TableCell>
                  <SecondsInput
                    aria-label={`Số giây cảnh ${n}`}
                    readOnly={locked}
                    value={scene.seconds}
                    onCommit={(seconds) => edit(scene.id, { seconds })}
                    onBlur={flush}
                  />
                  {scene.seconds > maxSeconds && (
                    <p className="mt-1 text-right text-xs text-tone-warning-fg" title={`Cài đặt giới hạn mỗi cảnh ${maxSeconds} giây`}>
                      Quá {maxSeconds}
                    </p>
                  )}
                </TableCell>
                <TableCell>
                  <CellText
                    id={lineId(scene.id)}
                    aria-label={`Lời thoại cảnh ${n}`}
                    readOnly={locked}
                    value={scene.line}
                    onChange={(e) => edit(scene.id, { line: e.target.value })}
                    onBlur={flush}
                    className="text-base"
                  />
                  {issues.map(
                    (issue, k) =>
                      issue.scene === scene.id &&
                      !issue.resolved && (
                        <div key={k} className="mt-1 flex items-start gap-1 rounded-md bg-tone-warning-bg py-1 pr-1 pl-2 text-tone-warning-fg">
                          <p className="min-w-0 flex-1 py-1 text-xs break-words">
                            {issue.message}
                            {issue.suggestion && <span className="mt-1 block">Gợi ý: {issue.suggestion}</span>}
                          </p>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            data-issue
                            aria-label={`Đánh dấu đã xử lý: ${issue.message}`}
                            title="Đánh dấu đã xử lý"
                            className="text-current"
                            onClick={() => {
                              setResolved(issue, true);
                              toast.success("Đã xử lý một nhận xét", {
                                action: { label: "Hoàn tác", onClick: () => setResolved(issue, false) },
                              });
                            }}
                          >
                            <CheckIcon />
                          </Button>
                        </div>
                      ),
                  )}
                </TableCell>
                <TableCell>
                  <CellText
                    aria-label={`Mô tả hình ảnh cảnh ${n}`}
                    readOnly={locked}
                    value={scene.visual}
                    onChange={(e) => edit(scene.id, { visual: e.target.value })}
                    onBlur={flush}
                  />
                </TableCell>
                <TableCell>
                  <CellText
                    aria-label={`Chữ màn hình cảnh ${n}`}
                    readOnly={locked}
                    value={scene.on_screen}
                    onChange={(e) => edit(scene.id, { on_screen: e.target.value })}
                    onBlur={flush}
                  />
                </TableCell>
                <TableCell>
                  <PromptCell
                    scene={scene}
                    label={`prompt cảnh ${n}`}
                    readOnly={locked}
                    onChange={(prompt) => edit(scene.id, { prompt })}
                    onBlur={flush}
                  />
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap justify-end">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Viết lại cảnh ${n}`}
                      title="Viết lại cảnh này"
                      disabled={running}
                      onClick={() => setAsking({ scene: scene.id, at: n })}
                    >
                      <RefreshCwIcon className={cn(locked && "animate-spin")} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Copy prompt cảnh ${n}`}
                      title="Copy prompt"
                      disabled={!scene.prompt.trim()}
                      onClick={() =>
                        copyText(scene.prompt.trim(), scene.prompt_stale ? "Đã copy prompt, prompt này cần viết lại" : "Đã copy prompt")
                      }
                    >
                      <CopyIcon />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
        <TableFooter className="bg-transparent">
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={COLUMNS.length} className="py-2">
              <div className="flex items-center gap-4">
                <Button variant="outline" size="sm" onClick={add}>
                  <PlusIcon /> Thêm cảnh
                </Button>
                <p className="tabular-nums">
                  {total} / {target} giây
                  {total !== target && (
                    <span className="ml-2 text-xs text-tone-warning-fg">
                      {total < target ? `Thiếu ${target - total} giây` : `Thừa ${total - target} giây`}
                    </span>
                  )}
                </p>
              </div>
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
      <RewriteDialog owner={owner} scene={asking?.scene ?? null} at={asking?.at ?? 0} onClose={() => setAsking(null)} />
    </>
  );
}
