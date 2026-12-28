import { Skeleton } from "@/components/ui/skeleton";

const WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-3/5"];

/** Khung chờ của bảng bên phải: đầu bảng, rồi bốn phần thu gọn được. Dùng cho Sản phẩm và Video. */
export function ProductPanelSkeleton({ label = "Đang tải sản phẩm" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="w-[500px] shrink-0 border-l bg-card">
      <div className="grid gap-6 border-b px-6 py-6">
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-5 w-20" />
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-8" />
          ))}
        </div>
      </div>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex h-10 items-center border-b px-6">
          <Skeleton className="w-24" />
        </div>
      ))}
    </div>
  );
}

/** Khung chờ cùng hình dạng với thanh lọc và bảng, dùng cho Sản phẩm và Video. */
export function ProductsSkeleton({ label = "Đang tải sản phẩm" }: { label?: string }) {
  return (
    <div role="status" aria-label={label}>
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
