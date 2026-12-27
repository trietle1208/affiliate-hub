import { cn } from "cn"

function Skeleton({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="skeleton"
      aria-hidden
      className={cn(
        "block h-3 rounded-md bg-[color-mix(in_oklch,var(--muted)_80%,var(--muted-foreground))]",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
