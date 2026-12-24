import { today } from '@/lib/date-format'
import { formatStoredPhone } from '@/lib/phone-format'
import type { Postback, PostbackDelivery, PostbackExample } from './postback-data'

export type FlowStatus = 'active' | 'draft' | 'archive'

export const flowListTabs = {
  active: { label: 'Активные', statusLabel: 'Активен', empty: 'Активных потоков пока нет' },
  unfinished: { label: 'Неактивные', statusLabel: 'Неактивен', empty: 'Неактивных потоков пока нет' },
  draft: { label: 'Черновики', statusLabel: 'Черновик', empty: 'Черновиков пока нет' },
  archive: { label: 'Архив', statusLabel: 'В архиве', empty: 'Архив пуст' },
} as const
export type FlowListTab = keyof typeof flowListTabs
export const flowListTabKeys = Object.keys(flowListTabs) as FlowListTab[]

export const flowSources = ['Яндекс Директ', 'Авито', 'SEO-сайты', 'Таргет', 'Карты', 'Маркетплейсы'] as const
const [direct, avito, seo, target, maps, marketplace] = flowSources

export function supportsFlowSnippet(source: string) {
  return source === direct || source === seo || source === target
}

type FlowScenario = 'Компания' | 'Частный мастер'
type PhoneTool = 'Номер системы' | 'Свой номер' | 'Коллтрекинг Яндекса'
type FlowSignal = 'quiet' | 'phone' | 'risk' | 'reserved' | 'expired'

export type PostbackProfile = { legacy?: 'separate' | 'merged'; id: string; name: string; enabled: boolean; events: string[]; config: Postback; example?: PostbackExample; history?: PostbackDelivery[] }

export type PhoneLine = {
  number: string
  method: 'system' | 'uri' | 'trunk' | 'sip'
  date: string
  server?: string
  port?: string
  transport?: string
  authName?: string
  providerAddresses?: string
  login?: string
  expires?: number
  waitingForSetup?: boolean
  outage?: { since: number; reason: string }
}

function phoneFailure(message: string, status: string, hint: string) {
  return {reason: message + '. ' + hint, status, hint}
}

export const phoneFailures = {
  'Нет связи': phoneFailure('Звонок не дошёл до Fixly', 'Звонки не поступают', 'Проверьте переадресацию у оператора'),
  'Нет АОН': phoneFailure('Провайдер не передаёт номер клиента', 'Номер звонящего не передаётся', 'Включите передачу АОН у оператора'),
  'Ошибка авторизации': phoneFailure('Провайдер отклонил подключение', 'Авторизация не проходит', 'Проверьте логин и пароль'),
}

export type FlowConnection = {
  lines?: PhoneLine[]
  reservationExpired?: boolean
  expiredStaticLine?: PhoneLine
  dynamic?: boolean
  postbackProfiles?: PostbackProfile[]
  snippetSite?: string
  snippetVerified?: boolean
  snippetVisits?: {
    first: number
    last: number
    domains: string[]
    outcomes: {at: number; leads: number; spam: number}[]
  }
  postbackHistory?: PostbackDelivery[]
  postbackEvents?: string[]
  postbackMethod?: string
  postbackFields?: Record<string, string>
  postbackConfig?: Postback
  postbackExample?: PostbackExample
  postbackOverrides?: Record<string, Postback>
  postbackOverridesEnabled?: boolean
  postbackInactiveStatuses?: string[]
  apiDisconnected?: boolean
  apiMap?: Record<string, string>
  testFields?: Record<string, string>
  customFields?: { source: string; name: string }[]
  customFieldsEnabled?: boolean
  visitorMap?: Record<string, string>
  visitorDataEnabled?: boolean
  marks?: string[]
  avitoPreferred?: string
  avitoAccount?: string
  avitoCallsAllowed?: boolean
  avitoAds?: string[]
  avitoAll?: boolean
  comment?: string
  customName?: boolean
  avitoConnected?: boolean
  counterAccessExpired?: boolean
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
  demoStatistics?: boolean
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

export function getFlowListTab(flow: Flow): FlowListTab {
  return flow.status === 'draft' && flow.basicsComplete ? 'unfinished' : flow.status
}

export const signalLabels: Record<FlowSignal, string> = {
  quiet: 'Нет заявок',
  phone: 'Номер не прошёл проверку',
  risk: 'Риск отключения номера',
  reserved: 'Бронь скоро истечёт',
  expired: 'Бронь истекла',
}

export const snippetSilenceLimit = 3 * 24 * 60 * 60 * 1000

export function isFlowSnippetMissing(connection?: FlowConnection, now = Date.now()) {
  return Boolean(connection?.snippetVisits && now - connection.snippetVisits.last >= snippetSilenceLimit)
}

export function recordDemoSnippetVisit(connection: FlowConnection, additionalSite = false, verifiedDomain?: string): Partial<FlowConnection> {
  const now = Date.now()
  const previous = connection.snippetVisits
  const domains = previous?.domains ?? (connection.snippetSite ? [connection.snippetSite] : [])
  let domain = verifiedDomain ?? domains[0] ?? 'example.com'
  if (additionalSite && !verifiedDomain) {
    domain = 'landing.example.com'
    for (let index = 2; domains.includes(domain); index++) domain = `landing-${index}.example.com`
  }
  return {snippetVerified:true, snippetVisits:{
    first: previous?.first ?? now, last: now,
    domains: [...new Set([...domains, domain])],
    outcomes: previous?.outcomes ?? [],
  }}
}

export function isFlowSnippetConnected(connection?: FlowConnection) {
  if (isFlowSnippetMissing(connection)) return false
  return connection?.snippetVerified ?? Boolean(connection?.snippetSite)
}

export const ownNumbers = ['+7 (495) 120-45-68', '+7 (383) 209-77-16']

export function phoneDigits(number: string) {
  return number.replace(/\D/g, '').replace(/^8/, '7')
}

export function normalizeStoredFlow(flow: Flow): Flow {
  const connection = flow.connection
  if (getFlowListTab(flow) === 'draft') {
    return {
      ...flow, signals: undefined, phones: undefined, phoneTool: undefined, connectedTool: undefined,
      draftProgress: 'Основные данные',
      // В старых черновиках «Дератизация» сохранена без проекта и уже отсутствует в списке доступных офферов.
      project: flow.project || (flow.offer === rats ? 'ДЕЗ' : undefined),
      connection: connection && {
        ...connection, lines: undefined, phoneChecked: undefined, dynamic: undefined,
        reservedUntil: undefined, reservationExpired: undefined, expiredStaticLine: undefined,
      },
    }
  }
  const expired = connection?.expiredStaticLine
  return {
    ...flow,
    phones: flow.phones?.map(formatStoredPhone),
    connection: connection && {
      ...connection,
      lines: connection.lines?.map(line => ({...line, number: formatStoredPhone(line.number)})),
      expiredStaticLine: expired && {...expired, number: formatStoredPhone(expired.number)},
    },
  }
}

export function occupiedNumbers(flows: Flow[], flowId: string, editing?: string) {
  const taken = new Map<string, Flow>()
  const now = Date.now()
  for (const flow of flows) {
    for (const line of phoneLines(flow)) {
      if (flow.id === flowId && line.number === editing) continue
      if (line.expires && line.expires <= now) continue
      taken.set(phoneDigits(line.number), flow)
    }
  }
  return taken
}

export function workingLine(line: PhoneLine) {
  return !line.waitingForSetup && !line.outage && (!line.expires || line.expires > Date.now())
}

export function phoneLines(flow: Flow): PhoneLine[] {
  if (getFlowListTab(flow) === 'draft') return []
  return flow.connection?.lines ?? (flow.phones ?? []).map(number => ({
    number, date: flow.date, method: flow.phoneTool === 'Свой номер' ? 'uri' : 'system',
    expires: flow.status === 'draft' ? flow.connection?.reservedUntil : undefined,
  }))
}

export function phoneAtRisk(flow: Flow) {
  return phoneLines(flow).find(line => line.method !== 'system' && line.outage)
}

export function needsPhoneAttention(flow: Flow) {
  return flow.status === 'active' && flow.source !== avito && Boolean(
    flow.signals?.includes('phone') || phoneLines(flow).some(line => line.outage || line.waitingForSetup)
  )
}

export function flowSignals(flow: Flow): readonly FlowSignal[] {
  if (getFlowListTab(flow) === 'draft') return []
  const saved = flow.signals ?? []
  if (flow.status !== 'active') return saved
  const signals = saved.filter(signal => signal !== 'risk')
  return phoneAtRisk(flow) ? [...signals, 'risk'] : signals
}

export function dynamicPhone(flow: Flow) {
  return flow.connection?.dynamic ?? (flow.phoneTool === 'Коллтрекинг Яндекса')
}

export function hasStaticPhoneCard(flow: Flow, lines: PhoneLine[]) {
  return !dynamicPhone(flow) && lines.length === 1 &&
    (workingLine(lines[0]) || Boolean(lines[0].outage))
}

export function missingPhoneSnippet(flow: Flow) {
  return dynamicPhone(flow) && phoneLines(flow).length > 0 &&
    (!supportsFlowSnippet(flow.source) || !isFlowSnippetConnected(flow.connection))
}

export function connectedChannels(flow: Flow) {
  const c = flow.connection
  const hook = flow.source === avito
    ? Boolean(c?.avitoConnected && c.avitoAds?.length)
    : Boolean(c?.channelChecked && !c.apiDisconnected)
  const phone = Boolean(c?.phoneChecked && (!c.lines || c.lines.some(workingLine)) && !missingPhoneSnippet(flow))
  return {hook, phone}
}

export function withPhoneLines(flow: Flow, lines: PhoneLine[], dynamic: boolean): Flow {
  const hasSystem = lines.some(line => line.method === 'system')
  const updated: Flow = {
    ...flow, phones: lines.map(line => line.number),
    signals:flow.signals?.filter(signal => signal !== 'phone' || lines.some(line => line.outage || line.waitingForSetup)),
    phoneTool: !lines.length ? undefined : hasSystem ? 'Номер системы' : 'Свой номер',
    connection: {...flow.connection, lines, reservationExpired:false, expiredStaticLine:undefined, dynamic: dynamic && lines.length > 0,
      phoneChecked: lines.some(workingLine), reservedUntil: undefined},
  }
  if (flow.status === 'active') updated.connectedTool = channelLabel(updated)
  return updated
}

export function releaseExpiredLines(flow: Flow, now: number) {
  if (flow.status !== 'draft' || !flow.connection?.lines) return flow
  const remaining = flow.connection.lines.filter(line => !line.expires || line.expires > now)
  if (remaining.length === flow.connection.lines.length) return flow
  const updated = withPhoneLines(flow, remaining, dynamicPhone(flow))
  const expiredStaticLine = !dynamicPhone(flow) && flow.connection.lines.length === 1
    ? flow.connection.lines[0] : undefined
  return {...updated, connection:{...updated.connection, reservationExpired:true, expiredStaticLine}}
}

function displayedChannels(flow: Flow) {
  const {hook, phone} = connectedChannels(flow)
  return {hook, phone: phone || (flow.status === 'active' && Boolean(phoneAtRisk(flow)))}
}

function channelLabel(flow: Flow) {
  const {hook, phone} = displayedChannels(flow)
  if (flow.source === avito) return [hook && 'Чаты Авито', phone && 'Телефония'].filter(Boolean).join(' и ') || 'Не подключены'
  if (hook && phone) return 'Вебхук и телефония'
  return hook ? 'Вебхук' : phone ? 'Телефония' : 'Не подключены'
}

export function canActivateFlow(flow: Flow) {
  const {hook, phone} = connectedChannels(flow)
  return (hook || phone) && !missingPhoneSnippet(flow)
}

export function activateFlow(entry: Flow): Flow {
  const flow = releaseExpiredLines(entry, Date.now())
  if (!canActivateFlow(flow)) return flow
  const lines = flow.connection?.lines?.map(line => ({...line, expires: undefined}))
  return {...flow, status: 'active', demoStatistics: false, draftProgress: undefined, connectedTool: channelLabel(flow),
    connection: {...flow.connection, lines, reservedUntil: undefined}}
}

export function flowTools(flow: Flow) {
  if (getFlowListTab(flow) === 'draft') return 'Не подключён'
  if (flow.source === avito && (flow.basicsComplete || flow.connection?.avitoAds)) {
    return [channelLabel(flow), flow.connection?.postbacks && 'Постбэки'].filter(Boolean).join(', ')
  }
  if ((flow.basicsComplete && flow.status === 'draft' || flow.status === 'active' && flow.connection) && flow.source !== avito) {
    const c = flow.connection
    const {hook, phone} = displayedChannels(flow)
    return [hook && 'Вебхук', phone && 'Телефония', supportsFlowSnippet(flow.source) && isFlowSnippetConnected(c) && 'JS-сниппет',
      c?.counter && !c.counterAccessExpired && 'Яндекс Метрика', c?.postbacks && 'Постбэки'].filter(Boolean).join(', ') || 'Не подключены'
  }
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

const demoPostbackRows: Postback['rows'] = [
  {name:'subid',source:'subid'}, {name:'status',source:'status'}, {name:'payout',source:'payout'},
]

const sampleVisit = Date.now()
const day = 86_400_000
const riskDemoLine: PhoneLine = {
  number: '+7 (383) 312-44-90', method: 'uri', date: '2026-09-18',
  outage: {since: sampleVisit - 5 * 60_000, reason: phoneFailures['Нет АОН'].reason},
}

// Older active examples stored the phone list and implied an API channel without a setup record.
export function loadActiveChannels(flow: Flow, refreshRiskDemo = false): Flow {
  if (flow.status !== 'active' || flow.source === avito) return flow
  if (refreshRiskDemo && flow.id === '1072' && flow.source === maps) {
    flow = {...flow, phoneTool:'Свой номер', phones:[riskDemoLine.number],
      signals:flow.signals?.filter(signal => signal !== 'risk' && signal !== 'phone'),
      connection:{...flow.connection, dynamic:false, lines:[riskDemoLine]}}
  }
  const c = flow.connection ?? {}
  const legacyDemo = !flow.basicsComplete && demoFlowIds.has(flow.id)
  const hook = c.channelChecked ?? (!c.apiDisconnected && (legacyDemo || Boolean(c.apiMap || c.phoneField || c.received)))
  const lines = phoneLines(flow).map(line =>
    !c.lines && flow.signals?.includes('phone') && line.method !== 'system' ? {...line, waitingForSetup:true} : line)
  return {...flow, connection:{
    ...c, lines, channelChecked:hook, phoneChecked:lines.some(workingLine),
    ...(hook && legacyDemo && !c.apiMap && !c.testFields && !c.phoneField ? {
      apiMap:{phone:'phone', name:'name', city:'city', click:'yclid'},
      testFields:{phone:'+7 (916) 442-18-90', name:'Иван', city:'Москва', yclid:'482915003', sub_id:'banner_42'},
      received:true,
    } : {}),
  }}
}

const verificationFlows: Flow[] = [
  { id: '1042', name: 'Директ · стиралки', offer: washer, source: direct, date: '2026-08-12', status: 'active', scenario: company },
  { id: '1047', name: 'Таргет · холодильники', offer: fridge, source: target, date: '2026-08-19', status: 'active', scenario: privateMaster, phoneTool: 'Коллтрекинг Яндекса', phones: ['+7 (812) 407-18-22', '+7 (812) 407-18-23'],
    connection:{counter:'Сайт услуг · 84210650',snippetVerified:true,snippetVisits:{first:sampleVisit - 14 * day,last:sampleVisit,domains:['remont.example.com'],outcomes:[{at:sampleVisit - day,leads:15,spam:2}]}} },
  { id: '1060', name: 'Авито · стиралки', offer: washer, source: avito, date: '2026-09-03', status: 'active', scenario: privateMaster,
    phoneTool:'Свой номер', phones:['+7 (383) 209-77-15'],
    connection:{avitoAccount:'482915', avitoConnected:true, avitoCallsAllowed:true, avitoAds:['482915001','482915006','482915011'], phoneChecked:true} },
  { id: '1063', name: 'SEO · ноутбуки', offer: 'Ремонт ноутбуков', source: seo, date: '2026-09-10', status: 'active', scenario: company,
    connection:{postbacks:true,postbackUrl:'https://tracker.example.ru/postback?subid={click_id}&status={status}&payout={payout}',
      postbackEvents:['Подтверждён','Отклонён'],
      postbackOverrides:{'Отклонён':{url:'https://crm.example.ru/rejected?lead={lead_id}',method:'GET',codes:{},rows:[]}},
      postbackHistory:[{time:sampleVisit - 60000, lead:'44166529', kind:'form', event:'Подтверждён',
        result:'Доставлен', attempts:1, reply:'200 OK', method:'GET', body:'',
        url:'https://tracker.example.ru/postback?subid=482915003&status=' + encodeURIComponent('Подтверждён') + '&payout=1450',
        params:[['subid','482915003'],['status','Подтверждён'],['payout','1450']]}],
      snippetVerified:true, snippetVisits:{first:sampleVisit - 32 * day, last:sampleVisit, domains:['service.example.com', 'remont.example.com'],
      outcomes:[{at:sampleVisit - 31 * day, leads:16, spam:1}, {at:sampleVisit - day, leads:42, spam:6}]}} },
  { id: '1072', name: '2GIS · дератизация', offer: rats, source: maps, date: '2026-09-18', status: 'active', scenario: company, phoneTool: 'Свой номер', phones: [riskDemoLine.number], connection:{lines:[riskDemoLine]} },
  { id: '1075', name: 'Профи · дезинсекция', offer: insects, source: marketplace, date: '2026-09-22', status: 'active', scenario: company, phoneTool: 'Номер системы', phones: ['+7 (495) 788-02-31'], signals: ['quiet'] },
  { id:'1062', name:'Авито · подбор объявлений', offer:washer, source:avito, date:'2026-12-23',
    status:'draft', basicsComplete:true, scenario:company,
    connection:{avitoPreferred:'482915', avitoAds:[]} },
  { id:'1093', name:'SEO · ремонт стиральных машин', offer:washer, source:seo, date:'2026-10-06', status:'draft', basicsComplete:true, scenario:company },
  { id:'1094', name:'Таргет · дезинсекция', offer:insects, source:target, date:'2026-10-06', status:'draft', basicsComplete:true, scenario:privateMaster },
  { id:'1095', name:'Карты · ремонт стиральных машин', offer:washer, source:maps, date:'2026-10-06', status:'draft', basicsComplete:true, scenario:company },
  { id:'1096', name:'Маркетплейсы · дератизация', offer:rats, source:marketplace, date:'2026-10-06', status:'draft', basicsComplete:true, scenario:company },
  {
    id:'1082', name:'Директ · профили постбэков', offer:washer, source:direct, date:'2026-10-04',
    status:'draft', basicsComplete:true, scenario:company,
    connection:{
      postbacks:true,
      postbackProfiles:[
        {id:'keitaro', name:'Keitaro', enabled:true, events:['Подтверждён','Отклонён'],
          config:{method:'POST',url:'https://keitaro.example.ru/postback',rows:demoPostbackRows,codes:{}}},
        {id:'crm', name:'CRM · новые заявки', enabled:true, events:['В обработке'],
          config:{method:'GET',url:'https://crm.example.ru/webhooks/fixly',rows:demoPostbackRows,codes:{}}},
        {id:'visits', name:'Визиты · аналитика', enabled:false, events:['Визит назначен'],
          config:{method:'POST',url:'https://analytics.example.ru/leads',rows:demoPostbackRows,codes:{}}},
      ],
    },
  },
]

export const demoFlows: Flow[] = [
  ...verificationFlows,
  { id: '1080', name: 'Директ · дератизация СПб', project: 'ДЕЗ', offer: rats, source: direct, date: '2026-10-01', status: 'draft', scenario: company, draftProgress: 'Основные данные' },
  { id: '1083', name: 'Директ · посудомойки Москва', offer: dishwasher, source: direct, date: '2026-10-06', status: 'draft', scenario: company, draftProgress: 'Основные данные' },
  { id: '1084', name: 'Карты · стиралки СПб', offer: washer, source: maps, date: '2026-10-06', status: 'draft', scenario: privateMaster, draftProgress: 'Основные данные' },
  { id: '1081', name: 'SEO · холодильники', offer: fridge, source: seo, date: '2026-10-04', status: 'draft', scenario: privateMaster, draftProgress: 'Основные данные' },
  { id: '1031', name: 'Авито · стиралки (весна)', offer: washer, source: avito, date: '2026-03-14', status: 'archive', scenario: privateMaster, phoneTool: 'Свой номер', phones: ['+7 (495) 600-11-02'] },
]
export const demoFlowIds = new Set(demoFlows.map(({ id }) => id))

export function replaceVerificationFlows(saved: Flow[]): Flow[] {
  const preserved = saved.filter(flow => {
    const tab = getFlowListTab(flow)
    return tab === 'draft' || tab === 'archive'
  })
  const preservedIds = new Set(preserved.map(flow => flow.id))
  let replacementId = Number(nextFlowId([...preserved, ...verificationFlows]))
  const replacements = verificationFlows.map(flow => preservedIds.has(flow.id)
    ? {...loadActiveChannels(flow), id:String(replacementId++)}
    : flow)
  return [...replacements, ...preserved]
}


export const flowActionLabels = { duplicate: 'Дублировать', archive: 'Архивировать', restore: 'Из архива', delete: 'Удалить' } as const
export type FlowAction = keyof typeof flowActionLabels

const lastDeletedFlowIdStorage = 'fixly-preview-last-deleted-flow-id'

export function rememberDeletedFlowIds(ids: readonly string[]) {
  const lastId = Math.max(Number(sessionStorage.getItem(lastDeletedFlowIdStorage)), ...ids.map(Number))
  sessionStorage.setItem(lastDeletedFlowIdStorage, String(lastId))
}

export function nextFlowId(flows: readonly Flow[]) {
  return String(Math.max(1084, Number(sessionStorage.getItem(lastDeletedFlowIdStorage)), ...flows.map(({ id }) => Number(id))) + 1)
}

export function canArchiveFlow(flow: Flow): flow is Flow & ({status: 'active'} | {status: 'draft'; basicsComplete?: false}) {
  return flow.status !== 'archive' && getFlowListTab(flow) !== 'unfinished'
}

export function canDeleteFlow(flow: Flow) {
  return flow.status === 'draft' || flow.status === 'archive'
}

export function applyFlowAction(flows: Flow[], action: FlowAction, ids: readonly string[]): Flow[] {
  if (action === 'delete') {
    return flows.filter((flow) => !ids.includes(flow.id) || !canDeleteFlow(flow))
  }

  if (action === 'duplicate') {
    const firstId = Number(nextFlowId(flows))
    const date = today()
    const copies = flows.filter(({ id }) => ids.includes(id)).map((flow, index): Flow => ({
      ...flow, id: String(firstId + index), name: `${flow.name} (копия)`, date, status: 'draft',
      basicsComplete: flow.status === 'active' || flow.basicsComplete,
      connectedTool: undefined, phoneTool: undefined,
      connection: { comment: flow.connection?.comment, customName: true, ...(flow.status === 'active' ? {} : {
        postbacks: flow.connection?.postbacks, postbackUrl: flow.connection?.postbackUrl, postbackProfiles: flow.connection?.postbackProfiles,
      }) },
      phones: [], signals: [], archivedFrom: undefined, draftProgress: flow.draftProgress,
    }))
    return [...flows, ...copies]
  }

  return flows.map((flow): Flow => {
    if (!ids.includes(flow.id)) return flow
    if (action === 'archive' && canArchiveFlow(flow)) return { ...flow, status: 'archive', archivedFrom: flow.status }
    if (action === 'restore' && flow.status === 'archive') return { ...flow, status: flow.archivedFrom ?? 'active', archivedFrom: undefined }
    return flow
  })
}
