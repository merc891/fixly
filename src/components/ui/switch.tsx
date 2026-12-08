import { Switch as SwitchPrimitive } from '@base-ui/react/switch'

import { cn } from '@/lib/utils'

export function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      nativeButton
      render={<button type="button" />}
      className={cn(
        "group/switch inline-flex h-(--size-24) w-(--size-40) shrink-0 items-center rounded-full bg-input p-(--space-4) transition-colors data-checked:bg-primary disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-(--size-16) rounded-full bg-card transition-transform group-data-checked/switch:translate-x-(--space-16) rtl:group-data-checked/switch:-translate-x-(--space-16) motion-reduce:transition-none" />
    </SwitchPrimitive.Root>
  )
}
