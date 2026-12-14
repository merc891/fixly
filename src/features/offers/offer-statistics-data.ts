import { getRange, rangeLabel, type Preset } from '@/features/dashboard/dashboard-data'

import type { directoryOffers } from './offer-catalog'
import { dashboardOffers } from './offer-summary'

export type StatisticsOffer = (typeof directoryOffers)[number]
export type OfferStatisticsPeriod = Exclude<Preset, 'yesterday'>

const demoLeads = [4, 5, 6, 8, 7, 9, 8]
const demoConfirmationRate = 0.8
const nonConversionStatuses = ['pending', 'rejected'] as const
const sources = ['Яндекс Директ', 'SEO', 'Авито']
const insectFlows = [
  { id: '1070', title: 'VK · дезинсекция', source: 'Таргет' },
  { id: '1075', title: 'Профи · дезинсекция', source: 'Маркетплейсы' },
]
const dayMs = 86_400_000

export const leadStatuses = {
  confirmed: 'Подтверждено',
  held: 'В холде',
  pending: 'В обработке',
  rejected: 'Отклонено',
} as const

type OfferLead = {
  id: string
  date: string
  daysAgo: number
  city: string
  flowId: string
  channel: 'Форма' | 'Звонок'
  status: keyof typeof leadStatuses
}

export function isConvertedLead(lead: OfferLead) {
  return lead.status === 'confirmed' || lead.status === 'held'
}

function summarize(leads: readonly OfferLead[], rate: number) {
  const confirmed = leads.filter(lead => lead.status === 'confirmed').length
  const held = leads.filter(lead => lead.status === 'held').length
  const forms = leads.filter(lead => lead.channel === 'Форма').length
  return {
    leads: leads.length, conversions: confirmed + held, confirmed, forms, calls: leads.length - forms,
    earned: confirmed * rate, hold: held * rate,
  }
}

export function getOfferStatisticsState({ state, cities }: StatisticsOffer) {
  return state.kind === 'with-flows' && state.flows > 0 && cities.length > 0 ? state : undefined
}

export function getOfferStatistics(entry: StatisticsOffer, period: OfferStatisticsPeriod) {
  const { offer, cities } = entry
  const state = getOfferStatisticsState(entry)
  if (!state) return null

  const range = getRange(period)
  const source = dashboardOffers.find(item => item.id === offer.id)
  const dailyLeads = source?.leads ?? demoLeads
  const todayMs = Date.parse(`${range.to}T00:00:00Z`)
  const flows = Array.from({ length: state.flows }, (_, index) => {
    if (offer.id === 'cockroach' && insectFlows[index]) return insectFlows[index]
    return { id: `flow-${index + 1}`, title: `Поток ${index + 1}`, source: sources[index % sources.length] }
  })

  // The preview uses the same deterministic leads for metrics and drill-downs.
  const history = Array.from({ length: 31 }, (_, daysAgo) => {
    const date = new Date(todayMs - daysAgo * dayMs).toISOString().slice(0, 10)
    const index = dailyLeads.length - 1 - daysAgo % dailyLeads.length
    const count = dailyLeads[index]
    const confirmed = source?.confirmed[index] ?? Math.round(count * state.approval / 100)
    const conversions = Math.min(count, Math.max(confirmed + 1, Math.round(confirmed / demoConfirmationRate)))
    return Array.from({ length: count }, (_, leadIndex): OfferLead => ({
      id: `${date.replaceAll('-', '')}-${leadIndex + 1}`,
      date,
      daysAgo,
      city: cities[(leadIndex + daysAgo) % cities.length],
      flowId: flows[(leadIndex + daysAgo) % flows.length].id,
      channel: (leadIndex + daysAgo) % 2 === 0 ? 'Форма' : 'Звонок',
      status: leadIndex < confirmed ? 'confirmed' : leadIndex < conversions ? 'held' : nonConversionStatuses[(leadIndex - conversions) % nonConversionStatuses.length],
    }))
  }).flat()

  const isInRange = ({ date }: OfferLead) => date >= range.from && date <= range.to
  const leads = history.filter(isInRange)
  const activeCities = new Set(leads.map(lead => lead.city))
  const cityStats = [...activeCities].map(city => {
    const conversions = history.filter(lead => lead.city === city && isConvertedLead(lead))
    return {
      city,
      conversions: conversions.filter(isInRange).length,
      week: conversions.filter(lead => lead.daysAgo >= 1 && lead.daysAgo <= 7).length,
      month: conversions.filter(lead => lead.daysAgo >= 1 && lead.daysAgo <= 30).length,
    }
  }).sort((a, b) => b.conversions - a.conversions || a.city.localeCompare(b.city, 'ru')).slice(0, 6)

  return {
    periodLabel: rangeLabel(range, 'date'),
    leads,
    activeCities: activeCities.size,
    totals: summarize(leads, offer.rate),
    flows: flows.map(flow => ({ ...flow, ...summarize(leads.filter(lead => lead.flowId === flow.id), offer.rate) })),
    cityStats,
  }
}
