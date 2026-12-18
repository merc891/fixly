import { useState, type ReactNode } from 'react'

import { FixlyIcon } from '@/components/fixly-icon'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export function DashboardMetricDetails({ details, moderation = false }: {
  details: readonly (readonly [string, ReactNode])[]
  moderation?: boolean
}) {
  const [conversionHelpOpen, setConversionHelpOpen] = useState(false)

  return (
    <dl className="dashboard-metric-details">
      {details.map(([title, value]) => (
        <div key={title} data-placeholder={moderation || undefined}>
          <dt className={title === 'Конверсия' ? 'field-hint-label' : undefined}>
            {title}
            {title === 'Конверсия' && !moderation && (
              <Tooltip open={conversionHelpOpen} onOpenChange={setConversionHelpOpen}>
                <TooltipTrigger delay={0} className="dashboard-conversion-help" aria-label="Как рассчитывается конверсия" closeOnClick={false} onClick={() => setConversionHelpOpen(true)}>
                  <FixlyIcon name="help" />
                </TooltipTrigger>
                <TooltipContent>Доля подтверждённых лидов от всех пришедших за выбранный период</TooltipContent>
              </Tooltip>
            )}
          </dt>
          <dd>{moderation ? <><Skeleton className="dashboard-analytics-placeholder" aria-hidden="true" /><span className="sr-only">Пока нет данных</span></> : value}</dd>
        </div>
      ))}
    </dl>
  )
}
