import { useId, useRef, useState, type MouseEventHandler } from 'react'

import { PercentBadge } from '@/components/ui/percent-badge'
import { Button } from '@/components/ui/button'
import { CarouselPagination } from '@/components/ui/carousel-pagination'
import { DateInput, dateInputToISO, parseDateInput } from '@/components/ui/date-input'
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup } from '@/components/ui/field'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { OfferSummary } from '@/features/offers/offer-summary'

import { DashboardChart } from './dashboard-chart'
import { DashboardMetricCard } from './dashboard-metric-card'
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
  const [invalidOrder, setInvalidOrder] = useState(false)
  const [draft, setDraft] = useState<{ from?: Date; to?: Date }>({})
  const id = useId()
  const maxPeriodDate = getMaxPeriodDate()

  return (
    <div className="dashboard-stat-filters mobile-sticky-filters">
      <div className="tab-bar-scroll">
        <Dialog open={open} onOpenChange={(next) => {
          setOpen(next)
          if (next) setDraft(typeof period === 'string' ? {} : {
            from: new Date(`${period.from}T00:00:00`),
            to: new Date(`${period.to}T00:00:00`),
          })
          setErrors([])
          setInvalidOrder(false)
        }}>
          <TabsList className="dashboard-periods" aria-label="Период сводки и причин отказов" activateOnFocus={false}>
            {(Object.keys(periods) as Preset[]).map((value) => <TabsTrigger key={value} value={value}>{periods[value]}</TabsTrigger>)}
            <TabsTrigger value="custom" render={<DialogTrigger />} data-custom={typeof period !== 'string'}>
              {typeof period === 'string' ? 'Свой период' : rangeLabel(period)}
            </TabsTrigger>
          </TabsList>
          <DialogContent className="dashboard-period-picker">
            <DialogHeader><DialogTitle>Свой период</DialogTitle></DialogHeader>
            <form className="grid gap-(--space-24)" noValidate onSubmit={(event) => {
              event.preventDefault()
              const fields = rangeFields.map(({ name }) => event.currentTarget.elements.namedItem(name) as HTMLInputElement)
              const latestDate = getMaxPeriodDate()
              const dates = fields.map(({ value }) => parseDateInput(value))
              const invalid = fields.filter((_, index) => {
                const date = dates[index]
                return !date || date < minPeriodDate || date > latestDate
              })
              setErrors(invalid.map(({ name }) => name))
              if (invalid.length) {
                invalid[0].focus()
                return
              }
              const [first, last] = dates
              if (!first || !last) return
              if (first > last) {
                setInvalidOrder(true)
                fields[0].focus()
                return
              }
              onChange({ from: dateInputToISO(first), to: dateInputToISO(last) })
              setOpen(false)
            }}>
              <FieldGroup className="grid grid-cols-1 gap-(--space-12) min-[480px]:grid-cols-2">
                {rangeFields.map(({ name, label }) => {
                  const invalid = invalidOrder || errors.includes(name)
                  return <Field key={name} data-invalid={invalid || undefined}>
                    <DateInput
                      name={name}
                      placeholder={label}
                      aria-label={label}
                      aria-invalid={invalid || undefined}
                      aria-describedby={invalid ? `${id}-date-error` : undefined}
                      minDate={name === 'to' && draft.from && draft.from >= minPeriodDate && draft.from <= maxPeriodDate ? draft.from : minPeriodDate}
                      maxDate={name === 'from' && draft.to && draft.to >= minPeriodDate && draft.to <= maxPeriodDate ? draft.to : maxPeriodDate}
                      required
                      defaultValue={typeof period === 'string' ? undefined : period[name].split('-').reverse().join('.')}
                      onDateChange={(date) => {
                        setDraft((previous) => ({ ...previous, [name]: date }))
                        setErrors((previous) => previous.filter((field) => field !== name))
                        setInvalidOrder(false)
                      }}
                    />
                  </Field>
                })}
              </FieldGroup>
              {(invalidOrder || errors.length > 0) && <FieldError id={`${id}-date-error`}>
                {invalidOrder ? 'Дата «С» должна быть не позже даты «По»' : 'Укажите даты с 1900 года по сегодня'}
              </FieldError>}
              <DialogFooter>
                <DialogClose render={<Button type="button" variant="secondary" />}>Отмена</DialogClose>
                <Button type="submit">Применить</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}

export function DashboardAnalytics({ moderation, onCreateFlow, offerHref, onNavigate }: {
  moderation: boolean
  onCreateFlow: (trigger: HTMLElement) => void
  offerHref: (id: string) => string
  onNavigate: MouseEventHandler<HTMLAnchorElement>
}) {
  const [metric, setMetric] = useState<Metric>('money')
  const [period, setPeriod] = useState<Period>('today')
  const metricGroup = useRef<HTMLDivElement>(null)
  const id = useId()
  const analytics = getAnalytics(period)
  const { current, previous } = analytics.metrics[metric]
  const periodTab = typeof period === 'string' ? period : 'custom'

  function selectMetric(value: Metric) {
    setMetric(value)
    const item = metricGroup.current?.querySelector<HTMLElement>(`[data-metric="${value}"]`)
    if (item && metricGroup.current) metricGroup.current.scrollTo({ left: item.offsetLeft, behavior: 'instant' })
  }

  return (
    <section className="preview-analytics" id="analytics" data-moderation={moderation} aria-label="Сводка и причины отказов">
      <Tabs className="block" value={periodTab} onValueChange={(next) => {
        if (typeof next === 'string' && Object.hasOwn(periods, next)) setPeriod(next as Preset)
      }}>
        {!moderation && <PeriodPicker period={period} onChange={setPeriod} />}
        <TabsContent value={periodTab} transitionKey={JSON.stringify(period)}>
          <div className="dashboard-stat-grid">
            <section className="dashboard-stat-summary" aria-labelledby="dashboard-summary-title">
              <header className="dashboard-stat-heading"><h2 id="dashboard-summary-title">Сводка</h2></header>
              <Tabs className="block" value={metric} onValueChange={(next) => {
                if (typeof next === 'string' && Object.hasOwn(metrics, next)) selectMetric(next as Metric)
              }}>
                <TabsList variant="unstyled" ref={metricGroup} className="dashboard-metrics" aria-label="Показатель графика" onScroll={(event) => {
                  const list = event.currentTarget
                  const max = list.scrollWidth - list.clientWidth
                  if (max <= 0) return
                  const offsets = Array.from(list.children, (node) => Math.min((node as HTMLElement).offsetLeft, max))
                  const nearest = offsets.reduce((best, offset, index) => Math.abs(offset - list.scrollLeft) < Math.abs(offsets[best] - list.scrollLeft) ? index : best, 0)
                  setMetric(metricKeys[nearest])
                }}>
                  {metricKeys.map((key) => {
                    const { title, format } = metrics[key]
                    const total = sum(analytics.metrics[key].current)
                    const prior = sum(analytics.metrics[key].previous)
                    const delta = prior ? percent(total - prior, prior) : 0
                    return (
                      <DashboardMetricCard key={key} data-metric={key} label={title} value={format(moderation ? 0 : total)} moderation={moderation}
                        action={!moderation && <TabsTrigger className="dashboard-metric-select" value={key} aria-label={`График: ${title}`} aria-controls={id} />}
                        trend={!moderation && delta !== 0 && <PercentBadge tone={delta < 0 ? 'negative' : 'positive'}>{signed.format(delta).replace(/^-/, '−')}%</PercentBadge>}
                        details={[
                          [analytics.previousLabel, format(prior)],
                          ['В среднем', `${format(total / analytics.days)} / день`],
                          ...(key === 'confirmed' ? [['Конверсия', `${percent(total, analytics.leadCount)}%`] as const] : []),
                        ]} />
                    )
                  })}
                </TabsList>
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
                <TabsContent id={id} value={metric} className="dashboard-stat-plot">
                  {moderation ? (
                    <div className="dashboard-chart-empty">
                      <p className="empty-state-message max-w-sm text-balance">
                        Создайте поток —<br className="dashboard-chart-message-break" />{' '}здесь появится статистика по вашим заявкам
                      </p>
                      <Button onClick={(event) => onCreateFlow(event.currentTarget)}>Создать поток</Button>
                    </div>
                  ) : (
                    <DashboardChart key={`${metric}-${analytics.currentLabel}`} labels={analytics.labels} pointLabels={analytics.pointLabels} current={current} previous={previous} title={metrics[metric].title} currentLabel={analytics.currentLabel} previousLabel={analytics.previousLabel} format={metrics[metric].format} />
                  )}
                </TabsContent>
              </Tabs>
            </section>
            <RefusalSummary count={moderation ? 0 : analytics.rejected} leads={moderation ? 0 : analytics.leadCount} today={period === 'today'} moderation={moderation} />
          </div>
          <OfferSummary moderation={moderation} period={period} offerHref={offerHref} onNavigate={onNavigate} />
        </TabsContent>
      </Tabs>
    </section>
  )
}
