import { useId, useRef, useState } from 'react'

import { FixlyIcon } from '@/components/fixly-icon'
import { PercentBadge } from '@/components/ui/percent-badge'
import { Button } from '@/components/ui/button'
import { CarouselPagination } from '@/components/ui/carousel-pagination'
import { Empty, EmptyDescription, EmptyHeader } from '@/components/ui/empty'
import { DateInput, parseDateInput } from '@/components/ui/date-input'
import { Field, FieldError, FieldGroup } from '@/components/ui/field'
import { Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { OfferSummary } from '@/features/offers/offer-summary'

import { DashboardChart } from './dashboard-chart'
import { formatNumber, getAnalytics, percent, periods, rangeLabel, rubles, sum, today, type Period, type Preset } from './dashboard-data'
import { RefusalSummary } from './refusal-summary'

const metrics = {
  money: { title: 'Начислено', format: rubles },
  leads: { title: 'Лидов пришло', format: formatNumber },
  confirmed: { title: 'Подтверждено', format: formatNumber },
}
type Metric = keyof typeof metrics
const metricKeys = Object.keys(metrics) as Metric[]
const signed = new Intl.NumberFormat('ru-RU', { signDisplay: 'always', useGrouping: 'min2' })
const rangeFields = [{ name: 'from', label: 'С' }, { name: 'to', label: 'По' }] as const
const minPeriodDate = new Date(1900, 0, 1)
const getMaxPeriodDate = () => new Date(`${today()}T00:00:00`)

function PeriodPicker({ period, onChange }: { period: Period; onChange: (value: Period) => void }) {
  const [open, setOpen] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const id = useId()
  const maxPeriodDate = getMaxPeriodDate()

  return (
    <div className="dashboard-stat-filters">
      <div className="dashboard-periods segmented-control">
        <ToggleGroup size="sm" spacing={1} aria-label="Период сводки и причин отказов" value={typeof period === 'string' ? [period] : []} onValueChange={([next]) => {
          if (next && Object.hasOwn(periods, next)) onChange(next as Preset)
        }}>
          {(Object.keys(periods) as Preset[]).map((value) => <ToggleGroupItem key={value} value={value}>{periods[value]}</ToggleGroupItem>)}
        </ToggleGroup>
        <Popover open={open} onOpenChange={(next) => {
          setOpen(next)
          if (!next) setErrors([])
        }}>
          <PopoverTrigger data-custom={typeof period !== 'string'}>{typeof period === 'string' ? 'Свой период' : rangeLabel(period, true)}</PopoverTrigger>
          <PopoverContent align="start" className="dashboard-period-picker">
            <PopoverTitle className="[font:var(--type-14-semibold)]">Выберите период</PopoverTitle>
            <form className="grid gap-4" noValidate onSubmit={(event) => {
              event.preventDefault()
              const fields = rangeFields.map(({ name }) => event.currentTarget.elements.namedItem(name) as HTMLInputElement)
              const latestDate = getMaxPeriodDate()
              const invalid = fields.filter(({ value }) => {
                const date = parseDateInput(value)
                return !date || date < minPeriodDate || date > latestDate
              })
              setErrors(invalid.map(({ name }) => name))
              if (invalid.length) {
                invalid[0].focus()
                return
              }
              const [from, to] = fields.map(({ value }) => value.split('.').reverse().join('-')).sort()
              onChange({ from, to })
              setOpen(false)
            }}>
              <FieldGroup className="grid grid-cols-2 gap-(--space-12)">
                {rangeFields.map(({ name, label }) => (
                  <Field key={name} data-invalid={errors.includes(name) || undefined}>
                    <DateInput
                      name={name}
                      placeholder={label}
                      aria-label={label}
                      aria-invalid={errors.includes(name) || undefined}
                      aria-describedby={errors.includes(name) ? `${id}-date-error` : undefined}
                      minDate={minPeriodDate}
                      maxDate={maxPeriodDate}
                      required
                      defaultValue={typeof period === 'string' ? undefined : period[name].split('-').reverse().join('.')}
                      onDateChange={() => setErrors((previous) => previous.filter((field) => field !== name))}
                    />
                  </Field>
                ))}
              </FieldGroup>
              {errors.length > 0 && <FieldError id={`${id}-date-error`}>Укажите даты в формате ДД.ММ.ГГГГ с 1900 года по сегодня</FieldError>}
              <div className="flex flex-wrap justify-end gap-(--space-8)">
                <PopoverClose render={<Button size="sm" variant="secondary" />}>Отмена</PopoverClose>
                <Button type="submit" size="sm">Применить</Button>
              </div>
            </form>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  )
}

function MetricDetails({ label, previous, average, rate, moderation }: { label: string; previous: string; average: string; rate?: string; moderation: boolean }) {
  const [conversionHelpOpen, setConversionHelpOpen] = useState(false)
  const details = [[label, previous], ['В среднем', average], ...(rate === undefined ? [] : [['Конверсия', rate]])]

  return (
    <dl className="dashboard-metric-details">
      {details.map(([title, value]) => (
        <div key={title} data-placeholder={moderation || undefined}>
          <dt>
            {title}
            {title === 'Конверсия' && !moderation && (
              <Tooltip open={conversionHelpOpen} onOpenChange={setConversionHelpOpen}>
                <TooltipTrigger className="dashboard-conversion-help" aria-label="Как рассчитывается конверсия" closeOnClick={false} onClick={() => setConversionHelpOpen(true)}>
                  <FixlyIcon name="help" />
                </TooltipTrigger>
                <TooltipContent>Доля подтверждённых лидов от всех пришедших за выбранный период.</TooltipContent>
              </Tooltip>
            )}
          </dt>
          <dd>{moderation ? <><Skeleton className="dashboard-analytics-placeholder" aria-hidden="true" /><span className="sr-only">Пока нет данных</span></> : value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function DashboardAnalytics({ moderation, onCreateFlow }: { moderation: boolean; onCreateFlow: (trigger: HTMLElement) => void }) {
  const [metric, setMetric] = useState<Metric>('money')
  const [period, setPeriod] = useState<Period>('today')
  const metricGroup = useRef<HTMLDivElement>(null)
  const id = useId()
  const analytics = getAnalytics(period)
  const { current, previous } = analytics.metrics[metric]

  function selectMetric(value: Metric) {
    setMetric(value)
    const item = metricGroup.current?.querySelector<HTMLElement>(`[data-metric="${value}"]`)
    if (item && metricGroup.current) metricGroup.current.scrollTo({ left: item.offsetLeft, behavior: 'instant' })
  }

  return (
    <section className="preview-analytics" id="analytics" data-moderation={moderation} aria-label="Сводка и причины отказов">
      {!moderation && <><PeriodPicker period={period} onChange={setPeriod} /><Separator className="dashboard-stat-separator" /></>}
      <div className="dashboard-stat-grid">
        <section className="dashboard-stat-summary" aria-labelledby="dashboard-summary-title">
          <header className="dashboard-stat-heading"><h2 id="dashboard-summary-title">Сводка</h2></header>
          <ToggleGroup ref={metricGroup} className="dashboard-metrics" aria-label="Показатель графика" value={[metric]} disabled={moderation} onScroll={(event) => {
            const list = event.currentTarget
            const max = list.scrollWidth - list.clientWidth
            if (max <= 0) return
            const offsets = Array.from(list.children, (node) => Math.min((node as HTMLElement).offsetLeft, max))
            const nearest = offsets.reduce((best, offset, index) => Math.abs(offset - list.scrollLeft) < Math.abs(offsets[best] - list.scrollLeft) ? index : best, 0)
            setMetric(metricKeys[nearest])
          }} onValueChange={([next]) => {
            if (next && Object.hasOwn(metrics, next)) selectMetric(next as Metric)
          }}>
            {metricKeys.map((key) => {
              const { title, format } = metrics[key]
              const total = sum(analytics.metrics[key].current)
              const prior = sum(analytics.metrics[key].previous)
              const delta = prior ? percent(total - prior, prior) : 0
              return (
                <div className="dashboard-metric" data-metric={key} key={key}>
                  {!moderation && <ToggleGroupItem className="dashboard-metric-select" value={key} aria-label={`График: ${title}`} aria-controls={id} />}
                  <div className="dashboard-metric-value"><strong>{format(moderation ? 0 : total)}</strong>{!moderation && delta !== 0 && <PercentBadge tone={delta < 0 ? 'negative' : 'positive'}>{signed.format(delta).replace(/^-/, '−')}%</PercentBadge>}</div>
                  <p className="supporting-text">{title}</p>
                  <MetricDetails
                    label={analytics.previousLabel}
                    previous={format(prior)}
                    average={`${format(total / analytics.days)} / день`}
                    rate={key === 'confirmed' ? `${percent(total, analytics.leadCount)}%` : undefined}
                    moderation={moderation}
                  />
                </div>
              )
            })}
          </ToggleGroup>
          {!moderation && (
            <CarouselPagination
              className="mobile-carousel-pagination"
              label="Переключение показателей"
              labels={metricKeys.map((key) => metrics[key].title)}
              active={metricKeys.indexOf(metric)}
              controls={id}
              onSelect={(index) => selectMetric(metricKeys[index])}
            />
          )}
          <div id={id} className="dashboard-stat-plot">
            {moderation ? (
              <Empty className="dashboard-chart-empty">
                <EmptyHeader>
                  <EmptyDescription className="empty-state-message">
                    Создайте поток —<br className="dashboard-chart-message-break" />{' '}здесь появится статистика по вашим заявкам
                  </EmptyDescription>
                </EmptyHeader>
                <Button onClick={(event) => onCreateFlow(event.currentTarget)}>Создать поток</Button>
              </Empty>
            ) : (
              <DashboardChart key={`${metric}-${analytics.currentLabel}`} labels={analytics.labels} pointLabels={analytics.pointLabels} current={current} previous={previous} title={metrics[metric].title} currentLabel={analytics.currentLabel} previousLabel={analytics.previousLabel} format={metrics[metric].format} />
            )}
          </div>
        </section>
        <RefusalSummary count={moderation ? 0 : analytics.rejected} leads={moderation ? 0 : analytics.leadCount} today={period === 'today'} moderation={moderation} />
      </div>
      <Separator className="dashboard-offer-separator" />
      <OfferSummary moderation={moderation} period={period} />
    </section>
  )
}
