import { VideoIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** 24×36 trong bảng dữ liệu; `large` cho đầu bảng bên phải. */
export function VideoThumb({ path, large = false }: { path: string | null; large?: boolean }) {
  const size = large ? "h-24 w-16" : "h-9 w-6";
  if (!path) {
    return (
      <span className={cn("grid shrink-0 place-items-center rounded-sm border bg-muted text-muted-foreground", size)}>
        <VideoIcon className={large ? "size-4" : "size-3.5"} aria-hidden />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- ảnh local qua /api/files, không cần tối ưu
    <img src={`/api/files/${encodeURIComponent(path)}`} alt="" className={cn("shrink-0 rounded-sm object-cover", size)} />
  );
}
