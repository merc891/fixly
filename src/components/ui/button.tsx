import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding [font:var(--button-font,var(--type-14-semibold))] whitespace-nowrap transition-colors select-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground button-hover:bg-[color-mix(in_srgb,var(--primary),var(--heading)_10%)]",
        secondary:
          "bg-secondary text-secondary-foreground aria-expanded:bg-accent button-hover:bg-accent",
        white:
          "border-0 bg-card text-(--balance-surface) button-hover:bg-accent",
        dark:
          "border-0 bg-foreground text-primary-foreground button-hover:bg-heading",
        ghost:
          "text-foreground aria-expanded:bg-muted button-hover:bg-muted",
        link: "text-primary button-hover:text-(--link-hover)",
      },
      size: {
        default:
          "h-(--control-default) gap-(--space-8) px-(--space-16)",
        xs: "h-(--size-24) gap-(--space-4) px-(--space-8) [--button-font:var(--type-12)]",
        sm: "h-(--control-small) gap-(--space-8) px-(--space-12) [--button-font:var(--type-12)]",
        lg: "h-(--size-48) gap-(--space-8) px-(--space-24)",
        icon: "size-(--control-default)",
        "icon-xs": "size-(--size-24)",
        "icon-sm": "size-(--control-small)",
        "icon-lg": "size-(--size-48)",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-button-size={size}
      data-button-variant={variant}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
