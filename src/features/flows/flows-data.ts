import { today } from '@/lib/date-format'

export const flowStatuses = { active: 'Подключённые', draft: 'Незавершённые', archive: 'Архив' } as const
export type FlowStatus = keyof typeof flowStatuses

export const flowSources = ['Яндекс Директ', 'Авито', 'SEO-сайты', 'Таргет', 'Карты', 'Маркетплейсы'] as const
const [direct, avito, seo, target, maps, marketplace] = flowSources

type FlowScenario = 'Компания' | 'Частный мастер'
type PhoneTool = 'Номер системы' | 'Свой номер' | 'Коллтрекинг Яндекса'
type FlowSignal = 'quiet' | 'phone' | 'risk' | 'reserved' | 'expired'

export type FlowConnection = {
  snippetSite?: string
  trackingPool?: number
  postbackEvents?: string[]
  postbackMethod?: string
  postbackFields?: Record<string, string>
  apiDisconnected?: boolean
  apiMap?: Record<string, string>
  testFields?: Record<string, string>
  customFields?: { source: string; name: string }[]
  customFieldsEnabled?: boolean
  visitorMap?: Record<string, string>
  visitorDataEnabled?: boolean
  marks?: string[]
  avitoSync?: string
  comment?: string
  customName?: boolean
  avitoConnected?: boolean
  counter?: string
  postbacks?: boolean
  postbackUrl?: string
  review?: boolean
  received?: boolean
  phoneField?: string
  channelChecked?: boolean
  phoneChecked?: boolean
  reservedUntil?: number
}

export type FlowSettings = { name: string; offer: string; source: string }
export type Flow = FlowSettings & {
  id: string
  date: string
  status: FlowStatus
  connection?: FlowConnection
  project?: string
  offers?: string[]
  connectedTool?: string
  basicsComplete?: boolean
  scenario?: FlowScenario
  phoneTool?: PhoneTool
  phones?: readonly string[]
  signals?: readonly FlowSignal[]
  draftProgress?: string
  archivedFrom?: 'active' | 'draft'
}

export const signalLabels: Record<FlowSignal, string> = {
  quiet: 'Нет заявок',
  phone: 'Номер не прошёл проверку',
  risk: 'Риск отключения номера',
  reserved: 'Бронь скоро истечёт',
  expired: 'Бронь истекла',
}

export function flowTools(flow: Flow) {
  if (flow.basicsComplete && flow.source !== avito && flow.status === 'draft') {
    const c = flow.connection
    return [c?.channelChecked && 'Вебхук', c?.phoneChecked && 'Телефония', c?.snippetSite && 'JS-сниппет',
      c?.counter && 'Яндекс Метрика', c?.trackingPool && 'Коллтрекинг', c?.postbacks && 'Постбэки'].filter(Boolean).join(', ') || 'Не подключены'
  }
  if (flow.project && flow.status === 'draft') return 'Не подключён'
  if (flow.connectedTool) return flow.connectedTool
  if (!flow.phoneTool) return flow.source === avito ? 'Интеграция Авито' : 'API · вебхук'
  const tool = flow.phoneTool[0].toLowerCase() + flow.phoneTool.slice(1)
  return `${flow.source === avito ? 'Авито' : 'API'} + ${tool}`
}

export function flowLink(flow: Flow) {
  return flow.source === avito ? `https://fixly.example/flows/${flow.id}` : `https://fixly.example/api/leads/${flow.id}`
}

const washer = 'Ремонт стиральных машин'
const fridge = 'Ремонт холодильников'
const dishwasher = 'Ремонт посудомоек'
const insects = 'Дезинсекция'
const rats = 'Дератизация'
const company = 'Компания'
const privateMaster = 'Частный мастер'

export const demoFlows: Flow[] = [
  { id: '1042', name: 'Директ · стиралки', offer: washer, source: direct, date: '2026-08-12', status: 'active', scenario: company },
  { id: '1047', name: 'Директ · холодильники', offer: fridge, source: direct, date: '2026-08-19', status: 'active', scenario: privateMaster, phoneTool: 'Коллтрекинг Яндекса', phones: ['+7 (812) 407-18-22', '+7 (812) 407-18-23'] },
  { id: '1048', name: 'Директ · посудомойки', offer: dishwasher, source: direct, date: '2026-08-20', status: 'active', scenario: privateMaster, phoneTool: 'Свой номер', phones: ['+7 (814) 259-30-11'], signals: ['phone'] },
  { id: '1051', name: 'Директ · компьютеры', offer: 'Ремонт компьютеров', source: direct, date: '2026-08-27', status: 'active', scenario: company, signals: ['quiet'] },
  { id: '1060', name: 'Авито · стиралки', offer: washer, source: avito, date: '2026-09-03', status: 'active', scenario: privateMaster, phoneTool: 'Свой номер', phones: ['+7 (383) 209-77-15'] },
  { id: '1061', name: 'Авито · холодильники', offer: fridge, source: avito, date: '2026-09-03', status: 'active', scenario: privateMaster, phoneTool: 'Свой номер', phones: ['+7 (495) 120-45-67'] },
  { id: '1063', name: 'SEO · ноутбуки', offer: 'Ремонт ноутбуков', source: seo, date: '2026-09-10', status: 'active', scenario: company },
  { id: '1070', name: 'VK · дезинсекция', offer: insects, source: target, date: '2026-09-15', status: 'active', scenario: privateMaster },
  { id: '1072', name: '2GIS · дератизация', offer: rats, source: maps, date: '2026-09-18', status: 'active', scenario: company, phoneTool: 'Номер системы', phones: ['+7 (383) 312-44-90'], signals: ['quiet', 'risk'] },
  { id: '1075', name: 'Профи · дезинсекция', offer: insects, source: marketplace, date: '2026-09-22', status: 'active', scenario: company, phoneTool: 'Номер системы', phones: ['+7 (495) 788-02-31'] },
  { id: '1080', name: 'Директ · дератизация СПб', offer: rats, source: direct, date: '2026-10-01', status: 'draft', scenario: company, phoneTool: 'Коллтрекинг Яндекса', draftProgress: 'Шаг 6 из 7' },
  { id: '1083', name: 'Директ · посудомойки Москва', offer: dishwasher, source: direct, date: '2026-10-06', status: 'draft', scenario: company, phoneTool: 'Номер системы', phones: ['+7 (495) 790-15-63'], signals: ['reserved'], draftProgress: 'Шаг 7 из 7' },
  { id: '1084', name: 'Карты · стиралки СПб', offer: washer, source: maps, date: '2026-10-06', status: 'draft', scenario: privateMaster, phoneTool: 'Номер системы', signals: ['expired'], draftProgress: 'Шаг 7 из 7' },
  { id: '1081', name: 'SEO · холодильники', offer: fridge, source: seo, date: '2026-10-04', status: 'draft', scenario: privateMaster, draftProgress: 'Режим отладки' },
  { id: '1031', name: 'Авито · стиралки (весна)', offer: washer, source: avito, date: '2026-03-14', status: 'archive', scenario: privateMaster, phoneTool: 'Свой номер', phones: ['+7 (495) 600-11-02'] },
]
export const demoFlowIds = new Set(demoFlows.map(({ id }) => id))

export type FlowAction = 'duplicate' | 'archive' | 'restore'
export const flowActionLabels = { duplicate: 'Дублировать', archive: 'Архивировать', restore: 'Из архива' } as const

export function nextFlowId(flows: readonly Flow[]) {
  return String(Math.max(1084, ...flows.map(({ id }) => Number(id))) + 1)
}

export function applyFlowAction(flows: Flow[], action: FlowAction, ids: readonly string[]): Flow[] {
  if (action === 'duplicate') {
    const firstId = Number(nextFlowId(flows))
    const date = today()
    const copies = flows.filter(({ id }) => ids.includes(id)).map((flow, index): Flow => ({
      ...flow, id: String(firstId + index), name: `${flow.name} (копия)`, date, status: 'draft',
      connection: { comment: flow.connection?.comment, customName: true, postbacks: flow.connection?.postbacks, postbackUrl: flow.connection?.postbackUrl },
      phones: [], signals: [], archivedFrom: undefined, draftProgress: flow.draftProgress,
    }))
    return [...flows, ...copies]
  }

  return flows.map((flow): Flow => {
    if (!ids.includes(flow.id)) return flow
    if (action === 'archive' && flow.status !== 'archive') return { ...flow, status: 'archive', archivedFrom: flow.status }
    if (action === 'restore' && flow.status === 'archive') return { ...flow, status: flow.archivedFrom ?? 'active', archivedFrom: undefined }
    return flow
  })
}
