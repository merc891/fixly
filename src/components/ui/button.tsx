import type { ReactNode } from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { linkColorClasses } from "@/components/ui/link"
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
          "border-0 bg-card text-(--balance-surface) button-highlight:bg-card/70 button-highlight:text-(--fixly-blue) disabled:opacity-100 disabled:text-foreground/50",
        dark:
          "border-0 bg-foreground text-primary-foreground button-hover:bg-heading",
        ghost:
          "text-foreground aria-expanded:bg-muted button-hover:bg-muted",
        link: linkColorClasses,
      },
      size: {
        default:
          "h-(--control-default) gap-(--space-8) px-(--space-16)",
        xs: "h-(--size-24) gap-(--space-4) px-(--space-8) [--button-font:var(--type-12)]",
        sm: "h-(--control-small) gap-(--space-8) px-(--space-12) [--button-font:var(--type-12-semibold)]",
        "sm-regular": "h-(--control-small) gap-(--space-8) px-(--space-12) [--button-font:var(--type-12)]",
        lg: "h-(--size-48) gap-(--space-8) px-(--space-24)",
        icon: "size-(--control-default)",
        "icon-xs": "size-(--size-24)",
        "icon-sm": "size-(--control-small)",
        "icon-lg": "size-(--size-48)",
      },
      outlined: { true: "" },
    },
    compoundVariants: [
      {
        variant: "ghost",
        outlined: true,
        className: "border-input button-hover:border-(--fixly-blue) button-hover:bg-transparent",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type ButtonProps = ButtonPrimitive.Props & VariantProps<typeof buttonVariants> & {
  startIcon?: ReactNode
  endIcon?: ReactNode
}

function Button({
  children,
  className,
  variant = "default",
  size = "default",
  outlined,
  startIcon,
  endIcon,
  ...props
}: ButtonProps) {
  const content = startIcon || endIcon ? (
    <>
      {startIcon && <span data-slot="button-start-icon" aria-hidden="true">{startIcon}</span>}
      {children}
      {endIcon && <span className="inline-flex" data-slot="button-end-icon" aria-hidden="true">{endIcon}</span>}
    </>
  ) : children

  return (
    <ButtonPrimitive
      data-slot="button"
      data-button-size={size}
      data-button-variant={variant}
      className={cn(buttonVariants({ variant, size, outlined, className }))}
      {...props}
      {...(content === undefined ? {} : { children: content })}
    />
  )
}

export { Button, buttonVariants }
