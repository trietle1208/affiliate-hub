"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { deleteVideo, updateVideo } from "@/app/videos/actions";
import { videoNotes } from "@/components/products/notes";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { videoName, type VideoRow } from "@/lib/videos";
import { clearAnalysis } from "./analysis-store";
import { VideoForm } from "./video-form";

type DialogProps = { video: VideoRow; open: boolean; onOpenChange: (open: boolean) => void };

function EditDialog({ video, open, onOpenChange }: DialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Sửa video</DialogTitle>
        </DialogHeader>
        <EditForm video={video} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

// Mount khi hộp thoại mở, nên luôn lấy ghi chú mới nhất dù bản tự lưu chưa kịp về server.
function EditForm({ video, onClose }: { video: VideoRow; onClose: () => void }) {
  const { id } = video;
  const [values] = useState(() => ({
    title: video.title ?? "",
    creator_name: video.creator_name ?? "",
    category: video.category ?? "",
    content_type: video.content_type ?? "",
    notes: videoNotes.get(id)?.text ?? video.notes ?? "",
  }));
  useEffect(() => void videoNotes.flush(id), [id]);
  return (
    <VideoForm
      defaultValues={values}
      thumbnail={video.thumbnail_path && `/api/files/${encodeURIComponent(video.thumbnail_path)}`}
      submitLabel="Lưu video"
      action={async (next, image) => {
        const r = await updateVideo(id, next, image);
        if (r.ok) videoNotes.discard(id);
        return r;
      }}
      onClose={onClose}
    />
  );
}

function DeleteDialog({ video, open, onOpenChange, onDeleted }: DialogProps & { onDeleted?: () => void }) {
  const [pending, startTransition] = useTransition();
  const name = videoName(video);

  const remove = () =>
    startTransition(async () => {
      try {
        const r = await deleteVideo(video.id);
        if (!r.ok) return void toast.error(r.message);
        videoNotes.discard(video.id);
        clearAnalysis(video.id);
        toast.success(`Đã xóa "${name}"`);
        onOpenChange(false);
        onDeleted?.();
      } catch {
        toast.error("Không xóa được, thử lại sau");
      }
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Xóa video này?</DialogTitle>
          <DialogDescription className="break-words">
            &ldquo;{name}&rdquo; cùng ảnh, ghi chú, số liệu, phân tích và liên kết với sản phẩm, ý tưởng sẽ mất, không
            khôi phục được. Hook đã lưu và ý tưởng dùng video này vẫn còn.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Giữ lại
          </Button>
          <Button variant="destructive" disabled={pending} onClick={remove}>
            {pending ? "Đang xóa…" : "Xóa video"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Sửa và xóa ngay trên dòng của danh sách. */
export function VideoRowActions({ video }: { video: VideoRow }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const name = videoName(video);
  return (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="icon-sm" aria-label={`Sửa ${name}`} title="Sửa" onClick={() => setEditing(true)}>
        <PencilIcon />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label={`Xóa ${name}`} title="Xóa" onClick={() => setDeleting(true)}>
        <Trash2Icon />
      </Button>
      <EditDialog video={video} open={editing} onOpenChange={setEditing} />
      <DeleteDialog video={video} open={deleting} onOpenChange={setDeleting} />
    </div>
  );
}

/** Sửa và xóa ở đầu bảng bên phải; xóa xong thì đóng bảng. */
export function VideoPanelActions({ video, closeHref }: { video: VideoRow; closeHref: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setEditing(true)}>
        <PencilIcon /> Sửa
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Xóa ${videoName(video)}`}
        title="Xóa"
        onClick={() => setDeleting(true)}
      >
        <Trash2Icon />
      </Button>
      <EditDialog video={video} open={editing} onOpenChange={setEditing} />
      <DeleteDialog
        video={video}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={() => router.replace(closeHref, { scroll: false })}
      />
    </>
  );
}
