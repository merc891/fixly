import { useContentTransition } from '@/lib/use-content-transition'
import type { ReactNode } from 'react'

import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination'
import { PercentBadge } from '@/components/ui/percent-badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow, TableRowHeader } from '@/components/ui/table'
import { formatNumber, percent } from '@/features/dashboard/dashboard-data'

import {
  details, groups, mainMetrics, metricDescription, metricLabel, metricValue,
  type Metric, type ReportGroup, type ReportRow, type ReportSort,
} from './statistics-data'

export const pageSize = 20

function pageNumbers(page: number, count: number) {
  if (count < 6) return Array.from({ length: count }, (_, index) => index + 1)
  if (page <= 3) return [1, 2, 3, 4, 'end', count]
  if (page >= count - 2) return [1, 'start', count - 3, count - 2, count - 1, count]
  return [1, 'start', page - 1, page, page + 1, 'end', count]
}

export function ReportPagination({ page, count, onChange }: { page: number; count: number; onChange: (page: number) => void }) {
  if (count <= 1) return null
  return (
    <Pagination>
      <PaginationContent className="min-w-0 flex-wrap justify-center">
        <PaginationItem><PaginationPrevious disabled={page === 1} onClick={() => onChange(page - 1)} /></PaginationItem>
        {pageNumbers(page, count).map((number) => (
          <PaginationItem key={number}>
            {typeof number === 'string' ? <PaginationEllipsis /> : (
              <PaginationLink isActive={page === number} aria-label={`Страница ${number}`} onClick={() => onChange(number)}>{number}</PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem><PaginationNext disabled={page === count} onClick={() => onChange(page + 1)} /></PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}

export function ReportTrend({ metric, row, neutral = false }: {
  metric: Metric; row: ReportRow; neutral?: boolean
}) {
  if (!row.previous) return null
  const value = row.totals[metric]
  const previous = row.previous[metric]
  const delta = value - previous
  const sign = delta < 0 ? '−' : delta > 0 ? '+' : ''
  const text = metric === 'approval' ? `${formatNumber(Math.abs(delta))} п. п.`
    : !previous && delta ? metricValue(metric, Math.abs(delta))
    : `${formatNumber(Math.abs(percent(delta, previous)))}%`
  const title = `Предыдущий период: ${metricValue(metric, previous)}`
  const unfavorable = metric === 'rejected' || details.rejected.some((key) => key === metric)
  const tone = neutral || delta === 0 ? 'neutral' : (delta < 0) === unfavorable ? 'positive' : 'negative'
  return <PercentBadge tone={tone} title={title}>{sign}{text}</PercentBadge>
}

export function ReportTable({ rows, group, sort, search, controls }: {
  rows: ReportRow[]; group: ReportGroup; sort: ReportSort
  search: ReactNode; controls: ReactNode
}) {
  const body = useContentTransition<HTMLTableSectionElement>(JSON.stringify([group, sort, rows.map(row => row.key)]))
  const columns = [{ key: 'key', label: groups[group][1] } as const, ...mainMetrics.map((key) => ({ key, label: metricLabel(key) }))]

  return (
    <div className="statistics-table-frame">
      <Table rowStyle="cards" mobileLayout="cards" className="statistics-table" aria-labelledby="statistics-table-title">
        <TableCaption className="statistics-table-caption">
          <h2 id="statistics-table-title" className="statistics-table-title">Статистика</h2>
          <div className="statistics-table-tools">
            <div className="statistics-table-search">{search}</div>
            <div className="statistics-table-filters">{controls}</div>
          </div>
        </TableCaption>
        <TableHeader>
          <TableRow>
            {columns.map(({ key, label }) => {
              const sorted = sort.key === key
              return (
                <TableHead scope="col" key={key}
                  title={key === 'key' ? undefined : metricDescription(key)}
                  aria-sort={sorted ? (sort.direction === 1 ? 'ascending' : 'descending') : undefined}>
                  {label}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody ref={body} role="rowgroup" aria-hidden={rows.length === 0 || undefined}>
          {rows.length ? rows.map((row) => (
            <TableRow key={row.key} role="row">
              <TableRowHeader role="rowheader">{row.label}</TableRowHeader>
              {mainMetrics.map((key) => (
                <TableCell key={key} role="cell" mobileLabel={metricLabel(key)}>
                  <span className="statistics-table-value">
                    <span>{metricValue(key, row.totals[key])}</span>
                    <ReportTrend metric={key} row={row} neutral />
                  </span>
                </TableCell>
              ))}
            </TableRow>
          )) : [0, 1].map((row) => (
            <TableRow key={row} role="row" className="statistics-placeholder-row">
              <TableRowHeader role="rowheader"><Skeleton className="h-(--placeholder-line-compact) w-4/5" /></TableRowHeader>
              {mainMetrics.map((key) => (
                <TableCell key={key} role="cell" mobileLabel={metricLabel(key)}>
                  <Skeleton className="statistics-placeholder-value h-(--placeholder-line-compact) w-1/2" />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {rows.length === 0 && <p role="status" className="empty-state-message statistics-empty-message">По вашему запросу ничего не найдено</p>}
    </div>
  )
}
