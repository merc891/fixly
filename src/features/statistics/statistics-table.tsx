import { useContentTransition } from '@/lib/use-content-transition'
import type { ReactNode } from 'react'

import { PercentBadge } from '@/components/ui/percent-badge'
import { SearchSpinner } from '@/components/ui/spinner'
import { Skeleton } from '@/components/ui/skeleton'
import { SortableTableHead, Table, TableBody, TableCaption, TableCell, TableHeader, TableRow, TableRowHeader } from '@/components/ui/table'
import { formatNumber, percent } from '@/features/dashboard/dashboard-data'

import {
  details, groups, mainMetrics, metricDescription, metricLabel, metricValue,
  type Metric, type ReportGroup, type ReportRow, type ReportSort,
} from './statistics-data'

export const pageSize = 20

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

export function ReportTable({ rows, group, sort, isSearching, onSort, search, controls }: {
  rows: ReportRow[]; group: ReportGroup; sort: ReportSort
  isSearching: boolean
  onSort: (sort: ReportSort) => void
  search: ReactNode; controls: ReactNode
}) {
  const hasResults = !isSearching && rows.length > 0
  const body = useContentTransition<HTMLTableSectionElement>(isSearching ? null : JSON.stringify([group, sort, rows.map(row => row.key)]))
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
            {columns.map(({ key, label }) => (
              <SortableTableHead key={key} title={key === 'key' ? undefined : metricDescription(key)}
                direction={sort.key === key ? sort.direction : undefined}
                onSort={(direction) => onSort({ key, direction })}>{label}</SortableTableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody className="relative" ref={body} role="rowgroup" aria-busy={isSearching || undefined}>
          {hasResults ? rows.map((row) => (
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
            <TableRow key={row} role="row" aria-hidden="true" className="statistics-placeholder-row">
              <TableRowHeader role="rowheader"><Skeleton className="h-(--placeholder-line-compact) w-4/5" /></TableRowHeader>
              {mainMetrics.map((key) => (
                <TableCell key={key} role="cell" mobileLabel={metricLabel(key)}>
                  <Skeleton className="statistics-placeholder-value h-(--placeholder-line-compact) w-1/2" />
                </TableCell>
              ))}
            </TableRow>
          ))}
          {isSearching && (
            <tr role="presentation" className="statistics-spinner-row">
              <td role="presentation" colSpan={columns.length}><SearchSpinner /></td>
            </tr>
          )}
        </TableBody>
      </Table>
      {!isSearching && !hasResults && <p role="status" className="empty-state-message statistics-empty-message">По вашему запросу ничего не найдено</p>}
    </div>
  )
}
