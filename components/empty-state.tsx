import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** Khối trống, căn trái: một câu giải thích và một nút làm được ngay. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex max-w-[440px] flex-col items-start gap-2 px-6 py-8">
      <Icon className="size-6 text-muted-foreground" aria-hidden />
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-muted-foreground">{description}</p>
      {children && <div className="flex gap-2 pt-2">{children}</div>}
    </div>
  );
}
