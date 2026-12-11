import type { ReactElement } from 'react'

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export function IconBadge({ icon, label, tone }: {
  icon: ReactElement
  label: string
  tone: 'accent' | 'positive' | 'attention'
}) {
  return (
    <Tooltip>
      <TooltipTrigger type="button" data-slot="icon-badge" data-tone={tone} aria-label={label}>{icon}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
