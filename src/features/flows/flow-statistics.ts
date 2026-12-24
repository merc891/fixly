import { getReportRange, recordsForFilters } from '@/features/statistics/statistics-data'
import { flowTools, type Flow } from './flows-data'

export function hasFlowStatistics(flow: Flow) {
  return flow.status === 'active' || (flow.status === 'archive' && flow.archivedFrom !== 'draft')
}

export function flowStatisticsRecords(flow: Flow) {
  if (!hasFlowStatistics(flow) || flow.demoStatistics === false) return []
  const records = recordsForFilters({})
  const names = [...new Set(records.map((record) => record.flow))]
  const matchingName = names.find((name) => name.startsWith('#' + flow.id + ' '))
  const template = matchingName ?? names[Number(flow.id) % names.length]
  const from = flow.demoStatistics ? getReportRange('quarter').from : flow.date
  const quietSince = flow.signals?.includes('quiet') ? getReportRange('week').from : undefined
  return records.filter(record => record.flow === template && record.date >= from &&
    (!quietSince || record.date < quietSince)).map(record => ({
    ...record,
    flow: '#' + flow.id + ' ' + flow.name,
    offer: flow.offer,
    tool: flowTools(flow),
  }))
}
