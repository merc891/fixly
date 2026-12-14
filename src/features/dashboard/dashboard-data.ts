/// <reference lib="es2023.intl" />

import { formatDate, today } from '@/lib/date-format'
export { today } from '@/lib/date-format'

export const periods = { yesterday: 'Вчера', today: 'Сегодня', week: '7 дней', month: 'Месяц' } as const
export type Preset = keyof typeof periods
export type DateRange = { from: string; to: string }
export type Period = Preset | DateRange

const day = 86_400_000
const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`)
const iso = (date: Date) => date.toISOString().slice(0, 10)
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
export function rangeLabel({ from, to }: DateRange, singleDay: 'date' | 'relative' = 'relative') {
  if (from === to) return formatDate(from, singleDay)
  if (from.slice(0, 7) === to.slice(0, 7)) return `${Number(from.slice(8))}–${formatDate(to)}`
  return `${formatDate(from)} — ${formatDate(to)}`
}

export function getRange(period: Period): DateRange {
  if (typeof period !== 'string') return period
  const to = period === 'yesterday' ? iso(new Date(asDate(today()).getTime() - day)) : today()
  const offsets = { yesterday: 0, today: 0, week: 6, month: 29 }
  return { from: iso(new Date(asDate(to).getTime() - offsets[period] * day)), to }
}

export function splitToTotal(weights: readonly number[], total: number) {
  const weight = sum(weights)
  const parts = weights.map((value) => weight ? Math.floor(value * total / weight) : 0)
  const remainder = total - sum(parts)
  return parts.map((value, index) => value + Math.floor(remainder / weights.length) + Number(index < remainder % weights.length))
}

export const hourlySlots = [
  { label: '8:00', weight: 1 }, { label: '10:00', weight: 2 },
  { label: '12:00', weight: 3 }, { label: '14:00', weight: 4 },
  { label: '16:00', weight: 3 }, { label: '18:00', weight: 2 }, { label: '20:00', weight: 1 },
]

export function getPeriod(period: Period) {
  const range = getRange(period)
  const start = asDate(range.from).getTime()
  const days = Math.round((asDate(range.to).getTime() - start) / day) + 1
  const points = days === 1 ? hourlySlots.length : Math.min(7, days)
  const dates = Array.from({ length: points }, (_, index) => new Date(start + Math.round((days - 1) * index / (points - 1)) * day))
  const labels = days === 1
    ? hourlySlots.map(({ label }) => label)
    : dates.map((date) => shortDate.format(date))
  const pointLabels = days === 1
    ? labels.map((label) => `${shortDate.format(dates[0])}, ${label}`)
    : dates.map((date) => chartDate.format(date).replace(/\.$/, ''))
  const currentLabel = typeof period === 'string'
    ? { yesterday: periods.yesterday, today: periods.today, week: 'Текущие 7 дней', month: 'Последние 30 дней' }[period]
    : rangeLabel(period)
  const previousLabels = { today: 'Вчера', yesterday: 'Позавчера', week: 'Прошлые 7 дней', month: 'Предыдущий период' }
  const previousLabel = typeof period === 'string' ? previousLabels[period] : 'Предыдущий период'

  function series(values: readonly number[], daysAgo = Number(period === 'yesterday')) {
    if (days === 1) return splitToTotal(hourlySlots.map(({ weight }) => weight), values.at(-1 - daysAgo) ?? 0)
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
  const yesterday = period === 'yesterday'
  const leads = selected.series(yesterday ? repair.previousLeads : repair.leads, 0)
  const confirmed = selected.series(yesterday ? repair.previousConfirmed : repair.confirmed, 0)
    .map((count, index) => Math.min(count, leads[index]))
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
