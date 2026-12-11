import { useId, useRef, useState, type ReactNode } from 'react'

import { Card } from '@/components/ui/card'
import { CarouselPagination } from '@/components/ui/carousel-pagination'
import { Progress } from '@/components/ui/progress'
import { formatNumber, percent } from '@/features/dashboard/dashboard-data'
import { cn } from '@/lib/utils'

export function OfferTableMetric({ label, className, startsMobileGroup, children }: {
  label: string
  className?: string
  startsMobileGroup?: boolean
  children: ReactNode
}) {
  return (
    <span className={cn('offer-metric', className)} data-mobile-group-start={startsMobileGroup || undefined}>
      <span className="offer-metric-label">{label}</span>
      {children}
    </span>
  )
}

export function OfferApproval({ confirmed, total, showMobileCount = false }: {
  confirmed: number
  total: number
  showMobileCount?: boolean
}) {
  return (
    <span className="offer-approval" data-mobile-count={showMobileCount || undefined}>
      <span>{percent(confirmed, total)}%</span>
      <Progress value={total ? confirmed / total * 100 : 0} aria-hidden="true" />
      <span className="offer-approval-count">{formatNumber(confirmed)} из {formatNumber(total)}</span>
    </span>
  )
}

export function OfferTable<Row extends { id: string; title: string }>({
  label, paginationLabel, columns, rows, renderRow,
}: {
  label: string
  paginationLabel: string
  columns: ReactNode
  rows: readonly Row[]
  renderRow: (row: Row) => ReactNode
}) {
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)
  const id = useId()

  return (
    <>
      <ul className="offer-list" id={id} ref={listRef} role="list" aria-label={label} onScroll={(event) => {
        const list = event.currentTarget
        const items = Array.from(list.querySelectorAll<HTMLElement>(':scope > [data-offer]'))
        const index = items.findIndex(item => Math.abs(item.offsetLeft - list.scrollLeft) < list.clientWidth / 2)
        if (index >= 0) setActive(index)
      }}>
        <li className="offer-column-headings" aria-hidden="true">{columns}</li>
        {rows.map(row => (
          <li data-offer={row.id} key={row.id}>
            <Card className="offer-card" size="sm">{renderRow(row)}</Card>
          </li>
        ))}
      </ul>
      <CarouselPagination
        className="offer-pagination"
        label={paginationLabel}
        labels={rows.map(({ title }) => `Показать: ${title}`)}
        active={Math.min(active, rows.length - 1)}
        controls={id}
        onSelect={(index) => {
          const list = listRef.current
          const item = list?.children[index + 1] as HTMLElement | undefined
          if (item) list?.scrollTo({ left: item.offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
        }}
      />
    </>
  )
}
