/// <reference lib="es2023.intl" />

export const periods = { today: 'Сегодня', week: '7 дней', month: 'Месяц' } as const
export type Preset = keyof typeof periods
export type DateRange = { from: string; to: string }
export type Period = Preset | DateRange

const day = 86_400_000
const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`)
const iso = (date: Date) => date.toISOString().slice(0, 10)
const moscowDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' })
const shortDate = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', day: '2-digit', month: '2-digit' })
const chartDate = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', day: 'numeric', month: 'short' })
const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0, useGrouping: 'min2' })
const plural = new Intl.PluralRules('ru')

export const formatNumber = (value: number) => number.format(value)
export function formatCount(value: number, [one, few, many]: [string, string, string]) {
  const form = plural.select(value)
  return `${formatNumber(value)} ${form === 'one' ? one : form === 'few' ? few : many}`
}
export const rubles = (value: number) => `${formatNumber(value)}\u00a0₽`
export const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)
export const percent = (part: number, total: number) => total ? Math.round(part / total * 100) : 0
export const today = () => moscowDate.format(new Date())
export function rangeLabel(range: DateRange, includeOtherYears = false) {
  const currentYear = today().slice(0, 4)
  return [range.from, range.to].map((value) => {
    const date = shortDate.format(asDate(value))
    const year = value.slice(0, 4)
    return includeOtherYears && year !== currentYear ? `${date}.${year}` : date
  }).join(' — ')
}

export function getRange(period: Period): DateRange {
  if (typeof period !== 'string') return period
  const to = today()
  const offsets = { today: 0, week: 6, month: 29 }
  return { from: iso(new Date(asDate(to).getTime() - offsets[period] * day)), to }
}

export function splitToTotal(weights: readonly number[], total: number) {
  const weight = sum(weights)
  const parts = weights.map((value) => weight ? Math.floor(value * total / weight) : 0)
  const remainder = total - sum(parts)
  return parts.map((value, index) => value + Math.floor(remainder / weights.length) + Number(index < remainder % weights.length))
}

export function getPeriod(period: Period) {
  const range = getRange(period)
  const start = asDate(range.from).getTime()
  const days = Math.round((asDate(range.to).getTime() - start) / day) + 1
  const points = days === 1 ? 7 : Math.min(7, days)
  const dates = Array.from({ length: points }, (_, index) => new Date(start + Math.round((days - 1) * index / (points - 1)) * day))
  const labels = days === 1
    ? ['8:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00']
    : dates.map((date) => shortDate.format(date))
  const pointLabels = days === 1
    ? labels.map((label) => `${shortDate.format(dates[0])}, ${label}`)
    : dates.map((date) => chartDate.format(date).replace(/\.$/, ''))
  const currentLabel = typeof period === 'string'
    ? { today: 'Сегодня', week: 'Текущие 7 дней', month: 'Последние 30 дней' }[period]
    : rangeLabel(period)
  const previousLabel = period === 'today' ? 'Вчера' : period === 'week' ? 'Прошлые 7 дней' : 'Предыдущий период'

  function series(values: readonly number[]) {
    if (period === 'today') return splitToTotal([1, 2, 3, 4, 3, 2, 1], values.at(-1) ?? 0)
    if (period === 'week') return [...values]
    const weights = [.91, 1.04, .95, 1.09, 1.02, .96, 1.05]
    return labels.map((_, index) => Math.round(values[index % values.length] * weights[index] * days / points))
  }

  return { days, labels, pointLabels, currentLabel, previousLabel, series }
}

const repair = {
  rate: 1450,
  leads: [31, 34, 29, 38, 43, 36, 32],
  accepted: [24, 26, 22, 29, 33, 28, 24],
  confirmed: [15, 17, 15, 19, 21, 18, 16],
  previousLeads: [28, 31, 30, 33, 37, 34, 31],
  previousConfirmed: [14, 15, 14, 16, 18, 17, 15],
  previousMonthConfirmed: [17, 19, 17, 21, 23, 20, 18],
}

export function getAnalytics(period: Period) {
  const selected = getPeriod(period)
  const leads = selected.series(repair.leads)
  const confirmed = selected.series(repair.confirmed).map((count, index) => Math.min(count, leads[index]))
  const previousLeads = selected.series(repair.previousLeads)
  const previousConfirmed = selected.series(period === 'month' ? repair.previousMonthConfirmed : repair.previousConfirmed)
    .map((count, index) => Math.min(count, previousLeads[index]))
  return {
    ...selected,
    metrics: {
      money: { current: confirmed.map((count) => count * repair.rate), previous: previousConfirmed.map((count) => count * repair.rate) },
      leads: { current: leads, previous: previousLeads },
      confirmed: { current: confirmed, previous: previousConfirmed },
    },
    leadCount: sum(leads),
    rejected: Math.max(0, sum(leads) - Math.max(sum(confirmed), sum(selected.series(repair.accepted)))),
  }
}
