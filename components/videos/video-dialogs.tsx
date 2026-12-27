"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { deleteVideo, updateVideo } from "@/app/videos/actions";
import { DeleteDialog } from "@/components/delete-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { VideoFormValues } from "@/lib/schemas";
import { toVideoForm, type VideoRow } from "@/lib/videos";
import { pasteImage, VideoFields } from "./video-fields";

function EditForm({ video, onClose }: { video: VideoRow; onClose: () => void }) {
  const form = useForm<VideoFormValues>({ defaultValues: toVideoForm(video) });
  const [image, setImage] = useState<File | null>(null);

  const submit = form.handleSubmit(async (values) => {
    try {
      const r = await updateVideo(video.id, values, image);
      if (!r.ok) {
        for (const [name, message] of Object.entries(r.errors ?? {})) {
          form.setError(name as keyof VideoFormValues, { message });
        }
        return void toast.error(r.message);
      }
    } catch {
      return void toast.error("Không lưu được, thử lại sau");
    }
    toast.success("Đã lưu video");
    onClose();
  });

  return (
    <form onSubmit={submit} onPaste={(e) => pasteImage(e, setImage)} noValidate className="grid gap-4">
      <VideoFields full form={form} image={image} onImage={setImage} savedImage={video.thumbnail_path} />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Đang lưu…" : "Lưu video"}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Nội dung của /videos?id=…: đóng hộp thoại là bỏ `id` khỏi URL. */
export function VideoDialog({ video, closeHref }: { video: VideoRow | null; closeHref: string }) {
  const router = useRouter();
  const [closing, startTransition] = useTransition();
  const close = () => startTransition(() => router.replace(closeHref, { scroll: false }));

  return (
    <Dialog open={!closing} onOpenChange={(open) => !open && close()}>
      <DialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]"
        // Hộp thoại mở theo URL nên không có nút mở để focus quay về: đưa về dòng của video
        finalFocus={() => document.querySelector<HTMLElement>("[data-row-link][aria-current]")}
      >
        <DialogHeader>
          <DialogTitle>{video ? "Sửa video" : "Không tìm thấy video"}</DialogTitle>
          <DialogDescription className="break-all">
            {video ? (
              <a href={video.video_url} target="_blank" rel="noopener noreferrer">
                {video.video_url}
              </a>
            ) : (
              "Link không đúng hoặc video đã bị xóa."
            )}
          </DialogDescription>
        </DialogHeader>
        {video ? (
          <EditForm video={video} onClose={close} />
        ) : (
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              Về danh sách video
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function DeleteVideoButton({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="icon-sm" aria-label={`Xóa ${name}`} title="Xóa" onClick={() => setOpen(true)}>
        <Trash2Icon />
      </Button>
      <DeleteDialog
        noun="video"
        name={name}
        loses="ảnh, ghi chú, số liệu và phân tích"
        action={() => deleteVideo(id)}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
