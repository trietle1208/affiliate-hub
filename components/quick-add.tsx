"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { useRouter } from "next/navigation";
import { useForm, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";
import { CheckIcon, Loader2Icon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { createProduct, type CreateResult } from "@/app/products/actions";
import { createVideo, lookupLink } from "@/app/videos/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { EMPTY_VIDEO, pasteImage, VideoFields } from "@/components/videos/video-fields";
import type { ExistingRecord } from "@/lib/links";
import type { ProductFormValues, VideoFormValues } from "@/lib/schemas";
import { shortcutBlocked } from "@/lib/shortcuts";
import { detectLink, videoFromLink, type LinkKind } from "@/lib/tiktok";
import { cn } from "@/lib/utils";

const KINDS: Record<LinkKind, { label: string; href: string }> = {
  video: { label: "Video", href: "/videos" },
  product: { label: "Sản phẩm", href: "/products" },
};

type ProductValues = Pick<ProductFormValues, "name" | "sale_price" | "commission_rate" | "category">;
const EMPTY_PRODUCT: ProductValues = { name: "", sale_price: "", commission_rate: "", category: "" };

function showErrors<T extends FieldValues>(form: UseFormReturn<T>, errors: Record<string, string> = {}) {
  for (const [name, message] of Object.entries(errors)) form.setError(name as Path<T>, { message });
}

function QuickAddForm({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const uid = useId();
  const linkInput = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [picked, setPicked] = useState<LinkKind | null>(null); // người dùng tự chọn loại
  const [resolved, setResolved] = useState<LinkKind | null>(null); // link rút gọn thật ra là gì
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const video = useForm<VideoFormValues>({ defaultValues: EMPTY_VIDEO });
  const product = useForm<ProductValues>({ defaultValues: EMPTY_PRODUCT });
  void video.formState.dirtyFields; // đăng ký theo dõi để getFieldState().isDirty đúng

  const detected = detectLink(link);
  const kind = picked ?? resolved ?? (detected === "unknown" ? null : detected);

  // Mỗi lần đổi link là một lượt kiểm tra mới; kết quả của lượt cũ bị bỏ.
  const turn = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      turn.current = -1;
    },
    [],
  );

  const open = (r: Pick<ExistingRecord, "kind" | "id">) => {
    onClose();
    router.push(`${KINDS[r.kind].href}?id=${r.id}`);
  };
  const openExisting = (r: ExistingRecord, message: string) => {
    toast.info(message);
    open(r);
  };

  const fillCreator = (creator: string | null | undefined) => {
    if (!video.getFieldState("creator_name").isDirty) video.setValue("creator_name", creator ?? "");
  };

  const changeLink = (value: string) => {
    setLink(value);
    setLinkError(null);
    setPicked(null);
    setResolved(null);
    clearTimeout(timer.current);
    const current = ++turn.current;
    const isLink = detectLink(value) !== null;
    setChecking(isLink);
    if (!isLink) return;
    fillCreator(videoFromLink(value)?.creator);
    timer.current = setTimeout(async () => {
      // Kiểm tra lỗi thì thôi: lúc lưu server kiểm tra lại.
      const info = await lookupLink(value).catch(() => null);
      if (current !== turn.current) return;
      setChecking(false);
      if (!info) return;
      if (info.existing) return openExisting(info.existing, `Link này đã có: “${info.existing.title}”`);
      setResolved(info.kind);
      if (info.creator) fillCreator(info.creator);
    }, 300);
  };

  const rejectLink = (message: string) => {
    setLinkError(message);
    linkInput.current?.focus();
  };

  const save = async (addMore: boolean) => {
    if (saving) return;
    if (!detected) return rejectLink("Dán link video hoặc link sản phẩm, bắt đầu bằng https://");
    if (!kind) return rejectLink("Chọn Video hoặc Sản phẩm trước khi lưu");
    clearTimeout(timer.current);
    turn.current++;
    setChecking(false);
    setSaving(true);
    let r: CreateResult;
    try {
      r =
        kind === "video"
          ? await createVideo({ ...video.getValues(), video_url: link }, image)
          : await createProduct({ ...product.getValues(), product_url: link });
    } catch {
      return void toast.error("Không lưu được, thử lại sau");
    } finally {
      setSaving(false);
    }
    if (!r.ok) {
      if (r.existing) return openExisting(r.existing, r.message);
      const { video_url, product_url, ...errors } = r.errors ?? {};
      const badLink = video_url ?? product_url;
      if (badLink) rejectLink(badLink);
      if (kind === "video") showErrors(video, errors);
      else showErrors(product, errors);
      return void toast.error(r.message);
    }

    const saved = { kind, id: r.id };
    toast.success(`Đã lưu ${KINDS[kind].label.toLowerCase()}`, {
      duration: 8000,
      action: { label: "Mở", onClick: () => open(saved) },
    });
    if (!addMore) return onClose();
    video.reset(EMPTY_VIDEO);
    product.reset(EMPTY_PRODUCT);
    setImage(null);
    changeLink("");
    linkInput.current?.focus();
  };

  const productField = (name: keyof ProductValues, label: string, props: ComponentProps<typeof Input> = {}) => {
    const error = product.formState.errors[name]?.message;
    return (
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={`${uid}-${name}`}>{label}</FieldLabel>
        <Input id={`${uid}-${name}`} aria-invalid={!!error} autoComplete="off" {...product.register(name)} {...props} />
        <FieldError>{error}</FieldError>
      </Field>
    );
  };

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save(false);
      }}
      onPaste={(e) => kind === "video" && pasteImage(e, setImage)}
    >
      <Field data-invalid={!!linkError}>
        <FieldLabel htmlFor={`${uid}-link`}>Link</FieldLabel>
        <div className="relative">
          <Input
            ref={linkInput}
            id={`${uid}-link`}
            autoFocus
            autoComplete="off"
            placeholder="https://…"
            aria-invalid={!!linkError}
            aria-describedby={linkError ? `${uid}-link-error` : undefined}
            className={cn(checking && "pr-8")}
            value={link}
            onChange={(e) => changeLink(e.target.value)}
          />
          {checking && (
            <Loader2Icon
              className="absolute top-2 right-2 size-4 animate-spin text-muted-foreground"
              aria-label="Đang kiểm tra link"
            />
          )}
        </div>
        <FieldError id={`${uid}-link-error`}>{linkError}</FieldError>
      </Field>

      {detected && (
        <fieldset className="grid gap-1">
          <legend className="mb-1 text-xs font-medium text-muted-foreground">
            {kind ? "Lưu thành" : "Đây là sản phẩm hay video?"}
          </legend>
          <div className="flex gap-2">
            {(Object.keys(KINDS) as LinkKind[]).map((k) => (
              <label
                key={k}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "cursor-pointer has-checked:border-ring has-checked:bg-accent has-checked:font-semibold has-checked:text-accent-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                )}
              >
                <input
                  type="radio"
                  name={`${uid}-kind`}
                  checked={kind === k}
                  onChange={() => {
                    setPicked(k);
                    setLinkError(null);
                  }}
                  className="peer sr-only"
                />
                <CheckIcon className="hidden peer-checked:block" aria-hidden />
                {KINDS[k].label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {detected && kind === "video" && <VideoFields form={video} image={image} onImage={setImage} />}
      {detected && kind === "product" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">{productField("name", "Tên sản phẩm *")}</div>
          {productField("sale_price", "Giá bán (đ)", { inputMode: "decimal" })}
          {productField("commission_rate", "% hoa hồng", { inputMode: "decimal" })}
          <div className="sm:col-span-2">{productField("category", "Danh mục", { list: "categories" })}</div>
        </div>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Hủy
        </Button>
        {detected && kind && (
          <>
            <Button type="button" variant="outline" disabled={saving} onClick={() => save(true)}>
              Lưu và thêm tiếp
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Đang lưu…" : `Lưu ${KINDS[kind].label.toLowerCase()}`}
            </Button>
          </>
        )}
      </DialogFooter>
    </form>
  );
}

function QuickAddDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Thêm nhanh</DialogTitle>
          <DialogDescription>Dán link video TikTok hoặc link sản phẩm, app tự nhận ra loại.</DialogDescription>
        </DialogHeader>
        <QuickAddForm onClose={() => onOpenChange(false)} />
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

/** Nút ở trang Video: cùng hộp thoại, vì video luôn bắt đầu từ một link. */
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
