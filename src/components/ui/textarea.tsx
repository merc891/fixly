import * as React from "react"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "block min-h-(--size-96) w-full resize-y rounded-lg border border-input bg-transparent px-3 py-3 [font:var(--type-14)] transition-colors outline-none placeholder:text-(--text-caption) [@media(hover:hover)]:[&:hover:not(:disabled,:focus,[aria-invalid=true])]:border-(--icon-subtle) focus:border-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
