import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// Màu trạng thái luôn đi kèm chữ (docs/DESIGN_SYSTEM.md mục 1).
const badgeVariants = cva(
  "inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 rounded-md px-[7px] text-xs font-medium whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        neutral: "bg-tone-neutral-bg text-tone-neutral-fg",
        info: "bg-tone-info-bg text-tone-info-fg",
        progress: "bg-tone-progress-bg text-tone-progress-fg",
        warning: "bg-tone-warning-bg text-tone-warning-fg",
        success: "bg-tone-success-bg text-tone-success-fg",
        danger: "bg-tone-danger-bg text-tone-danger-fg",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

type Tone = NonNullable<VariantProps<typeof badgeVariants>["variant"]>

function Badge({
  className,
  variant = "neutral",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants, type Tone }
