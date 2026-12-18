"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

function Label({ className, hint, ...props }: React.ComponentProps<"label"> & { hint?: React.ReactNode }) {
  const label = (
    <label
      data-slot="label"
      className={cn(
        "flex items-center gap-2 [font:var(--type-12)] text-muted-foreground select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        hint && "min-h-(--size-16)",
        className
      )}
      {...props}
    />
  )
  return hint ? <div data-slot="label-with-hint" className="field-hint-label">{label}{hint}</div> : label
}

export { Label }
