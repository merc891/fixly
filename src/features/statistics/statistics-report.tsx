import { flowStatisticsRecords } from '@/features/flows/flow-statistics'
import type { Flow } from '@/features/flows/flows-data'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Download } from 'lucide-react'

import { CompactFilterDrawer } from '@/components/ui/compact-filter-drawer'
import { TablePagination } from '@/components/ui/pagination'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent } from '@/components/ui/tabs'
import { DashboardMetricCard, DashboardMetricCards } from '@/features/dashboard/dashboard-metric-card'
import { rangeLabel } from '@/features/dashboard/dashboard-data'
import { useDemoSearch } from '@/lib/use-demo-search'
import '@/styles/statistics.css'

import { GroupControl, ManageViews, PeriodControl, ReportFilterPanel, SaveView, SortControl, ViewControl } from './statistics-controls'
import {
  buildReport, details, exportMetrics, filterKeys, getReportRange, getReportTableGroup, groups, mainMetrics, metricLabel, metricValue, periods, quickPeriods, rangeLength, recordsForFilters, reportGroupLabel,
  type ChartMetric, type Expandable, type Metric, type ReportFilters, type ReportGroup, type ReportPeriod, type ReportRow, type ReportSort,
} from './statistics-data'
import { StatisticsDynamics } from './statistics-dynamics'
import { pageSize, ReportTable, ReportTrend } from './statistics-table'

type Configuration = {
  period: ReportPeriod; group: ReportGroup; filters: ReportFilters
  sort: ReportSort; metric: ChartMetric
}
type SavedView = { id: string; name: string; report: Configuration }
type SavedViews = { views: SavedView[]; defaultView: string }

function describeView({ period, group, filters }: Configuration) {
  const periodLabel = typeof period === 'string' ? periods[period] : rangeLabel(period)
  const filterCount = filterKeys.filter((key) => filters[key]?.length).length
  const days = rangeLength(getReportRange(period))
  const attributes = [periodLabel, reportGroupLabel(getReportTableGroup(group, days), days)]
  if (filterCount) attributes.push(`Фильтров: ${filterCount}`)
  return attributes.join(' · ')
}

const standardView: Configuration = {
  period: 'yesterday', group: 'day', filters: {},
  sort: { key: 'key', direction: -1 }, metric: 'leads',
}
const initialViews: SavedViews = { defaultView: 'standard', views: [] }
const storageKey = 'fixly-statistics-views-v1'
const summaryMetrics = ['leads', 'rejected', 'conversions', 'earned'] as const satisfies readonly Expandable[]
const summaryLabels = summaryMetrics.map((metric) => metric === 'leads' ? 'Всего лидов' : metricLabel(metric))
const searchHints = {
  day: 'Поиск по дате',
  week: 'Поиск по дате',
  month: 'Поиск по месяцу',
  offer: 'Поиск по офферу',
  flow: 'Поиск по потоку',
  tool: 'Поиск по инструменту',
  city: 'Поиск по городу',
} satisfies Record<ReportGroup, string>

function StatisticsSummary({ total, hasRecords }: { total: ReportRow; hasRecords: boolean }) {
  return (
    <DashboardMetricCards className="statistics-summary" label="Карточки воронки" labels={summaryLabels} empty={!hasRecords}>
      {summaryMetrics.map((metric, index) => {
        const breakdown: Metric[] = metric === 'conversions'
          ? [...details.conversions, 'confirmed', 'approval']
          : [...details[metric]]
        breakdown.sort((first, second) => total.totals[first] - total.totals[second])
        return (
          <DashboardMetricCard key={metric} label={summaryLabels[index]} value={metricValue(metric, total.totals[metric])}
            trend={hasRecords && <ReportTrend metric={metric} row={total} />} moderation={!hasRecords}
            details={breakdown.map((item) => [metricLabel(item), metricValue(item, total.totals[item])])} />
        )
      })}
    </DashboardMetricCards>
  )
}

function readViews(): SavedViews {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) {
      const parsed = JSON.parse(saved) as SavedViews
      if (Array.isArray(parsed.views) && typeof parsed.defaultView === 'string') {
        const views = parsed.views.filter(({ id }) => id !== 'spb-flows' && id !== 'rbt-conversions').map((view) => {
          const { group, sort } = view.report
          return {
            ...view,
            report: {
              ...view.report,
              group: Object.hasOwn(groups, group) ? group : 'day' as const,
              sort: sort?.key === 'key' || mainMetrics.some((key) => key === sort?.key) ? sort : standardView.sort,
            },
          }
        })
        return { views, defaultView: parsed.defaultView }
      }
    }
  } catch {
    // Reports still work when browser storage is unavailable.
  }
  return initialViews
}

function exportReport({ rows, total, group, fileDate }: {
  rows: ReportRow[]; total: ReportRow; group: ReportGroup; fileDate: string
}) {
  const csvCell = (value: string | number) => '"' + String(value).replaceAll('"', '""') + '"'
  const headers = [groups[group][1], ...exportMetrics.flatMap((metric) =>
    [metricLabel(metric), `${metricLabel(metric)} (предыдущий период)`])]
  const data = [headers, ...[total, ...rows].map(({ label, totals, previous }) =>
    [label, ...exportMetrics.flatMap((metric) => [totals[metric], previous?.[metric] ?? ''])])]
  const csv = '\ufeff' + data.map((row) => row.map(csvCell).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `fixly-statistika-${fileDate}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function StatisticsReport({ hasHistory = true, flowId, flowEntry }: { hasHistory?: boolean; flowId?: string; flowEntry?: Flow }) {
  const [saved, setSaved] = useState(readViews)
  const [view, setView] = useState(() => saved.views.some(({ id }) => id === saved.defaultView) ? saved.defaultView : 'standard')
  const [report, setReport] = useState<Configuration>(() => {
    if (flowId) {
      const flowRecord = (flowEntry ? flowStatisticsRecords(flowEntry) : recordsForFilters({})).find((row) => row.flow.startsWith('#' + flowId + ' '))
      return { ...standardView, period: 'week', filters: { flow: [flowRecord?.flow ?? (flowEntry ? '#' + flowEntry.id + ' ' + flowEntry.name : '#' + flowId)] } }
    }
    return saved.views.find(({ id }) => id === saved.defaultView)?.report ?? standardView
  })
  const [manage, setManage] = useState(false)
  const viewTrigger = useRef<HTMLButtonElement>(null)
  const saveTrigger = useRef<HTMLButtonElement>(null)
  const toolbar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const media = window.matchMedia('(width < 768px)')
    let frame = 0
    function updatePosition() {
      const element = toolbar.current
      if (!element) return
      const boundary = element.closest('.statistics-report')?.querySelector('.statistics-results')
      const top = parseFloat(getComputedStyle(element).top) || 0
      const offset = media.matches && boundary
        ? Math.min(0, boundary.getBoundingClientRect().top - top - element.offsetHeight)
        : 0
      element.style.setProperty('--sticky-filter-offset', offset + 'px')
    }
    function scheduleUpdate() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(updatePosition)
    }
    const observer = new ResizeObserver(scheduleUpdate)
    const report = toolbar.current?.closest('.statistics-report')
    if (report) observer.observe(report)
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate)
    scheduleUpdate()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
    }
  }, [])

  const filterTrigger = useRef<HTMLButtonElement>(null)
  const { query, setQuery, isSearching } = useDemoSearch()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')

  const range = getReportRange(report.period)
  const days = rangeLength(range)
  const tableGroup = getReportTableGroup(report.group, days)
  const searchHint = searchHints[tableGroup]
  const periodTab = quickPeriods.find((key) => key === report.period) ?? 'custom'
  const records = useMemo(() => {
    if (!hasHistory) return []
    if (flowEntry && report.filters.flow?.some((value) => value.startsWith('#' + flowEntry.id + ' '))) {
      return flowStatisticsRecords(flowEntry).filter((record) => filterKeys.every((key) =>
        !report.filters[key]?.length || report.filters[key]!.includes(record[key])))
    }
    return recordsForFilters(report.filters)
  }, [report.filters, hasHistory, flowEntry])
  const { rows, total, hasRecords } = useMemo(() => buildReport(records, range, tableGroup, query, report.sort, true),
    [records, range.from, range.to, tableGroup, query, report.sort])
  const hasFilters = filterKeys.some((key) => report.filters[key]?.length)
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const offset = (currentPage - 1) * pageSize

  const resultsSection = useRef<HTMLElement>(null)
  const previousTableHeight = useRef<number | null>(null)
  function changeTableGroup(group: ReportGroup) {
    if (group === tableGroup) return
    previousTableHeight.current = resultsSection.current?.getBoundingClientRect().height ?? null
    updateReport({ group })
  }
  useLayoutEffect(() => {
    const section = resultsSection.current
    const from = previousTableHeight.current
    previousTableHeight.current = null
    if (!section || from === null) return
    const to = section.getBoundingClientRect().height
    if (from === to) return
    const styles = getComputedStyle(section)
    const duration = styles.getPropertyValue('--collapse-duration').trim()
    const transition = section.animate(
      [{ height: from + 'px', overflow: 'clip' }, { height: to + 'px', overflow: 'clip' }],
      { duration: parseFloat(duration), easing: styles.getPropertyValue('--overlay-ease').trim() }
    )
    return () => transition.cancel()
  }, [tableGroup])

  function updateReport(patch: Partial<Configuration>) {
    setReport((current) => ({ ...current, ...patch }))
    setPage(1)
  }

  function storeViews(next: SavedViews) {
    setSaved(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      return true
    } catch {
      return false
    }
  }

  function selectView(id: string, filters?: ReportFilters) {
    const configuration = saved.views.find((item) => item.id === id)?.report ?? standardView
    setView(id)
    setReport(filters ? { ...configuration, filters } : configuration)
    setPage(1)
    setQuery('')
  }

  const describedViews = saved.views.map(({ id, name, report }) => ({
    id, name, description: describeView(report), filters: report.filters,
  }))
  const standardDescription = describeView(standardView)

  function setDefaultView(defaultView: string) {
    storeViews({ ...saved, defaultView })
  }

  function deleteView(id: string) {
    storeViews({
      views: saved.views.filter((item) => item.id !== id),
      defaultView: saved.defaultView === id ? 'standard' : saved.defaultView,
    })
    if (view === id) selectView('standard')
  }

  const groupControl = <GroupControl value={tableGroup} days={days} onChange={changeTableGroup} />
  const tableFiltersActive = tableGroup !== standardView.group
    || report.sort.key !== standardView.sort.key || report.sort.direction !== standardView.sort.direction

  return (
    <Tabs className="statistics-report" value={periodTab} onValueChange={(next) => {
      const preset = quickPeriods.find((key) => key === next)
      if (preset) updateReport({ period: preset })
    }}>
      <div ref={toolbar} className="statistics-toolbar mobile-sticky-filters" role="group" aria-label="Настройки отчёта">
        <div className="statistics-toolbar-fields">
          <ReportFilterPanel triggerRef={filterTrigger} value={report.filters} onApply={(filters, assembly) => {
            if (assembly) selectView(assembly, filters)
            else updateReport({ filters })
          }} assemblies={{
            value: view, views: describedViews, standardDescription, defaultView: saved.defaultView,
            onDefaultChange: setDefaultView, onDelete: deleteView,
          }} />
          <IconButton type="button" aria-label="Экспорт отчёта" title="Экспорт отчёта в CSV" disabled={rows.length === 0}
            onClick={() => exportReport({ group: tableGroup, rows, total, fileDate: range.to })}><Download /></IconButton>
          <SaveView atLimit={saved.views.length >= 30} triggerRef={saveTrigger} onSave={(name, isDefault) => {
            const id = crypto.randomUUID()
            const persisted = storeViews({
              views: [...saved.views, { id, name, report: { ...report, group: tableGroup } }],
              defaultView: isDefault ? id : saved.defaultView,
            })
            setView(id)
            setStatus(persisted ? `Сборка «${name}» сохранена` : `Сборка «${name}» сохранена до закрытия страницы`)
          }} />
        </div>
        <div className="statistics-period-track">
          <PeriodControl value={report.period} isCustom={periodTab === 'custom'} onChange={(period) => updateReport({ period })} />
          {saved.views.length > 0 && (
            <div className="hidden md:contents">
              <ViewControl value={view} views={saved.views} defaultView={saved.defaultView}
                onChange={selectView} onManage={() => setManage(true)} triggerRef={viewTrigger} />
            </div>
          )}
        </div>
      </div>

      <TabsContent className="statistics-period-content" value={periodTab}
        transitionKey={JSON.stringify([range.from, range.to, report.filters, view])}>
        <section className="preview-analytics statistics-panel fields-on-muted" aria-label="Отчёт по статистике">
          <section aria-labelledby="statistics-funnel-title">
            <header className="dashboard-stat-heading statistics-funnel-heading"><h2 id="statistics-funnel-title">Воронка</h2><span className="supporting-text">{rangeLabel(range, 'date')}</span></header>
            <StatisticsSummary total={total} hasRecords={hasRecords} />
          </section>
          {hasRecords ? (
            <>
              <StatisticsDynamics records={records} range={range} metric={report.metric}
                onMetric={(metric) => setReport((current) => ({ ...current, metric }))} />
              <section ref={resultsSection} className="statistics-results" aria-labelledby="statistics-table-title">
                <ReportTable rows={rows.slice(offset, offset + pageSize)} group={tableGroup} sort={report.sort} isSearching={isSearching}
                  onSort={(sort) => updateReport({ sort })}
                  search={<Input variant="search" aria-label={searchHint} placeholder={searchHint}
                    value={query} onValueChange={(value) => { setQuery(value); setPage(1) }} />}
                  controls={<>
                    <div className="filters-wide statistics-table-filter-fields">{groupControl}</div>
                    <div className="filters-compact">
                      <CompactFilterDrawer title="Фильтры таблицы" variant="white" active={tableFiltersActive}
                        onReset={() => updateReport({ group: standardView.group, sort: standardView.sort })}>
                        <div className="statistics-mobile-table-field statistics-compact-sort gap-(--space-4) md:gap-(--space-8)">
                          <Label className="md:[font:var(--type-16)] md:text-foreground">Сортировка</Label>
                          <SortControl group={tableGroup} value={report.sort} onChange={(sort) => updateReport({ sort })} />
                        </div>
                        <div className="statistics-mobile-table-field grid gap-(--space-4) md:gap-(--space-8)">
                          <Label className="md:[font:var(--type-16)] md:text-foreground">Группировка</Label>
                          {groupControl}
                        </div>
                      </CompactFilterDrawer>
                    </div>
                  </>} />
                {!isSearching && <TablePagination page={currentPage} count={pageCount} onChange={setPage} />}
              </section>
            </>
          ) : (
            <div className="dashboard-chart-empty">
              <p className="empty-state-message" role="status">
                {hasFilters ? 'По выбранным фильтрам данных нет' : 'За выбранный период данных нет'}
              </p>
              {hasFilters && (
                <Button type="button" onClick={() => {
                  updateReport({ filters: {} })
                  filterTrigger.current?.focus()
                }}>Сбросить фильтры</Button>
              )}
            </div>
          )}
        </section>
      </TabsContent>
      <ManageViews value={view} onApply={selectView} open={manage} onOpenChange={setManage} defaultView={saved.defaultView}
        standardDescription={standardDescription} views={describedViews}
        finalFocus={() => viewTrigger.current?.getClientRects().length ? viewTrigger.current : filterTrigger.current}
        onDefaultChange={setDefaultView} onDelete={deleteView} />
      <p className="sr-only" role="status">{status}</p>
    </Tabs>
  )
}
