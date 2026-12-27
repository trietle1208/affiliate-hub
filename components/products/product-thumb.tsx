import { PackageIcon } from "lucide-react";

export function ProductThumb({ path }: { path: string | null }) {
  if (!path) {
    return (
      <span className="grid size-7 shrink-0 place-items-center rounded-sm border bg-muted text-muted-foreground">
        <PackageIcon className="size-3.5" aria-hidden />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- ảnh local qua /api/files, không cần tối ưu
    <img src={`/api/files/${encodeURIComponent(path)}`} alt="" className="size-7 shrink-0 rounded-sm object-cover" />
  );
}
