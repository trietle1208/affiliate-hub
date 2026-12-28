"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLinkIcon, Trash2Icon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { deleteIdea, moveIdea, setIdeaDropped } from "@/app/ideas/actions";
import { ideaNotes } from "@/components/products/notes";
import { SaveFormFooter, useSaveForm } from "@/components/save-form";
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
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { moveResult, nextStep, STAGE_LABELS, type IdeaRow } from "@/lib/ideas";
import { fieldRule, IDEA_STAGES, PostedInput, type IdeaStage, type PostedFormValues } from "@/lib/schemas";
import { dropBriefDraft } from "./brief-store";
import { dropScriptDraft } from "./script-store";

function PostedForm({ idea, onClose }: { idea: IdeaRow; onClose: () => void }) {
  const uid = useId();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PostedFormValues>({ defaultValues: { posted_url: idea.posted_url ?? "" } });
  const save = useSaveForm(
    { handleSubmit, setError },
    { action: (v) => moveIdea(idea.id, "posted", v.posted_url), saved: `Đã chuyển sang ${STAGE_LABELS.posted}` },
  );
  return (
    <form onSubmit={save(onClose)} noValidate className="grid gap-4">
      <Field data-invalid={!!errors.posted_url}>
        <FieldLabel htmlFor={uid}>Link video đã đăng</FieldLabel>
        <Input
          id={uid}
          autoFocus
          autoComplete="off"
          placeholder="https://www.tiktok.com/@ten/video/…"
          aria-invalid={!!errors.posted_url}
          {...register("posted_url", { validate: fieldRule(PostedInput.shape.posted_url) })}
        />
        <FieldError>{errors.posted_url?.message}</FieldError>
      </Field>
      <SaveFormFooter saving={isSubmitting} submitLabel="Đánh dấu đã đăng" onClose={onClose} />
    </form>
  );
}

/**
 * Chuyển giai đoạn theo quy tắc ở lib/ideas.ts: chuyển ngay, mở tab còn thiếu nội dung, hoặc hỏi link khi đã đăng.
 * Component dùng hook này phải hiện `dialog`. `onMove` chạy trong transition, để thẻ Kanban đổi cột ngay.
 */
export function useMoveIdea(onMove?: (id: string, to: IdeaStage) => void) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [posting, setPosting] = useState<IdeaRow | null>(null);
  const [open, setOpen] = useState(false);

  const move = (idea: IdeaRow, to: IdeaStage) => {
    if (to === idea.stage) return;
    const result = moveResult(idea, to);
    if (result !== "move") return router.push(`/ideas/${idea.id}?tab=${result}`);
    if (to === "posted") {
      setPosting(idea);
      return setOpen(true);
    }
    startTransition(async () => {
      onMove?.(idea.id, to);
      try {
        const r = await moveIdea(idea.id, to);
        if (r.ok) toast.success(`Đã chuyển sang ${STAGE_LABELS[to]}`);
        else toast.error(r.message);
      } catch {
        toast.error("Không chuyển được giai đoạn, thử lại sau");
      }
    });
  };

  const dialog = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Đánh dấu đã đăng</DialogTitle>
          <DialogDescription className="break-words">
            Dán link để mở lại “{posting?.title}” sau này. Chưa có link thì để trống.
          </DialogDescription>
        </DialogHeader>
        {posting && <PostedForm idea={posting} onClose={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );

  return { move, pending, dialog };
}

/** Menu "Chuyển giai đoạn", thay cho kéo thẻ. */
export function StageMenu({
  idea,
  move,
  size,
}: {
  idea: IdeaRow;
  move: (idea: IdeaRow, to: IdeaStage) => void;
  size?: "sm";
}) {
  return (
    <Select value={idea.stage} onValueChange={(v) => v && move(idea, v)}>
      <SelectTrigger size={size} aria-label={`Chuyển giai đoạn của ${idea.title}, đang là ${STAGE_LABELS[idea.stage]}`}>
        Chuyển giai đoạn
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {IDEA_STAGES.map((s) => (
          <SelectItem key={s} value={s}>
            {STAGE_LABELS[s]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

async function restore(id: string) {
  try {
    const r = await setIdeaDropped(id, false);
    if (r.ok) toast.success("Đã khôi phục ý tưởng");
    else toast.error(r.message);
  } catch {
    toast.error("Không khôi phục được, thử lại sau");
  }
}

async function drop(id: string, title: string) {
  try {
    const r = await setIdeaDropped(id, true);
    if (r.ok)
      toast.success(`Đã bỏ “${title}”`, { action: { label: "Hoàn tác", onClick: () => void restore(id) } });
    else toast.error(r.message);
  } catch {
    toast.error("Không bỏ được ý tưởng, thử lại sau");
  }
}

/** Nút bước tiếp theo; ý tưởng đã bỏ thì là Khôi phục. Trong trang làm việc thì đây là nút chính. */
export function NextStepButton({ idea, inWorkspace = false }: { idea: IdeaRow; inWorkspace?: boolean }) {
  const { move, pending, dialog } = useMoveIdea();
  const [restoring, startRestore] = useTransition();
  const style = inWorkspace ? ({} as const) : ({ variant: "outline", size: "sm" } as const);
  const step = nextStep(idea);

  if (idea.dropped)
    return (
      <Button {...style} disabled={restoring} onClick={() => startRestore(() => restore(idea.id))}>
        Khôi phục
      </Button>
    );
  if (!step) return null;
  const { label, to } = step;

  if (to === "video")
    return (
      <a href={idea.posted_url ?? undefined} target="_blank" rel="noopener noreferrer" className={buttonVariants(style)}>
        <ExternalLinkIcon aria-hidden /> {label}
      </a>
    );
  if (to === "product" && inWorkspace)
    return (
      <Button
        onClick={(e) =>
          // Tìm trong trang này: Next giữ trang vừa rời đi ở dạng ẩn, cũng có thể có ô tìm sản phẩm.
          e.currentTarget
            .closest("[data-workspace]")
            ?.querySelector<HTMLInputElement>("[data-related=product] input")
            ?.focus()
        }
      >
        {label}
      </Button>
    );
  if (to === "product" || to === "brief" || to === "script")
    return (
      <Link
        href={to === "product" ? `/ideas/${idea.id}` : `/ideas/${idea.id}?tab=${to}`}
        replace={inWorkspace}
        className={buttonVariants(style)}
      >
        {label}
      </Link>
    );
  return (
    <>
      <Button {...style} disabled={pending} onClick={() => move(idea, to)}>
        {label}
      </Button>
      {dialog}
    </>
  );
}

/** Chuyển giai đoạn, Bỏ, Xóa ở trang làm việc. */
export function WorkspaceActions({ idea }: { idea: IdeaRow }) {
  const router = useRouter();
  const { move, dialog } = useMoveIdea();
  const [deleting, setDeleting] = useState(false);
  const [pending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      try {
        const r = await deleteIdea(idea.id);
        if (!r.ok) return void toast.error(r.message);
        ideaNotes.discard(idea.id);
        dropBriefDraft(idea.id);
        dropScriptDraft(idea.id);
        toast.success(`Đã xóa “${idea.title}”`);
        router.replace("/ideas");
      } catch {
        toast.error("Không xóa được, thử lại sau");
      }
    });

  return (
    <>
      {!idea.dropped && (
        <>
          <StageMenu idea={idea} move={move} />
          <Button variant="outline" disabled={pending} onClick={() => startTransition(() => drop(idea.id, idea.title))}>
            Bỏ
          </Button>
        </>
      )}
      <Button variant="ghost" size="icon" aria-label={`Xóa ${idea.title}`} title="Xóa" onClick={() => setDeleting(true)}>
        <Trash2Icon />
      </Button>
      {dialog}
      <Dialog open={deleting} onOpenChange={setDeleting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xóa ý tưởng này?</DialogTitle>
            <DialogDescription className="break-words">
              “{idea.title}” cùng Brief, mọi phiên bản kịch bản và ghi chú sẽ mất, không khôi phục được. Sản phẩm và video tham khảo vẫn còn.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(false)}>
              Giữ lại
            </Button>
            <Button variant="destructive" disabled={pending} onClick={remove}>
              {pending ? "Đang xóa…" : "Xóa ý tưởng"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
