"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { CheckIcon, PinOffIcon } from "lucide-react";
import { toast } from "sonner";
import { pinTask, restorePin, setSuggestionHidden, unpinTask } from "@/app/actions";
import type { ActionResult } from "@/app/products/actions";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { carriedLabel, TASKS, type Pin, type Suggestion } from "@/lib/today";
import { cn } from "@/lib/utils";

const SHOWN = 7;

async function run(action: () => Promise<ActionResult>, done: string, undo?: () => Promise<ActionResult>) {
  try {
    const r = await action();
    if (!r.ok) return void toast.error(r.message);
    toast.success(done, undo && { action: { label: "Hoàn tác", onClick: () => void run(undo, "Đã hoàn tác") } });
  } catch {
    toast.error("Không lưu được, thử lại sau");
  }
}

/**
 * Chạy việc làm mất dòng chứa `button`, rồi đưa focus sang dòng bên cạnh để người dùng bàn phím không bị về đầu trang.
 * Phải đợi lưu xong mới đổi focus: đổi ngay thì chính cú Enter đang bấm sẽ mở link của dòng đó.
 */
async function runAndLeave(button: HTMLElement, ...args: Parameters<typeof run>) {
  const row = button.closest("li");
  const next = row?.nextElementSibling ?? row?.previousElementSibling;
  const target = next?.querySelector<HTMLElement>("a") ?? row?.closest("section");
  await run(...args);
  if (document.activeElement === button || document.activeElement === document.body) target?.focus();
}

export function TodaySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} tabIndex={-1} className="border-b bg-card outline-none">
      <h2 className="flex h-10 items-center px-6 text-base leading-5 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** `pins`: việc chưa xong trước, việc xong hôm nay ở cuối. `today` là ngày theo giờ của máy chạy app. */
export function PinnedTasks({ pins, today }: { pins: Pin[]; today: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <TodaySection title="Đã ghim hôm nay">
      {pins.length === 0 && (
        <p className="px-6 pb-4 text-muted-foreground">Chưa ghim việc nào. Bấm Ghim ở một đề xuất bên dưới để làm hôm nay.</p>
      )}
      <ul>
        {pins.map((pin, i) => {
          const { label, open, href } = TASKS[pin.task];
          if (pin.done)
            return (
              <li key={pin.id} className="flex h-10 items-center gap-2 border-t px-6 text-muted-foreground">
                <s className="min-w-0 truncate" title={pin.name}>
                  {label}: {pin.name}
                </s>
                <span className="ml-auto flex shrink-0 items-center gap-1 text-xs font-medium">
                  <CheckIcon className="size-4" aria-hidden /> Đã xong
                </span>
              </li>
            );
          const carried = carriedLabel(pin.pinned_on, today);
          return (
            <li key={pin.id} className={cn("flex items-center gap-4 border-t px-6 py-3", i === 0 && "bg-accent")}>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-semibold">{label}</p>
                <p className="truncate" title={pin.name}>
                  {pin.name}
                </p>
              </div>
              {carried && <Badge variant="warning">{carried}</Badge>}
              <Link
                href={href(pin.target_id)}
                aria-label={`${open}: ${label} ${pin.name}`}
                className={cn(buttonVariants({ variant: i === 0 ? "default" : "outline" }), "w-[124px]")}
              >
                {open}
              </Link>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Bỏ ghim ${label} ${pin.name}`}
                title="Bỏ ghim"
                disabled={pending}
                onClick={(e) => {
                  const button = e.currentTarget;
                  startTransition(() =>
                    runAndLeave(
                      button,
                      () => unpinTask(pin.id),
                      `Đã bỏ ghim “${label}”`,
                      () => restorePin(pin.task, pin.target_id, pin.pinned_on),
                    ),
                  );
                }}
              >
                <PinOffIcon />
              </Button>
            </li>
          );
        })}
      </ul>
    </TodaySection>
  );
}

function SuggestionRow({ item, children }: { item: Suggestion; children: ReactNode }) {
  const { label, href } = TASKS[item.task];
  return (
    <li className="flex h-[38px] items-center gap-2 border-t px-6 hover:bg-muted">
      <Link
        href={href(item.target_id)}
        title={item.name}
        className="flex h-full min-w-0 flex-1 items-center gap-4 hover:text-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span className="w-28 shrink-0 font-semibold">{label}</span>
        <span className="min-w-0 truncate">{item.name}</span>
      </Link>
      {children}
    </li>
  );
}

const keyOf = (s: Suggestion) => `${s.task}-${s.target_id}`;

export function Suggestions({ items, hidden }: { items: Suggestion[]; hidden: Suggestion[] }) {
  const [pending, startTransition] = useTransition();
  const [all, setAll] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const rest = items.length - SHOWN;

  const setHidden = (s: Suggestion, value: boolean) => () => setSuggestionHidden(s.task, s.target_id, value);
  const act = (...args: Parameters<typeof runAndLeave>) => startTransition(() => runAndLeave(...args));

  return (
    <TodaySection title="Đề xuất">
      {items.length === 0 && <p className="px-6 pb-4 text-muted-foreground">Không còn việc nào để đề xuất.</p>}
      <ul>
        {(all ? items : items.slice(0, SHOWN)).map((s) => {
          const { label } = TASKS[s.task];
          return (
            <SuggestionRow key={keyOf(s)} item={s}>
              <Button
                variant="outline"
                size="sm"
                aria-label={`Ghim ${label} ${s.name}`}
                disabled={pending}
                onClick={(e) => act(e.currentTarget, () => pinTask(s.task, s.target_id), `Đã ghim “${label}”`)}
              >
                Ghim
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Ẩn ${label} ${s.name}`}
                disabled={pending}
                onClick={(e) => act(e.currentTarget, setHidden(s, true), `Đã ẩn “${label}”`, setHidden(s, false))}
              >
                Ẩn
              </Button>
            </SuggestionRow>
          );
        })}
      </ul>
      {(rest > 0 || hidden.length > 0) && (
        <div className="flex gap-2 border-t px-6 py-2">
          {rest > 0 && (
            <Button variant="ghost" size="sm" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? "Thu gọn" : `Xem thêm ${rest} việc`}
            </Button>
          )}
          {hidden.length > 0 && (
            <Button variant="ghost" size="sm" aria-expanded={showHidden} onClick={() => setShowHidden(!showHidden)}>
              Đã ẩn ({hidden.length})
            </Button>
          )}
        </div>
      )}
      {showHidden && hidden.length > 0 && (
        <ul aria-label="Đề xuất đã ẩn">
          {hidden.map((s) => (
            <SuggestionRow key={keyOf(s)} item={s}>
              <Button
                variant="outline"
                size="sm"
                aria-label={`Hiện lại ${TASKS[s.task].label} ${s.name}`}
                disabled={pending}
                onClick={(e) => act(e.currentTarget, setHidden(s, false), `Đã hiện lại “${TASKS[s.task].label}”`)}
              >
                Hiện lại
              </Button>
            </SuggestionRow>
          ))}
        </ul>
      )}
    </TodaySection>
  );
}
