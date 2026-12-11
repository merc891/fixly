import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const alertVariants = cva(
  "group/alert relative grid w-full gap-1 rounded-lg border px-4 py-3 text-left [font:var(--type-14)] has-[>:is(svg,[data-fixly-icon])]:grid-cols-[auto_1fr] has-[>:is(svg,[data-fixly-icon])]:gap-x-2 *:data-fixly-icon:row-span-2 *:[svg]:row-span-2 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "border-transparent bg-muted text-card-foreground",
        success:
          "border-0 bg-card p-(--space-16) text-heading shadow-(--shadow-popover)",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      data-variant={variant ?? "default"}
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "[font:var(--type-16)] group-data-[variant=success]/alert:[font:var(--type-14-semibold)] group-has-[>:is(svg,[data-fixly-icon])]/alert:col-start-2 [&_a]:text-primary [&_a]:hover:text-(--link-hover)",
        className
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "[font:var(--type-14)] text-muted-foreground md:text-pretty [&_a]:text-primary [&_a]:hover:text-(--link-hover) [&_p:not(:last-child)]:mb-4",
        className
      )}
      {...props}
    />
  )
}

function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-action"
      className={cn("justify-self-start", className)}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, AlertAction }
