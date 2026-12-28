"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { XIcon } from "lucide-react";
import { toast } from "sonner";
import { attachToIdea, detachFromIdea } from "@/app/ideas/actions";
import type { ActionResult } from "@/app/products/actions";
import { findRelated, linkProductVideo, unlinkProductVideo } from "@/app/videos/actions";
import { ProductThumb } from "@/components/products/product-thumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { VideoThumb } from "@/components/videos/video-thumb";
import type { RelatedItem, RelatedKind } from "@/lib/related";

const TEXT = {
  product: { noun: "sản phẩm", path: "/products" },
  video: { noun: "video", path: "/videos" },
};

function Item({
  kind,
  item,
  showFigure,
  detail,
  children,
}: {
  kind: RelatedKind;
  item: RelatedItem;
  showFigure: boolean;
  detail?: ReactNode;
  children: ReactNode;
}) {
  return (
    <li>
      <div className="flex min-h-11 items-center gap-2.5 px-6 py-1">
        {kind === "product" ? <ProductThumb path={item.image} /> : <VideoThumb path={item.image} />}
        <p className="min-w-0 flex-1 truncate" title={item.by ? `${item.name}, ${item.by}` : item.name}>
          <Link
            href={`${TEXT[kind].path}?id=${item.id}`}
            className="rounded-sm font-semibold hover:text-accent-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            {item.name}
          </Link>
          {item.by && <span className="text-muted-foreground"> {item.by}</span>}
        </p>
        {showFigure && item.figure && <span className="shrink-0 tabular-nums">{item.figure}</span>}
        {children}
      </div>
      {detail}
    </li>
  );
}

/** Danh sách đã liên kết và ô tìm để liên kết thêm. `kind` là loại của các mục trong danh sách, `ownerId` là bản ghi đang mở. */
export function RelatedItems({
  kind,
  ownerId,
  items,
  forIdea = false,
  details,
}: {
  kind: RelatedKind;
  ownerId: string;
  items: RelatedItem[];
  /** Bản ghi đang mở là ý tưởng; sản phẩm thì chỉ có một, gắn cái khác là thay. */
  forIdea?: boolean;
  /** Phần hiện thêm dưới từng mục, theo id. */
  details?: Record<string, ReactNode>;
}) {
  const uid = useId();
  const { noun } = TEXT[kind];
  const verb = forIdea ? "gắn" : "liên kết";
  const Verb = forIdea ? "Gắn" : "Liên kết";
  const search = `Tìm ${noun} để ${verb}`;
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [found, setFound] = useState<{ q: string; items: RelatedItem[] | null } | null>(null); // items null = tìm lỗi
  const [pending, startTransition] = useTransition();
  const q = text.trim();

  useEffect(() => {
    if (!q) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const result = await findRelated(kind, q).catch(() => null);
      if (!stale) setFound({ q, items: result });
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [kind, q]);

  const type = (value: string) => {
    setText(value);
    if (!value.trim()) setFound(null);
  };

  const run = (
    action: () => Promise<ActionResult>,
    { done, undo }: { done: string; undo?: () => void },
  ) =>
    startTransition(async () => {
      try {
        const r = await action();
        if (r.ok) toast.success(done, undo && { action: { label: "Hoàn tác", onClick: undo } });
        else toast.error(r.message);
      } catch {
        toast.error("Không lưu được, thử lại sau");
      }
    });

  const pair = (id: string) =>
    kind === "product" ? { product_id: id, video_id: ownerId } : { product_id: ownerId, video_id: id };
  const link = (item: RelatedItem) =>
    run(() => (forIdea ? attachToIdea(ownerId, kind, item.id) : linkProductVideo(pair(item.id))), {
      done: `Đã ${verb} “${item.name}”`,
    });
  const unlink = (item: RelatedItem) =>
    run(() => (forIdea ? detachFromIdea(ownerId, kind, item.id) : unlinkProductVideo(pair(item.id))), {
      done: `Đã bỏ ${verb} “${item.name}”`,
      undo: () => link(item),
    });

  const linked = new Set(items.map((i) => i.id));

  return (
    <div data-related={kind} className="pb-4">
      {items.length > 0 ? (
        <ul aria-label={`Các ${noun} đã ${verb}`}>
          {items.map((item) => (
            <Item key={item.id} kind={kind} item={item} showFigure={!forIdea} detail={details?.[item.id]}>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Bỏ ${verb} ${item.name}`}
                title={`Bỏ ${verb}`}
                disabled={pending}
                onClick={() => {
                  input.current?.focus(); // nút này sắp biến mất
                  unlink(item);
                }}
              >
                <XIcon aria-hidden />
              </Button>
            </Item>
          ))}
        </ul>
      ) : (
        <p className="px-6 text-muted-foreground">Chưa {verb} {noun} nào.</p>
      )}
      <div className="px-6 pt-2">
        <Input
          ref={input}
          aria-label={search}
          aria-controls={`${uid}-results`}
          placeholder={search}
          autoComplete="off"
          maxLength={200}
          value={text}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") type("");
          }}
        />
      </div>
      <div id={`${uid}-results`} role="status" aria-busy={q !== (found?.q ?? "")} className="pt-1">
        {q && !found && (
          <div className="flex h-11 items-center px-6">
            <Skeleton className="w-2/3" />
          </div>
        )}
        {found?.items === null && (
          <p className="px-6 pt-1 text-xs text-tone-danger-fg">Không tìm được. Sửa từ đang tìm để thử lại.</p>
        )}
        {found?.items?.length === 0 && (
          <p className="px-6 pt-1 text-muted-foreground">
            Không có {noun} nào khớp “{found.q}”.
          </p>
        )}
        {found?.items && found.items.length > 0 && (
          <ul aria-label="Kết quả tìm">
            {found.items.map((item) => (
              <Item key={item.id} kind={kind} item={item} showFigure={!forIdea}>
                {linked.has(item.id) ? (
                  <span className="text-xs font-medium text-muted-foreground">Đã {verb}</span>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`${Verb} ${item.name}`}
                    disabled={pending}
                    onClick={() => {
                      input.current?.focus();
                      link(item);
                    }}
                  >
                    {Verb}
                  </Button>
                )}
              </Item>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
