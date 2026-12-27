import { Skeleton } from "@/components/ui/skeleton";

const WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-3/5"];

/** Khung chờ cùng hình dạng với thanh lọc và bảng sản phẩm. */
export function ProductsSkeleton() {
  return (
    <div role="status" aria-label="Đang tải sản phẩm">
      <div className="flex h-12 items-center gap-2 border-b bg-card px-6">
        <Skeleton className="h-8 w-[220px]" />
        <Skeleton className="h-8 w-[140px]" />
        <Skeleton className="h-8 w-[140px]" />
      </div>
      <div className="h-8 border-b" />
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="grid h-[38px] grid-cols-[3fr_1fr_1fr_1fr_1fr_1fr] items-center gap-5 border-b bg-card px-6">
          {Array.from({ length: 6 }, (_, j) => (
            <Skeleton key={j} className={WIDTHS[(i + j * 3) % WIDTHS.length]} />
          ))}
        </div>
      ))}
    </div>
  );
}
