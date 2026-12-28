"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, PlusIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { createIdea } from "@/app/ideas/actions";
import { createProduct } from "@/app/products/actions";
import { createVideo, lookupLink, type LinkInfo } from "@/app/videos/actions";
import { ProductForm } from "@/components/products/product-form";
import { SaveFormFooter, useSaveForm } from "@/components/save-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { VideoForm } from "@/components/videos/video-form";
import { detectInput, type LinkKind } from "@/lib/links";
import { shortcutBlocked } from "@/lib/shortcuts";
import { cn } from "@/lib/utils";

type Kind = LinkKind | "idea";
const LABELS: Record<Kind, string> = { idea: "Ý tưởng", video: "Video", product: "Sản phẩm" };

function FormSkeleton() {
  return (
    <div role="status" aria-label="Đang xem link" className="grid gap-4">
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-8" />
      ))}
    </div>
  );
}

/** Chữ gõ ở ô trên là tên ý tưởng. `id` để Enter ở ô đó gửi form này. */
function IdeaForm({
  id,
  title,
  onClose,
  onSaveMore,
}: {
  id: string;
  title: string;
  onClose: () => void;
  onSaveMore: () => void;
}) {
  const {
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm();
  const save = useSaveForm(
    { handleSubmit, setError },
    { action: () => createIdea({ title }), saved: "Đã lưu ý tưởng", path: "/ideas/" },
  );
  return (
    <form id={id} onSubmit={save(onClose)}>
      <SaveFormFooter
        saving={isSubmitting}
        submitLabel="Lưu ý tưởng"
        onClose={onClose}
        onSaveMore={save(onSaveMore)}
      />
    </form>
  );
}

function QuickAdd({ onClose, onSaveMore }: { onClose: () => void; onSaveMore: () => void }) {
  const router = useRouter();
  const uid = useId();
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState<Kind | null>(null); // người dùng tự chọn loại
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
  const isText = input?.kind === "text";
  const detected = isText ? "idea" : (info?.kind ?? input?.kind ?? "unknown");
  const kind = chosen ?? (detected === "unknown" ? null : detected);

  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${uid}-input`}>Link hoặc ý tưởng</FieldLabel>
        <Input
          id={`${uid}-input`}
          autoFocus
          autoComplete="off"
          form={isText && kind === "idea" ? `${uid}-idea` : undefined}
          placeholder="Dán link video, link sản phẩm hoặc gõ ý tưởng"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            // Đang gõ tiếp chữ thường thì giữ loại đã chọn; đổi link thì nhận lại từ đầu
            if (!isText || detectInput(e.target.value)?.kind !== "text") setChosen(null);
          }}
        />
      </Field>

      {input && (
        <div role="group" aria-labelledby={`${uid}-kind`} className="flex items-center gap-2">
          <span id={`${uid}-kind`} aria-live="polite" className="mr-auto text-muted-foreground">
            {kind ? "Lưu thành" : "Đây là sản phẩm hay video?"}
          </span>
          {([isText ? "idea" : "video", "product"] as const).map((value) => (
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
              {LABELS[value]}
            </Button>
          ))}
        </div>
      )}

      {isText && kind === "idea" && (
        <IdeaForm id={`${uid}-idea`} title={input.text} onClose={onClose} onSaveMore={onSaveMore} />
      )}
      {isText && kind === "product" && (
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
          {!info?.title && (
            <p className="text-xs text-muted-foreground">Không lấy được tiêu đề và ảnh từ TikTok. Bạn dán ảnh và nhập tay bên dưới.</p>
          )}
          <VideoForm
            key={url}
            defaultValues={{ title: info?.title ?? "", creator_name: info?.creator_name ?? "" }}
            thumbnail={info?.thumbnail_url ?? null}
            submitLabel="Lưu video"
            action={(values, image) => createVideo(url, values, image)}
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

/** Nút Thêm ở đầu trang Ý tưởng và Video, mở cùng hộp thoại Thêm nhanh. */
export function AddButton({ label, variant = "default" }: { label: string; variant?: "default" | "outline" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <PlusIcon /> {label}
      </Button>
      <QuickAddDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
