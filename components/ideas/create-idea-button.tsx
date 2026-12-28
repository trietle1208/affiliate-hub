"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LightbulbIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { createIdea } from "@/app/ideas/actions";
import { Button } from "@/components/ui/button";
import type { IdeaInput } from "@/lib/schemas";

/** Tạo ý tưởng từ sản phẩm, video hoặc Hook rồi mở luôn trang làm việc, tên sửa được ở đó. */
export function CreateIdeaButton({
  idea,
  label = "Tạo ý tưởng",
  variant = "default",
  iconOnly = false,
}: {
  idea: IdeaInput;
  label?: string;
  variant?: "default" | "outline";
  iconOnly?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const create = () =>
    startTransition(async () => {
      try {
        const r = await createIdea(idea);
        if (!r.ok) return void toast.error(r.message);
        toast.success("Đã tạo ý tưởng");
        router.push(`/ideas/${r.id}`);
      } catch {
        toast.error("Không tạo được ý tưởng, thử lại sau");
      }
    });

  if (iconOnly)
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`${label}: ${idea.title}`}
        title={label}
        disabled={pending}
        onClick={create}
      >
        {pending ? <Loader2Icon className="animate-spin" /> : <LightbulbIcon />}
      </Button>
    );
  return (
    <Button variant={variant} disabled={pending} onClick={create}>
      {pending && <Loader2Icon className="animate-spin" aria-hidden />}
      {pending ? "Đang tạo" : label}
    </Button>
  );
}
