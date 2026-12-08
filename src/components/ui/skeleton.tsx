import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("rounded-(--space-4) bg-(image:--placeholder-gradient)", className)}
      {...props}
    />
  )
}

export { Skeleton }
