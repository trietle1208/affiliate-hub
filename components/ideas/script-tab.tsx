"use client";

import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { CopyIcon, FileTextIcon, HistoryIcon, Loader2Icon, TriangleAlertIcon } from "lucide-react";
import { AiRunError } from "@/components/ai-draft";
import { copyText } from "@/components/copy-text";
import { EmptyState } from "@/components/empty-state";
import { textareaClass } from "@/components/products/product-form";
import { SaveStatus } from "@/components/save-status";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { HOOK_TYPE_LABELS, SCENE_ROLE_LABELS, SCENE_ROLES, type Script, type ScriptHook, type ScriptVersion } from "@/lib/schemas";
import { fitSeconds, missingRoles, needsPrompt, openIssues, promptsText, scriptText } from "@/lib/script";
import { cn } from "@/lib/utils";
import { SceneTable, showScene } from "./scene-table";
import {
  cancelScriptAi,
  flushScript,
  lockCurrentScript,
  patchScriptAi,
  reviewScript,
  startBlankScript,
  suggestHooks,
  useScript,
  useScriptAi,
  writePrompts,
  writeScript,
  type ScriptOwner,
} from "./script-store";
import { ScriptVersions } from "./script-versions";

/** Nút chính của tab khi ý tưởng đang ở bước viết kịch bản. Chưa có kịch bản thì nút chính nằm ở bước chọn Hook. */
export function LockScriptButton({ idea }: { idea: ScriptOwner }) {
  const uid = useId();
  const { script } = useScript(idea);
  const picking = useScriptAi(idea.id)?.picking;
  const [pending, startTransition] = useTransition();
  if (!script) return null;
  const missing = missingRoles(script.scenes);
  return (
    <>
      {missing.length > 0 && (
        <span id={uid} className="text-xs text-muted-foreground">
          Còn thiếu lời thoại: {missing.map((r) => SCENE_ROLE_LABELS[r]).join(", ")}
        </span>
      )}
      <Button
        variant={picking ? "outline" : "default"}
        disabled={pending || missing.length > 0}
        aria-describedby={missing.length > 0 ? uid : undefined}
        onClick={() => startTransition(() => lockCurrentScript(idea))}
      >
        {pending && <Loader2Icon className="animate-spin" aria-hidden />}
        {pending ? "Đang chốt" : "Chốt kịch bản"}
      </Button>
    </>
  );
}

function HookType({ type }: { type: ScriptHook["type"] }) {
  return <Badge>{type ? HOOK_TYPE_LABELS[type] : "Tự viết"}</Badge>;
}

/** Bước 1: chọn một trong 3 Hook của Claude, sửa lại, hoặc tự viết. */
function HookPicker({
  owner,
  script,
  primary,
  target,
  maxSeconds,
}: {
  owner: ScriptOwner;
  script: Script | null;
  primary: boolean;
  target: number;
  maxSeconds: number;
}) {
  const uid = useId();
  const draft = useScriptAi(owner.id);
  const hook = draft?.hook ?? script?.hook ?? { type: null, text: "", reason: "" };
  const ready = !!hook.text.trim();
  const running = !!draft?.run;
  // Đã có câu để chọn thì việc tiếp theo là viết kịch bản
  const suggested = ready || !!draft?.hooks;

  const blank = () => {
    const seconds =
      fitSeconds(SCENE_ROLES.map(() => target / SCENE_ROLES.length), target, maxSeconds) ?? SCENE_ROLES.map(() => maxSeconds);
    startBlankScript(
      owner,
      hook,
      SCENE_ROLES.map((role, i) => ({
        id: crypto.randomUUID(),
        role,
        seconds: seconds[i],
        line: role === "hook" ? hook.text : "",
        visual: "",
        on_screen: "",
        prompt: "",
        prompt_stale: false,
      })),
    );
  };

  return (
    <section aria-label="Chọn Hook" className="grid gap-3 border-b px-6 py-4">
      <h2 className="text-base leading-5 font-semibold">Chọn Hook</h2>
      {draft?.hooks && (
        <ul className="grid grid-cols-3 gap-3">
          {draft.hooks.map((h) => {
            const chosen = h.type === hook.type && h.reason === hook.reason;
            return (
              <li key={h.type} className="grid">
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => patchScriptAi(owner.id, { hook: h })}
                  className={cn(
                    "flex flex-col gap-2 rounded-lg border p-3 text-left outline-2 -outline-offset-2 outline-transparent transition-colors hover:bg-muted focus-visible:outline-offset-2 focus-visible:outline-ring",
                    chosen && "border-primary bg-accent inset-ring inset-ring-primary hover:bg-accent",
                  )}
                >
                  <span className="flex w-full items-center justify-between gap-2">
                    <HookType type={h.type} />
                    {chosen && <span className="text-xs font-medium text-accent-foreground">Đã chọn</span>}
                  </span>
                  <span className="text-base font-semibold break-words">{h.text}</span>
                  <span className="text-xs text-muted-foreground">{h.reason}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="grid max-w-[720px] gap-1">
        <Label htmlFor={uid}>Câu Hook, chọn ở trên rồi sửa hoặc tự viết</Label>
        <textarea
          id={uid}
          value={hook.text}
          onChange={(e) => patchScriptAi(owner.id, { hook: { ...hook, text: e.target.value } })}
          placeholder="Câu đầu tiên người xem nghe được"
          className={cn(textareaClass, "min-h-14 text-base")}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant={primary && suggested ? "default" : "outline"} disabled={!ready || running} onClick={() => writeScript(owner, hook)}>
          Viết kịch bản từ Hook này
        </Button>
        <Button variant={primary && !suggested ? "default" : "outline"} disabled={running} onClick={() => suggestHooks(owner)}>
          {draft?.hooks ? "Gợi ý 3 Hook khác" : "Gợi ý 3 Hook"}
        </Button>
        {script ? (
          <Button variant="ghost" onClick={() => patchScriptAi(owner.id, { hook: undefined, picking: false })}>
            Giữ kịch bản đang có
          </Button>
        ) : (
          <Button variant="ghost" disabled={!ready || running} onClick={blank}>
            Tự viết từng cảnh
          </Button>
        )}
      </div>
    </section>
  );
}

/** Mỗi cảnh một nút, rộng theo số giây. Bấm thì tới cảnh đó. */
function Timeline({ script, selected }: { script: Script; selected: string | null }) {
  const issues = openIssues(script);
  const next = useRef(0);
  return (
    <div className="flex items-center gap-3 border-b px-6 py-2">
      <ol aria-label="Dải thời gian" className="flex min-w-0 flex-1 gap-[3px]">
        {script.scenes.map((s, i) => {
          const warn = issues.some((x) => x.scene === s.id);
          const label = `Cảnh ${i + 1}, ${SCENE_ROLE_LABELS[s.role]}, ${s.seconds} giây${warn ? ", cần sửa" : ""}`;
          return (
            <li key={s.id} className="min-w-0" style={{ flex: `${s.seconds} 1 0` }}>
              <button
                type="button"
                aria-label={label}
                aria-current={s.id === selected || undefined}
                title={label}
                onClick={() => showScene(s.id)}
                className="flex h-7 w-full items-center gap-1 rounded-sm border border-transparent bg-muted px-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring aria-current:border-ring aria-current:bg-accent aria-current:text-accent-foreground"
              >
                {warn && <TriangleAlertIcon className="size-3 shrink-0 text-tone-warning-fg" aria-hidden />}
                <span className="truncate">{SCENE_ROLE_LABELS[s.role]}</span>
                <span className="ml-auto shrink-0 text-muted-foreground tabular-nums">{s.seconds}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {issues.length > 0 && (
        <Button
          variant="outline"
          size="sm"
          title="Tới nhận xét kế tiếp"
          onClick={() => {
            // Theo thứ tự cảnh trong bảng, hết thì quay lại đầu
            const buttons = [...document.querySelectorAll<HTMLElement>("[data-issue]")].filter((b) => b.checkVisibility());
            const target = buttons[next.current++ % buttons.length];
            target?.scrollIntoView({ block: "center" });
            target?.focus({ preventScroll: true });
          }}
        >
          Cần sửa: {issues.length}
        </Button>
      )}
    </div>
  );
}

/** Ba bước trên cùng một trang: chọn Hook, bảng cảnh, nhận xét nằm ngay trong cảnh. */
export function ScriptTab({
  id,
  title,
  versions,
  hasBrief,
  primary,
  target,
  maxSeconds,
}: {
  id: string;
  title: string;
  /** Mới nhất trước. */
  versions: ScriptVersion[];
  hasBrief: boolean;
  /** Ý tưởng đang ở bước viết kịch bản, tab này giữ nút chính của trang. */
  primary: boolean;
  target: number;
  maxSeconds: number;
}) {
  const owner: ScriptOwner = { id, title, saved: versions[0] ?? null };
  const { script, draft } = useScript(owner);
  const ai = useScriptAi(id);
  const [selected, setSelected] = useState<string | null>(null);
  const [comparing, setComparing] = useState(false);

  if (!script && !hasBrief)
    return (
      <EmptyState
        icon={FileTextIcon}
        title="Lưu Brief trước khi viết kịch bản"
        description="Kịch bản dựa trên góc bán, cấu trúc và CTA trong Brief đã lưu."
      >
        <Link href={`/ideas/${id}?tab=brief`} replace className={buttonVariants({ variant: "outline" })}>
          Mở tab Brief
        </Link>
      </EmptyState>
    );

  const running = !!ai?.run;
  const needed = script?.scenes.filter(needsPrompt).length ?? 0;
  const withPrompt = script?.scenes.filter((s) => s.prompt.trim()) ?? [];
  const stale = withPrompt.filter((s) => s.prompt_stale).length;

  return (
    <>
      <div className="sticky top-0 z-10 bg-card">
        {script && (
          <div className="flex min-h-12 flex-wrap items-center justify-end gap-2 border-b px-6 py-2">
            <div className="min-w-24 flex-1">
              <SaveStatus draft={draft} onRetry={() => void flushScript(id)} />
            </div>
            <Button variant="outline" size="sm" disabled={running || script.scenes.length === 0} onClick={() => reviewScript(owner)}>
              Soát kịch bản
            </Button>
            {needed > 0 && (
              <Button variant="outline" size="sm" disabled={running} onClick={() => writePrompts(owner)}>
                Viết {needed} prompt
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={script.scenes.length === 0}
              onClick={() => copyText(scriptText(title, script.scenes), "Đã copy kịch bản")}
            >
              <CopyIcon /> Copy kịch bản
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={withPrompt.length === 0}
              onClick={() =>
                copyText(
                  promptsText(script.scenes),
                  `Đã copy ${withPrompt.length} prompt${stale > 0 ? `, trong đó ${stale} prompt cần viết lại` : ""}`,
                )
              }
            >
              <CopyIcon /> Copy tất cả prompt
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={comparing}
              className={cn(comparing && "border-ring bg-accent text-accent-foreground hover:bg-accent")}
              onClick={(e) => {
                void flushScript(id);
                e.currentTarget.closest("[data-slot=tabs-content]")?.scrollTo(0, 0);
                setComparing(!comparing);
              }}
            >
              <HistoryIcon /> Phiên bản
            </Button>
          </div>
        )}
        {running && (
          <div className="flex items-center gap-2 border-b px-6 py-2">
            <Loader2Icon className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden />
            <p role="status" className="min-w-0 flex-1 break-words">
              {ai.task?.status}. Có thể mất khoảng một phút.
            </p>
            <Button variant="ghost" size="sm" onClick={() => cancelScriptAi(id)}>
              Hủy
            </Button>
          </div>
        )}
        {ai?.error && !running && (
          <div className="border-b px-6 py-2">
            <AiRunError draft={ai} kept="Nội dung đang có vẫn được giữ." onRetry={() => ai.task?.retry()} />
          </div>
        )}
      </div>
      {script && comparing ? (
        <ScriptVersions owner={owner} versions={versions} onClose={() => setComparing(false)} />
      ) : (
        <>
          {!script || ai?.picking ? (
            <HookPicker owner={owner} script={script} primary={primary} target={target} maxSeconds={maxSeconds} />
          ) : (
            <div className="flex items-center gap-2 border-b px-6 py-2">
              <span className="text-xs font-medium text-muted-foreground">Hook</span>
              <HookType type={script.hook.type} />
              <p title={script.hook.text} className="min-w-0 flex-1 truncate text-base">
                {script.hook.text}
              </p>
              <Button variant="ghost" size="sm" onClick={() => patchScriptAi(id, { picking: true })}>
                Đổi Hook
              </Button>
            </div>
          )}
          {script && (
            <>
              {script.scenes.length > 0 && <Timeline script={script} selected={selected} />}
              <SceneTable
                owner={owner}
                script={script}
                target={target}
                maxSeconds={maxSeconds}
                running={running}
                rewriting={running ? ai.task?.scene : undefined}
                onSelect={setSelected}
              />
            </>
          )}
        </>
      )}
    </>
  );
}
