"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLinkIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { deleteVideo, updateVideo } from "@/app/videos/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { videoName, type VideoRow } from "@/lib/videos";
import { VideoForm } from "./video-form";

/** Video đang mở (`?id=`). Đóng hoặc lưu xong thì về lại danh sách, focus về dòng đã mở. */
export function VideoDialog({
  open,
  video: current,
  closeHref,
}: {
  open: boolean;
  video: VideoRow | null;
  closeHref: string;
}) {
  const router = useRouter();
  const close = () => router.replace(closeHref, { scroll: false });

  // Trong lúc hộp thoại đang đóng, URL đã hết `id`: giữ nội dung cũ thay vì nháy sang "Không tìm thấy".
  const [video, setVideo] = useState(current);
  if (open && video !== current) setVideo(current);

  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    if (open) row.current = document.querySelector<HTMLElement>("[data-row-link][aria-current]");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto" finalFocus={row}>
        <DialogHeader>
          <DialogTitle>{video ? "Sửa video" : "Không tìm thấy video"}</DialogTitle>
          {!video && <DialogDescription>Link không đúng hoặc video đã bị xóa.</DialogDescription>}
        </DialogHeader>
        {video ? (
          <>
            <div className="flex items-end gap-4">
              {video.thumbnail_path && (
                // eslint-disable-next-line @next/next/no-img-element -- ảnh local qua /api/files, không cần tối ưu
                <img
                  src={`/api/files/${encodeURIComponent(video.thumbnail_path)}`}
                  alt=""
                  className="h-24 rounded-sm object-cover"
                />
              )}
              <a
                href={video.video_url}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
              >
                <ExternalLinkIcon aria-hidden /> Mở link video
              </a>
            </div>
            <VideoForm
              key={video.id}
              defaultValues={{
                title: video.title ?? "",
                creator_name: video.creator_name ?? "",
                category: video.category ?? "",
                content_type: video.content_type ?? "",
                notes: video.notes ?? "",
              }}
              submitLabel="Lưu video"
              action={(values) => updateVideo(video.id, values)}
              onClose={close}
            />
          </>
        ) : (
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              Về danh sách
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function DeleteVideoButton({ video }: { video: Pick<VideoRow, "id" | "title" | "creator_name"> }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const name = videoName(video);

  const remove = () =>
    startTransition(async () => {
      try {
        const r = await deleteVideo(video.id);
        if (!r.ok) return void toast.error(r.message);
        toast.success(`Đã xóa "${name}"`);
        setOpen(false);
      } catch {
        toast.error("Không xóa được, thử lại sau");
      }
    });

  return (
    <>
      <Button variant="ghost" size="icon-sm" aria-label={`Xóa ${name}`} title="Xóa" onClick={() => setOpen(true)}>
        <Trash2Icon />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xóa video này?</DialogTitle>
            <DialogDescription className="break-words">
              &ldquo;{name}&rdquo; cùng ảnh, ghi chú, số liệu và phân tích sẽ mất, không khôi phục được.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Giữ lại
            </Button>
            <Button variant="destructive" disabled={pending} onClick={remove}>
              {pending ? "Đang xóa…" : "Xóa video"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
