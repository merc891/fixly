import { refusalReasonKeys as reasonKeys, refusalReasons as reasons, type RefusalReason } from '@/features/contact-center/refusal-reasons'
import { formatNumber, getRange, hourlySlots, percent, periods as dashboardPeriods, rubles, today, type DateRange, type Preset } from '@/features/dashboard/dashboard-data'
import { directoryOffers } from '@/features/offers/offer-catalog'
import { formatDate } from '@/lib/date-format'

const day = 86_400_000
const time = (date: string) => Date.parse(date + 'T00:00:00Z')
const iso = (value: number) => new Date(value).toISOString().slice(0, 10)
export const shiftDate = (date: string, days: number) => iso(time(date) + days * day)
export const dateLabel = (date: string) => date.split('-').reverse().join('.')
export const rangeLength = ({ from, to }: DateRange) => (time(to) - time(from)) / day + 1
export const previousRange = (range: DateRange): DateRange => ({
  from: shiftDate(range.from, -rangeLength(range)), to: shiftDate(range.from, -1),
})

export const periods = {
  ...dashboardPeriods, quarter: '90 дней',
  currentMonth: 'Этот месяц', previousMonth: 'Прошлый месяц',
  currentQuarter: 'Этот квартал', year: 'С начала года', all: 'Всё время',
} as const
const sharedPresets = Object.keys(dashboardPeriods) as Preset[]
export const quickPeriods = [...sharedPresets, 'quarter' as const]
export type ReportPeriod = keyof typeof periods | DateRange

export const filterFields = {
  offer: 'Оффер', flow: 'Поток', city: 'Город', tool: 'Инструмент',
} as const
export const markFields = {
  sub1: 'SubID 1', sub2: 'SubID 2', sub3: 'SubID 3', client: 'Client ID', click: 'Click ID',
} as const
export const filters = { ...filterFields, ...markFields }
export type FilterKey = keyof typeof filters
export type ReportFilters = Partial<Record<FilterKey, string[]>>
export const filterKeys = Object.keys(filters) as FilterKey[]

export const groups = {
  day: ['По дате · дни', 'Дата'],
  week: ['По дате · недели', 'Неделя'],
  month: ['По дате · месяцы', 'Месяц'],
  offer: ['По офферам', 'Оффер'],
  flow: ['По потокам', 'Поток'],
  tool: ['По инструментам', 'Инструмент'],
  city: ['По городам', 'Город'],
} as const
export type ReportGroup = keyof typeof groups
export function getReportTableGroup(group: ReportGroup, days: number): ReportGroup {
  if ((group === 'week' && days <= 7) || (group === 'month' && days < 28)) return 'day'
  return group
}

export function reportGroupLabel(group: ReportGroup, days: number) {
  return group === 'day' && days === 1 ? 'По дате' : groups[group][0]
}

const labels = {
  leads: 'Лиды', pending: 'В обработке', forms: 'Формы', calls: 'Звонки',
  rejected: 'Не прошли КЦ', ...reasons,
  conversions: 'Конверсии', awaiting: 'Ждут визита', confirmed: 'Подтверждено',
  approval: '% подтв.', earned: 'Начислено', held: 'В холде', forecast: 'Прогноз',
} as const
export type Metric = keyof typeof labels
export type Totals = Record<Metric, number>
type Counts = Omit<Totals, 'conversions' | 'approval' | 'forecast'>
const countKeys = (Object.keys(labels) as Metric[]).filter(key => key !== 'conversions' && key !== 'approval' && key !== 'forecast')
type ReportRecord = Record<FilterKey, string> & Totals & { date: string; hours: ReadonlyMap<number, Counts> }
export type ReportRow = { key: string; label: string; totals: Totals; previous?: Totals }

const descriptions: Partial<Record<Metric, string>> = {
  leads: 'Все лиды за период',
  pending: 'Контакт-центр ещё работает с клиентом, визит не назначен',
  rejected: 'Лиды, которые не прошли квалификацию контакт-центра',
  conversions: 'Все лиды за вычетом тех, кто не прошёл КЦ',
  awaiting: 'Визит назначен, комиссия в холде',
  confirmed: 'Визит состоялся, комиссия начислена',
  approval: 'Доля подтверждённых лидов среди закрытых',
  earned: 'Начисленная комиссия',
  held: 'Комиссия по лидам с назначенным визитом',
  forecast: 'Начислено плюс 70% холда',
}
export const details = {
  leads: ['pending', 'forms', 'calls'],
  rejected: reasonKeys,
  conversions: ['awaiting'],
  earned: ['held', 'forecast'],
} satisfies Partial<Record<Metric, Metric[]>>
export type Expandable = keyof typeof details
export const mainMetrics = ['leads', 'rejected', 'conversions', 'confirmed', 'approval', 'earned'] as const
export type SortKey = (typeof mainMetrics)[number] | 'key'
export type ReportSort = { key: SortKey; direction: 1 | -1 }
export const exportMetrics = mainMetrics.flatMap((metric): Metric[] =>
  metric in details ? [metric, ...details[metric as Expandable]] : [metric])
export const chartMetrics = ['leads', 'conversions', 'earned', 'approval'] as const
export type ChartMetric = (typeof chartMetrics)[number]
export const metricLabel = (metric: Metric) => labels[metric]
export const metricDescription = (metric: Metric) => descriptions[metric]
export function metricValue(metric: Metric, value: number) {
  if (metric === 'earned' || metric === 'held' || metric === 'forecast') return rubles(value)
  if (metric === 'approval') return `${formatNumber(value)}%`
  return formatNumber(value)
}

const firstDate = shiftDate(today(), -399)
export const availableRange = { from: firstDate, to: today() }
export function getReportRange(period: ReportPeriod): DateRange {
  if (typeof period !== 'string') return period
  const preset = sharedPresets.find((key) => key === period)
  if (preset) return getRange(preset)
  const to = availableRange.to
  const monthStart = to.slice(0, 7) + '-01'
  if (period === 'quarter') return { from: shiftDate(to, -89), to }
  if (period === 'previousMonth') {
    const end = shiftDate(monthStart, -1)
    return { from: end.slice(0, 7) + '-01', to: end }
  }
  const yearStart = today().slice(0, 4) + '-01-01'
  if (period === 'currentMonth') return { from: monthStart, to }
  if (period === 'year') return { from: yearStart, to }
  if (period === 'currentQuarter') {
    const month = Number(today().slice(5, 7))
    const start = String(Math.floor((month - 1) / 3) * 3 + 1).padStart(2, '0')
    return { from: today().slice(0, 4) + '-' + start + '-01', to }
  }
  return availableRange
}

function emptyCounts() {
  return Object.fromEntries(countKeys.map(key => [key, 0])) as Counts
}

function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

function demoRecords() {
  // Keep the original seeded outcomes while grouping related rejection reasons.
  const demoReasons = [
    'spam', 'duplicate', 'unreachable', 'spam', 'geography',
    'unreachable', 'reconsidered', 'reconsidered', 'otherProvider',
  ] as const satisfies readonly RefusalReason[]
  const sources = ['Яндекс Директ', 'Авито', 'SEO', 'Карты']
  const tools = ['API · вебхук', 'Телефония · свой номер', 'Телефония · номер системы', 'Коллтрекинг Яндекс']
  const demoOffers = directoryOffers.flatMap(({ offer, cities, state }) => state.kind === 'with-flows' ? [{
    title: offer.title, rate: offer.rate, cities, flows: state.flows,
  }] : [])
  const flows = demoOffers.flatMap((offer, offerIndex) => Array.from({ length: offer.flows }, (_, index) => {
    const number = offerIndex * 3 + index
    return {
      ...offer, number, flow: `#${1070 + number} ${sources[index % sources.length]} · ${offer.title}`,
      tool: tools[number % tools.length],
    }
  }))
  const random = randomSequence(1147)
  const randomHour = randomSequence(4117)
  const hourSamples = hourlySlots.flatMap(({ weight }, index) => Array<number>(weight).fill(index))
  const records: ReportRecord[] = []

  for (let offset = 0; offset < rangeLength(availableRange); offset += 1) {
    const date = shiftDate(firstDate, offset)
    for (const { number, title, rate, cities, flow, tool } of flows) {
      const city = cities[Math.floor(random() * cities.length)]
      const leads = 1 + Math.floor(random() * 5 + offset / 150)
      const forms = tool.startsWith('API') ? leads - Math.floor(random() * 2) : Math.floor(random() * 2)
      const hours = new Map<number, Counts>()
      for (let lead = 0; lead < leads; lead += 1) {
        const hour = hourSamples[Math.floor(randomHour() * hourSamples.length)]
        const totals = hours.get(hour) ?? emptyCounts()
        hours.set(hour, totals)
        totals.leads += 1
        totals[lead < forms ? 'forms' : 'calls'] += 1
        const outcome = random()
        if (outcome < 0.48) totals.confirmed += 1
        else if (outcome < 0.57) totals.awaiting += 1
        else if (outcome < 0.62) totals.pending += 1
        else if (outcome >= 0.70) totals[demoReasons[Math.floor(random() * demoReasons.length)]] += 1
      }
      for (const totals of hours.values()) {
        totals.rejected = reasonKeys.reduce((total, key) => total + totals[key], 0)
        totals.earned = totals.confirmed * rate
        totals.held = totals.awaiting * rate
      }
      records.push({
        ...summarize([...hours.values()]), date, hours, city, offer: title, flow, tool,
        sub1: `camp_${42 + number % 4}`, sub2: `group_${number % 5 + 1}`, sub3: `creative_${number % 6 + 1}`,
        client: `17123456789012345${67 + number}`, click: tool.startsWith('API') ? `168912345678901234${56 + number}` : '',
      })
    }
  }
  return records
}

let demo: ReportRecord[] | undefined
export function reportRecords() {
  return demo ??= demoRecords()
}

export function recordsForFilters(selected: ReportFilters) {
  const applied = filterKeys.filter(key => selected[key]?.length)
  return reportRecords().filter(record => applied.every(key => selected[key]!.some(value =>
    value.toLocaleLowerCase('ru') === record[key].toLocaleLowerCase('ru'))))
}

export function summarize(records: readonly Counts[]): Totals {
  const total = emptyCounts()
  for (const row of records) for (const key of countKeys) total[key] += row[key]
  const closed = total.leads - total.pending - total.awaiting

  return {
    ...total,
    conversions: total.leads - total.rejected,
    approval: percent(total.confirmed, closed),
    forecast: Math.round(total.earned + total.held * 0.7),
  }
}

export function recordsIn(records: readonly ReportRecord[], range: DateRange) {
  return records.filter(({ date }) => date >= range.from && date <= range.to)
}

export function hourlyTotals(records: readonly ReportRecord[]) {
  const buckets = hourlySlots.map((): Counts[] => [])
  for (const { hours } of records) {
    for (const [hour, totals] of hours) buckets[hour].push(totals)
  }
  return buckets.map(summarize)
}

const weekStart = (date: string) => shiftDate(date, -((new Date(time(date)).getUTCDay() + 6) % 7))
function groupRecords(records: readonly ReportRecord[], group: ReportGroup) {
  const result = new Map<string, ReportRecord[]>()
  for (const record of records) {
    const key = group === 'day' ? record.date
      : group === 'week' ? weekStart(record.date)
      : group === 'month' ? record.date.slice(0, 7)
      : record[group]
    const rows = result.get(key)
    if (rows) rows.push(record)
    else result.set(key, [record])
  }
  return result
}

function rowLabel(key: string, group: ReportGroup) {
  if (group === 'day') return formatDate(key)
  if (group === 'week') return `${formatDate(key)} – ${formatDate(shiftDate(key, 6))}`
  if (group === 'month') return formatDate(key + '-01', 'month')
  return key
}

function dateComparison(key: string, group: 'day' | 'week' | 'month', range: DateRange): DateRange {
  let from = key
  let to = group === 'week' ? shiftDate(key, 6) : key
  if (group === 'month') {
    from = key + '-01'
    to = shiftDate(shiftDate(from, 32).slice(0, 7) + '-01', -1)
  }
  return previousRange({
    from: from < range.from ? range.from : from,
    to: to > range.to ? range.to : to,
  })
}

export function buildReport(base: readonly ReportRecord[], range: DateRange, group: ReportGroup, query: string, sort: ReportSort, compare: boolean) {
  const current = recordsIn(base, range)
  const previous = previousRange(range)
  const prior = compare ? recordsIn(base, previous) : []
  const priorGroups = groupRecords(prior, group)
  const search = query.trim().toLocaleLowerCase('ru')
  const rows: ReportRow[] = []

  for (const [key, records] of groupRecords(current, group)) {
    const label = rowLabel(key, group)
    const searchLabel = group === 'day' ? `${label} ${dateLabel(key)}`
      : group === 'week' ? `${label} ${dateLabel(key).slice(0, 5)} – ${dateLabel(shiftDate(key, 6)).slice(0, 5)}`
      : group === 'month' ? `${label} ${key.slice(0, 4)}` : label
    if (!searchLabel.toLocaleLowerCase('ru').includes(search)) continue
    const comparison = group === 'day' || group === 'week' || group === 'month' ? dateComparison(key, group, range) : previous
    const matched = comparison === previous ? priorGroups.get(key) ?? [] : compare ? recordsIn(base, comparison) : []
    rows.push({ key, label, totals: summarize(records), previous: compare && comparison.from >= firstDate ? summarize(matched) : undefined })
  }

  rows.sort((a, b) => {
    const order = sort.key === 'key'
      ? a.key.localeCompare(b.key, 'ru', { numeric: true })
      : a.totals[sort.key] - b.totals[sort.key]
    return order * sort.direction || a.key.localeCompare(b.key, 'ru')
  })
  return {
    rows,
    hasRecords: current.length > 0,
    total: { key: 'total', label: 'Всего', totals: summarize(current), previous: compare && previous.from >= firstDate ? summarize(prior) : undefined },
  }
}
