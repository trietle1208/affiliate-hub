"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { createProduct } from "@/app/products/actions";
import { createVideo, lookupLink, type LinkInfo } from "@/app/videos/actions";
import { ProductForm } from "@/components/products/product-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { VideoForm } from "@/components/videos/video-form";
import { detectInput, type LinkKind } from "@/lib/links";
import { shortcutBlocked } from "@/lib/shortcuts";
import { cn } from "@/lib/utils";

const KINDS: { value: LinkKind; label: string }[] = [
  { value: "video", label: "Video" },
  { value: "product", label: "Sản phẩm" },
];

function FormSkeleton() {
  return (
    <div role="status" aria-label="Đang xem link" className="grid gap-4">
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-8" />
      ))}
    </div>
  );
}

function QuickAdd({ onClose, onSaveMore }: { onClose: () => void; onSaveMore: () => void }) {
  const router = useRouter();
  const uid = useId();
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState<LinkKind | null>(null); // người dùng tự chọn loại
  const [found, setFound] = useState<{ link: string; info: LinkInfo | null } | null>(null);

  const input = detectInput(text);
  const link = input && input.kind !== "text" ? input.url : null;

  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!link) return;
    let stale = false;
    const timer = setTimeout(async () => {
      // Không xem được link thì vẫn hiện form để nhập tay.
      const info = await lookupLink(link).catch(() => null);
      if (stale) return;
      if (info?.existing) {
        toast.info(`Link này đã có: ${info.existing.name}`);
        close.current();
        router.push(info.existing.href);
        return;
      }
      setFound({ link, info });
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [link, router]);

  const ready = found !== null && found.link === link;
  const info = ready ? found.info : null;
  const url = info?.url ?? link ?? "";
  const detected = info?.kind ?? (input && input.kind !== "text" ? input.kind : "unknown");
  const kind = chosen ?? (detected === "unknown" ? null : detected);

  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${uid}-input`}>Link hoặc tên sản phẩm</FieldLabel>
        <Input
          id={`${uid}-input`}
          autoFocus
          autoComplete="off"
          placeholder="Dán link video, link sản phẩm hoặc gõ tên"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setChosen(null);
          }}
        />
      </Field>

      {link && (
        <div role="group" aria-labelledby={`${uid}-kind`} className="flex items-center gap-2">
          <span id={`${uid}-kind`} aria-live="polite" className="mr-auto text-muted-foreground">
            {kind ? "Lưu thành" : "Đây là sản phẩm hay video?"}
          </span>
          {KINDS.map(({ value, label }) => (
            <Button
              key={value}
              size="sm"
              variant="outline"
              aria-pressed={kind === value}
              onClick={() => setChosen(value)}
              className={cn(
                kind === value && "border-ring bg-accent font-semibold text-accent-foreground hover:bg-accent",
              )}
            >
              {kind === value && <CheckIcon />}
              {label}
            </Button>
          ))}
        </div>
      )}

      {input?.kind === "text" && (
        <ProductForm
          autoFocus={false}
          values={{ name: input.text }}
          submitLabel="Lưu sản phẩm"
          action={createProduct}
          onClose={onClose}
          onSaveMore={onSaveMore}
        />
      )}
      {/* Chưa rõ loại thì không hiện khung chờ, để hai nút chọn loại không nhảy chỗ */}
      {link && !ready && kind && <FormSkeleton />}
      {ready && kind === "product" && (
        <ProductForm
          key={url}
          defaultValues={{ name: "", product_url: url }}
          submitLabel="Lưu sản phẩm"
          action={createProduct}
          onClose={onClose}
          onSaveMore={onSaveMore}
        />
      )}
      {ready && kind === "video" && (
        <>
          {info?.thumbnail_url && (
            // eslint-disable-next-line @next/next/no-img-element -- ảnh xem trước từ TikTok, lưu xong mới có bản local
            <img src={info.thumbnail_url} alt="" referrerPolicy="no-referrer" className="h-24 rounded-sm object-cover" />
          )}
          {!info?.title && (
            <p className="text-xs text-muted-foreground">Không lấy được tiêu đề và ảnh từ TikTok. Bạn nhập tay bên dưới.</p>
          )}
          <VideoForm
            key={url}
            defaultValues={{ title: info?.title ?? "", creator_name: info?.creator_name ?? "" }}
            submitLabel="Lưu video"
            action={(values) => createVideo(url, values)}
            onClose={onClose}
            onSaveMore={onSaveMore}
          />
        </>
      )}
    </>
  );
}

function QuickAddDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [round, setRound] = useState(0); // "Lưu và thêm tiếp" bắt đầu lại với ô trống
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Thêm nhanh</DialogTitle>
        </DialogHeader>
        <QuickAdd key={round} onClose={() => onOpenChange(false)} onSaveMore={() => setRound((n) => n + 1)} />
      </DialogContent>
    </Dialog>
  );
}

/** Nút Thêm nhanh ở menu trái, mở được bằng phím N. */
export function QuickAddButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "n" || e.repeat || shortcutBlocked(e)) return;
      if (document.activeElement?.closest("[role=combobox]")) return; // ô chọn dùng chữ cái để nhảy tới mục
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <Button variant="outline" className="justify-between px-2.5" aria-keyshortcuts="n" onClick={() => setOpen(true)}>
        <span className="flex items-center gap-2">
          <PlusIcon /> Thêm nhanh
        </span>
        <kbd className="font-sans text-xs font-medium text-muted-foreground">N</kbd>
      </Button>
      <QuickAddDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

export function AddVideoButton({ variant = "default" }: { variant?: "default" | "outline" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <PlusIcon /> Thêm video
      </Button>
      <QuickAddDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
