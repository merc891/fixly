import type { ReactNode } from 'react'
import { FixlyIcon } from '@/components/fixly-icon'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export function FieldHint({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger delay={0} type="button" className="relative inline-grid size-(--size-16) before:absolute before:-inset-1 place-items-center rounded-full text-muted-foreground focus-visible:outline-ring"
        aria-label={label}>
        <FixlyIcon name="help" size="inline" />
      </TooltipTrigger>
      <TooltipContent className="max-w-64">{children}</TooltipContent>
    </Tooltip>
  )
}
