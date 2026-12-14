import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react'

import { CarouselPagination } from '@/components/ui/carousel-pagination'
import { cn } from '@/lib/utils'

import { DashboardMetricDetails } from './dashboard-metric-details'

export function DashboardMetricCard({ label, value, details, trend, action, moderation, ...props }: Omit<ComponentProps<'div'>, 'children' | 'className'> & {
  label: string
  value: ReactNode
  details: readonly (readonly [string, ReactNode])[]
  trend?: ReactNode
  action?: ReactNode
  moderation?: boolean
}) {
  return (
    <div {...props} className="dashboard-metric">
      {action}
      <div className="dashboard-metric-value"><strong>{value}</strong>{trend}</div>
      <p className="supporting-text">{label}</p>
      <DashboardMetricDetails details={details} moderation={moderation} />
    </div>
  )
}

export function DashboardMetricCards({ labels, label, className, children, empty }: {
  labels: readonly string[]
  label: string
  className?: string
  children: ReactNode
  empty?: boolean
}) {
  const id = useId()
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  return (
    <div className="min-w-0">
      <div id={id} ref={track} className={cn('dashboard-metric-cards', className)} data-empty={empty || undefined}
        onScroll={(event) => {
          const list = event.currentTarget
          const next = list.children[1] as HTMLElement | undefined
          const step = next?.offsetLeft ?? 0
          if (step > 0) setActive(Math.min(labels.length - 1, Math.max(0, Math.round(list.scrollLeft / step))))
        }}>
        {children}
      </div>
      <CarouselPagination className="dashboard-metric-cards-pagination" label={label}
        labels={labels} active={active} controls={id} onSelect={(index) => {
          const list = track.current
          const card = list?.children[index] as HTMLElement | undefined
          if (list && card) list.scrollTo({ left: card.offsetLeft })
        }} />
    </div>
  )
}
