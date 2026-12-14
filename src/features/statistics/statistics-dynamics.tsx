import { useContentTransition } from '@/lib/use-content-transition'
import { useId } from 'react'

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { DashboardChart } from '@/features/dashboard/dashboard-chart'
import { formatNumber, hourlySlots, type DateRange } from '@/features/dashboard/dashboard-data'

import {
  availableRange, chartMetrics, dateLabel, hourlyTotals, metricLabel, metricValue, previousRange,
  rangeLength, recordsIn, shiftDate, summarize, type ChartMetric, type reportRecords,
} from './statistics-data'

export function StatisticsDynamics({ records, range, metric, onMetric }: {
  records: ReturnType<typeof reportRecords>; range: DateRange; metric: ChartMetric
  onMetric: (metric: ChartMetric) => void
}) {
  const plot = useContentTransition<HTMLDivElement>(metric)
  const chartId = useId()
  const prior = previousRange(range)
  const length = rangeLength(range)
  const step = length <= 31 ? 1 : 7
  function buckets(period: DateRange) {
    const slices: DateRange[] = []
    for (let from = period.from; from <= period.to; from = shiftDate(from, step)) {
      const end = shiftDate(from, step - 1)
      slices.push({ from, to: end > period.to ? period.to : end })
    }
    return slices
  }
  function series(period: DateRange) {
    if (length === 1) {
      return hourlyTotals(recordsIn(records, period)).map((totals, index) => {
        const tick = hourlySlots[index].label
        return { tick, label: `${dateLabel(period.from)}, ${tick}`, value: totals[metric] }
      })
    }
    return buckets(period).map((bucket) => ({
      tick: dateLabel(bucket.from).slice(0, 5),
      label: bucket.from === bucket.to ? dateLabel(bucket.from) : `${dateLabel(bucket.from)} – ${dateLabel(bucket.to)}`,
      value: summarize(recordsIn(records, bucket))[metric],
    }))
  }
  const current = series(range)
  const previous = prior.from >= availableRange.from ? series(prior) : []

  return (
    <section className="statistics-dynamics" aria-labelledby="statistics-dynamics-title">
      <header>
        <div className="dashboard-stat-heading"><h2 id="statistics-dynamics-title">Динамика</h2></div>
        <div className="tab-bar-scroll">
          <ToggleGroup aria-label="Показатель графика" className="segmented-control" size="sm" spacing={1}
            value={[metric]} onValueChange={([next]) => {
              const selected = chartMetrics.find((key) => key === next)
              if (selected) onMetric(selected)
            }}>
            {chartMetrics.map((key) => (
              <ToggleGroupItem key={key} value={key} aria-controls={chartId}>
                {key === 'approval' ? '% подтверждения' : metricLabel(key)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </header>
      <div ref={plot} id={chartId} className="min-w-0">
        <DashboardChart key={`${metric}:${range.from}:${range.to}`} showAverage={false}
          title={`Динамика: ${metricLabel(metric)}`} currentLabel="Выбранный период" previousLabel="Предыдущий период"
          labels={current.map(({ tick }) => tick)} pointLabels={current.map(({ label }) => label)} current={current.map(({ value }) => value)}
          previousPointLabels={previous.map(({ label }) => label)} previous={previous.map(({ value }) => value)}
          format={(value) => metricValue(metric, value)}
          formatAxis={metric === 'approval' ? (value) => `${formatNumber(value)}%` : undefined} />
      </div>
    </section>
  )
}
