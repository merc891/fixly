import { useState, type MouseEventHandler, type ReactNode } from 'react'

import { Chevron } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader } from '@/components/ui/empty'
import { PercentBadge } from '@/components/ui/percent-badge'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatNumber, percent, rubles, type Preset } from '@/features/dashboard/dashboard-data'
import { DashboardMetricDetails } from '@/features/dashboard/dashboard-metric-details'

import { getOfferStatistics, type StatisticsOffer } from './offer-statistics-data'
import { OfferApproval, OfferTable, OfferTableMetric } from './offer-table'

const periods = { today: 'День', week: 'Неделя', month: 'Месяц' } as const
const periodKeys = Object.keys(periods) as Preset[]
const flowColumns = ['Поток', 'Лиды', 'Конверсии', 'Подтверждено', 'Начислено', 'В холде']

type ActivityParams = { offer: string; period: Preset; status?: 'confirmed' | 'converted'; flow?: string }
export type OfferActivityHref = (section: 'leads' | 'flows', params: ActivityParams) => string
type Navigate = MouseEventHandler<HTMLAnchorElement>
type StatisticsRow = {
  id: string
  title: string
  subtitle?: string
  values: readonly ReactNode[]
  href?: string
}

function StatisticsTable({ title, columns, rows, className, onNavigate }: {
  title: string
  columns: readonly string[]
  rows: readonly StatisticsRow[]
  className: string
  onNavigate?: Navigate
}) {
  return (
    <section className={`offer-summary offer-detail-stat-table ${className}`} aria-label={title}>
      <h2>{title}</h2>
      {rows.length ? (
        <OfferTable
          label={title}
          paginationLabel={`Переключение строк: ${title}`}
          columns={columns.map(column => <span key={column}>{column}</span>)}
          rows={rows}
          renderRow={({ title: rowTitle, subtitle, values, href }) => {
            const cells = (
              <>
                <span className="offer-name">
                  <span>{rowTitle}</span>
                  {subtitle && <small className="[font:var(--type-12)] text-muted-foreground">{subtitle}</small>}
                </span>
                {values.map((value, index) => (
                  <OfferTableMetric key={columns[index + 1]} label={columns[index + 1]} startsMobileGroup={index > 0 && index % 2 === 0}>
                    {typeof value === 'string' ? <span>{value}</span> : value}
                  </OfferTableMetric>
                ))}
              </>
            )

            return href
              ? <a className="offer-row" href={href} onClick={onNavigate} aria-label={`Открыть поток: ${rowTitle}`}>{cells}<Chevron className="offer-chevron" /></a>
              : <div className="offer-row">{cells}</div>
          }}
        />
      ) : <p className="supporting-text">Лидов за период нет</p>}
    </section>
  )
}

function flowValues({ leads, conversions, confirmed, earned, hold }: {
  leads: number
  conversions: number
  confirmed: number
  earned: number
  hold: number
}) {
  return [
    formatNumber(leads), formatNumber(conversions),
    <OfferApproval key="approval" confirmed={confirmed} total={conversions} showMobileCount />,
    rubles(earned), rubles(hold),
  ]
}

export function FlowStatisticsTableExample() {
  return (
    <div className="offer-detail-tables">
      <StatisticsTable className="offer-detail-flow-table" title="Сводка по потокам" columns={flowColumns}
        rows={[{ id: 'example-flow', title: 'Поток 1', values: flowValues({ leads: 18, conversions: 12, confirmed: 8, earned: 14400, hold: 7200 }) }]} />
    </div>
  )
}

const emptyMetrics = [
  { label: 'Лиды', value: '0', details: [['Формы', ''], ['Звонки', '']] },
  { label: 'Конверсии', value: '0', details: [['Подтверждено', '']] },
  { label: 'Начислено', value: rubles(0), details: [['В холде', '']] },
  { label: 'Охват гео', value: '0', details: [['Городов с лидами', '']] },
] as const

export function OfferStatisticsEmpty({ onCreateFlow }: { onCreateFlow: (trigger: HTMLElement) => void }) {
  return (
    <div className="offer-statistics-empty">
      <div className="dashboard-stat-filters flex-wrap items-center justify-between gap-(--space-8)">
        <ToggleGroup aria-label="Период статистики" className="segmented-control" size="sm" value={['week']} disabled>
          {periodKeys.map(value => <ToggleGroupItem key={value} value={value}>{periods[value]}</ToggleGroupItem>)}
        </ToggleGroup>
        <p className="supporting-text">Текущие 7 дней</p>
      </div>
      <div className="grid gap-(--space-32)">
        <div className="offer-detail-metric-grid">
          {emptyMetrics.map(({ label, value, details }) => (
            <div className="dashboard-metric" key={label}>
              <div className="dashboard-metric-value"><strong>{value}</strong></div>
              <p className="supporting-text">{label}</p>
              <DashboardMetricDetails details={details} moderation />
            </div>
          ))}
        </div>
        <Empty className="dashboard-chart-empty">
          <EmptyHeader>
            <EmptyDescription className="empty-state-message">
              Создайте поток —<br className="dashboard-chart-message-break" />{' '}здесь появится статистика по вашим заявкам
            </EmptyDescription>
          </EmptyHeader>
          <Button onClick={(event) => onCreateFlow(event.currentTarget)}>Создать поток</Button>
        </Empty>
      </div>
    </div>
  )
}

export function OfferStatistics({ entry, activityHref, onNavigate }: {
  entry: StatisticsOffer
  activityHref: OfferActivityHref
  onNavigate: Navigate
}) {
  const [period, setPeriod] = useState<Preset>('week')
  const statistics = getOfferStatistics(entry, period)
  if (!statistics) return null

  const { activeCities, totals, flows, cityStats, periodLabel } = statistics
  const params = { offer: entry.offer.id, period }
  const allLeadsHref = activityHref('leads', params)
  const convertedLeadsHref = activityHref('leads', { ...params, status: 'converted' })
  const confirmedLeadsHref = activityHref('leads', { ...params, status: 'confirmed' })
  const metrics = [
    { label: 'Лиды', value: formatNumber(totals.leads), href: allLeadsHref,
      details: [['Формы', formatNumber(totals.forms)], ['Звонки', formatNumber(totals.calls)]] },
    { label: 'Конверсии', value: formatNumber(totals.conversions), href: convertedLeadsHref,
      details: [['Подтверждено', (
        <span className="dashboard-refusal-values">
          <b>{formatNumber(totals.confirmed)}</b>
          <PercentBadge>{percent(totals.confirmed, totals.conversions)}%</PercentBadge>
        </span>
      )]] },
    { label: 'Начислено', value: rubles(totals.earned), href: confirmedLeadsHref,
      details: [['В холде', rubles(totals.hold)]] },
    { label: 'Охват гео', value: `${activeCities} из ${entry.cities.length}`, href: allLeadsHref,
      details: [['Городов с лидами', formatNumber(activeCities)]] },
  ] as const

  return (
    <div>
      <div className="dashboard-stat-filters flex-wrap items-center justify-between gap-(--space-8)">
        <ToggleGroup aria-label="Период статистики" className="segmented-control" size="sm" value={[period]}
          onValueChange={([next]) => { if (next && Object.hasOwn(periods, next)) setPeriod(next as Preset) }}>
          {periodKeys.map(value => <ToggleGroupItem key={value} value={value}>{periods[value]}</ToggleGroupItem>)}
        </ToggleGroup>
        <p className="text-muted-foreground">{periodLabel}</p>
      </div>
      <div className="grid gap-(--space-32)">
        <div className="offer-detail-metric-grid">
          {metrics.map(({ label, value, href, details }) => (
            <div className="dashboard-metric" key={label}>
              <a className="dashboard-metric-select" href={href} onClick={onNavigate} aria-label={`${label}: открыть лиды по офферу`} />
              <div className="dashboard-metric-value"><strong>{value}</strong></div>
              <p className="supporting-text">{label}</p>
              <DashboardMetricDetails details={details} />
            </div>
          ))}
        </div>
        <div className="offer-detail-tables">
          <div className="offer-detail-table-grid">
            <StatisticsTable className="offer-detail-flow-table" title="Сводка по потокам" onNavigate={onNavigate}
              columns={flowColumns}
              rows={flows.map(flow => ({
                id: flow.id,
                title: flow.title,
                subtitle: `#${flow.id} · ${flow.source}`,
                values: flowValues(flow),
                href: activityHref('flows', { ...params, flow: flow.id }),
              }))} />
            <StatisticsTable className="offer-detail-city-table" title="Топ городов по конверсиям" onNavigate={onNavigate}
              columns={['Город', 'Конверсии', 'К неделе', 'К месяцу']}
              rows={cityStats.map(({ city, conversions, week, month }) => ({
                id: city, title: city, values: [conversions, week, month].map(formatNumber),
              }))} />
          </div>
        </div>
      </div>
    </div>
  )
}
