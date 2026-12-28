"use client";

import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent, type ReactNode } from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { updateProductField, type ActionResult } from "@/app/products/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { InlineField as Field } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const LABELS: Record<Exclude<Field, "status">, string> = {
  sale_price: "Giá",
  commission_rate: "Hoa hồng %",
  category: "Danh mục",
};

/** Sửa tại chỗ: bấm để thành ô nhập, Enter hoặc rời ô thì lưu, Esc hủy. Lỗi thì giữ chữ đã gõ. */
export function InlineEdit({
  label,
  action,
  value,
  numeric = false,
  list,
  alignRight = false,
  children,
}: {
  label: string;
  action: (text: string) => Promise<ActionResult>;
  /** Giá trị trong ô nhập; phần hiện khi chưa sửa là `children`. */
  value: string;
  numeric?: boolean;
  list?: string;
  alignRight?: boolean;
  children: ReactNode;
}) {
  const uid = useId();
  const [text, setText] = useState<string | null>(null); // null = đang xem
  const [error, setError] = useState<{ message: string; retry: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const refocus = useRef(false);
  const mounted = useRef(false);
  const unsaved = useRef<string | null>(null); // câu báo cho lần lưu lỗi gần nhất chưa xử lý

  // Chuyển sang sản phẩm khác thì ô nhập biến mất: lỗi phải hiện ở thông báo.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (unsaved.current) toast.error(unsaved.current);
      unsaved.current = null;
    };
  }, []);

  const stop = () => {
    setText(null);
    setError(null);
    unsaved.current = null;
  };

  const save = () => {
    if (text === null || pending) return;
    if (text.trim() === value) return stop();
    startTransition(async () => {
      let failure: { message: string; retry: boolean } | null = null;
      try {
        const r = await action(text);
        if (!r.ok) failure = { message: r.message, retry: false };
      } catch {
        failure = { message: "Không kết nối được với app", retry: true };
      }
      if (!failure) return startTransition(stop);
      startTransition(() => setError(failure));
      const report = `Chưa lưu ${label} “${text}”: ${failure.message}`;
      if (mounted.current) unsaved.current = report;
      else toast.error(report);
    });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return; // bộ gõ tiếng Việt đang ghép chữ
    if (e.key === "Enter") {
      e.preventDefault();
      refocus.current = true;
      save();
    } else if (e.key === "Escape" && !pending) {
      refocus.current = true;
      stop();
    }
  };

  if (text === null) {
    return (
      <button
        type="button"
        ref={(el) => {
          if (el && refocus.current) el.focus();
          refocus.current = false;
        }}
        aria-label={`Sửa ${label}`}
        aria-describedby={`${uid}-value`}
        title={`Bấm để sửa ${label}`}
        onClick={() => setText(value)}
        className={cn(
          "-mx-1.5 h-7 max-w-[calc(100%+12px)] cursor-text truncate rounded-md px-1.5 text-left tabular-nums transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring in-data-[slot=table-cell]:max-w-40 in-data-[slot=table-cell]:hover:bg-background",
          alignRight && "text-right",
        )}
      >
        <span id={`${uid}-value`}>{children}</span>
      </button>
    );
  }

  return (
    <div className={cn("relative -mx-1.5 font-normal", numeric && "w-28", alignRight && "ml-auto")}>
      <Input
        autoFocus
        aria-label={label}
        aria-invalid={!!error}
        aria-describedby={error ? `${uid}-error` : undefined}
        inputMode={numeric ? "decimal" : undefined}
        list={list}
        autoComplete="off"
        readOnly={pending}
        value={text}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
          unsaved.current = null;
        }}
        onKeyDown={onKeyDown}
        onBlur={(e) => {
          // Cửa sổ mất focus (Alt+Tab) thì ô nhập vẫn là activeElement: cứ để người dùng gõ tiếp.
          if (document.activeElement !== e.target && !error) save();
        }}
        className={cn("h-7 px-1.5 tabular-nums", alignRight && "text-right", pending && "pr-7")}
      />
      {pending && (
        <Loader2Icon className="absolute top-1.5 right-1.5 size-4 animate-spin text-muted-foreground" aria-label="Đang lưu" />
      )}
      {error && (
        <div id={`${uid}-error`} role="alert" className="py-1 text-left text-xs whitespace-normal text-tone-danger-fg">
          {error.message}
          {error.retry && (
            <Button variant="outline" size="sm" className="mt-1 w-full" onClick={save}>
              Thử lại
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/** Giá, % hoa hồng, danh mục của một sản phẩm. */
export function InlineField({
  id,
  field,
  ...props
}: {
  id: string;
  field: keyof typeof LABELS;
  value: string;
  alignRight?: boolean;
  children: ReactNode;
}) {
  return (
    <InlineEdit
      label={LABELS[field]}
      action={(text) => updateProductField(id, field, text)}
      numeric={field !== "category"}
      list={field === "category" ? "categories" : undefined}
      {...props}
    />
  );
}
