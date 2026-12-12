import type { ReactNode } from 'react'

import { Badge } from '@/components/ui/badge'

export function PercentBadge({ children, tone = 'neutral', title }: {
  children: ReactNode
  tone?: 'positive' | 'negative' | 'neutral'
  title?: string
}) {
  return (
    <Badge variant={tone === 'negative' ? 'destructive' : 'secondary'} className="percent-badge" data-tone={tone} data-typography="percent" title={title}>
      {children}
    </Badge>
  )
}
