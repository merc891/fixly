import { recordsForFilters } from '@/features/statistics/statistics-data'
import { flowTools, type Flow } from './flows-data'

export function flowStatisticsRecords(flow: Flow) {
  if (flow.status === 'draft') return []
  const records = recordsForFilters({})
  const names = [...new Set(records.map((record) => record.flow))]
  const matchingName = names.find((name) => name.startsWith('#' + flow.id + ' '))
  const template = matchingName ?? names[Number(flow.id) % names.length]
  return records.filter((record) => record.flow === template && record.date >= flow.date).map((record) => ({
    ...record,
    flow: '#' + flow.id + ' ' + flow.name,
    offer: flow.offer,
    tool: flowTools(flow),
  }))
}
