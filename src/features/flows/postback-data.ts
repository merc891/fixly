import { isFlowSnippetConnected, supportsFlowSnippet, type Flow, type FlowConnection } from './flows-data'

export const postbackSteps = ['Укажите адрес и выберите статусы', 'Свяжите поля Fixly с параметрами трекера', 'Проверьте запрос']
export const statuses = ['В обработке', 'Визит назначен', 'Подтверждён', 'Отклонён']
export const sampleUrl = 'https://keitaro.example.ru/postback?subid={subid}&status={status}&payout={payout}&token=k9f2a8c'

// These IDs and lead examples belong to the preview, not to a production API.
export const sampleIds: Record<string, string> = {'В обработке':'1', 'Визит назначен':'2', 'Подтверждён':'5', 'Отклонён':'6'}
export type PostbackExample = {kind: 'form' | 'call'; event: string}
export type Mapping = { source: string; name: string; literal?: string; original?: string }
export type Postback = {
  url: string
  method: 'GET' | 'POST'
  rows: Mapping[]
  codes: Record<string, string>
  codesEnabled?: boolean
}
export function inactivePostbackStatuses(connection: FlowConnection) {
  return connection.postbackInactiveStatuses ??
    (connection.postbackOverridesEnabled === false ? Object.keys(connection.postbackOverrides ?? {}) : [])
}

export type Source = {
  key: string
  name: string
  label: string
  form: string
  call?: string
  group: 'Данные лида' | 'Поля формы' | 'Метки перехода'
  coverage?: number
  aliases?: string[]
  needsSnippet?: boolean
}

export function sourcesFor(flow: Flow): Source[] {
  const c = flow.connection ?? {}
  const sample = (field: string, fallback: string) => c.testFields?.[c.apiMap?.[field] ?? field] || fallback
  const lead = (name: string, label: string, form: string, call = form, coverage = 100): Source =>
    ({key:name, name, label, form, call, group:'Данные лида', coverage})
  const fields: Source[] = [
    {...lead('subid', 'ID клика', sample('click', '482915003'), '719830024'), aliases:['click_id', 'click', 'sub_id']},
    lead('status', 'Статус', 'Подтверждён'),
    lead('payout', 'Выплата', '1450', '1200'),
    lead('lead_id', 'ID лида', '44166529', '44166530'),
    lead('status_id', 'ID статуса', '5'),
    lead('city', 'Город', sample('city', 'Москва'), 'Казань'),
    lead('name', 'Имя клиента', sample('name', 'Иван'), 'Анна'),
    lead('phone', 'Телефон клиента', '7916*****90', '7927*****21'),
    lead('type', 'Тип лида', flow.source === 'Авито' ? 'chat' : 'form', 'call'),
    lead('flow_id', 'ID потока', flow.id),
    lead('reject', 'Причина отказа', 'Повторная заявка', 'Ошибочный номер', 1),
  ]
  if (c.channelChecked && !c.apiDisconnected && c.customFieldsEnabled !== false) {
    for (const {source, name} of c.customFields ?? []) {
      fields.push({key:'form:' + name, name, aliases:[source], label:source + ' · форма',
        form: c.testFields?.[source] ?? '', group:'Поля формы'})
    }
  }
  if (supportsFlowSnippet(flow.source)) {
    for (const [name, form, call, coverage] of [
      ['utm_source','yandex','vk',83], ['utm_medium','cpc','cpc',67], ['utm_campaign','remont','service',67],
      ['utm_content','ad_128','ad_729',40], ['yclid','482915003','719830024',61],
    ] as const) {
      fields.push({key:'tag:' + name, name, label:name, form, call, group:'Метки перехода', coverage,
        needsSnippet:!isFlowSnippetConnected(c)})
    }
  }
  return fields
}

export function parseAddress(input: string, sources: Source[]) {
  if (!/^https?:\/\//i.test(input) || !URL.canParse(input)) return
  const address = new URL(input)
  if (address.username || address.password || address.hash || /[{}\s]/.test(input.split('?')[0])) return
  const rows: Mapping[] = []
  for (const [name, value] of address.searchParams) {
    if (value && !/[{}]/.test(value)) {
      rows.push({source:'literal', name, literal:value})
      continue
    }
    const token = (value ? value.match(/^\{([^{}]+)\}$/)?.[1] : name)?.toLowerCase()
    const matches = sources.filter(item => item.name.toLowerCase() === token || item.aliases?.some(alias => alias.toLowerCase() === token))
    // Never guess between a webhook key and a standard field with the same name.
    rows.push({source:matches.length === 1 ? matches[0].key : '', name, original:value || name})
  }
  address.search = ''
  return {url:address.href, rows}
}

export function initialPostback(c: FlowConnection, sources: Source[]): Postback {
  if (c.postbackConfig) return c.postbackConfig
  const url = c.postbackUrl ?? ''
  const parsed = parseAddress(url, sources)
  const legacy = Object.entries(c.postbackFields ?? {}).filter(([,label]) => label !== 'Не передавать')
  const rows = legacy.map(([name, label]) => {
    const source = sources.find(item => item.label === label || item.key === 'form:' + label.replace(/^Метка · /, ''))
    return {name, source:source?.key ?? (label === 'ID заявки' ? 'lead_id' : ''), original:label}
  })
  return {
    url:parsed?.url ?? url, method:c.postbackMethod === 'POST' ? 'POST' : 'GET', codes:{},
    rows:parsed?.rows.length ? parsed.rows : rows.length ? rows : ['subid','status','payout'].map(name => ({name, source:name})),
  }
}

export function mappingErrors(row: Mapping, rows: Mapping[], sources: Source[]) {
  const source = row.source === 'literal'
    ? !row.literal?.trim() ? 'Введите постоянное значение' : /[{}]/.test(row.literal) ? 'Укажите только текст без переменных' : ''
    : !sources.some(item => item.key === row.source) ? 'Выберите, что сюда отправлять' : ''
  const name = !row.name ? 'Укажите название параметра' :
    !/^[\p{L}\p{N}_.[\]-]+$/u.test(row.name) ? 'Введите только название, например subid' :
    rows.some(other => other !== row && other.name === row.name) ? 'Название уже используется' : ''
  return {source, name}
}

export function valueFor(config: Postback, row: Mapping, sources: Source[], event: string, kind: 'form' | 'call') {
  if (row.source === 'literal') return row.literal
  if (row.source === 'status') return config.codesEnabled === false ? event : config.codes[event] ?? event
  if (row.source === 'status_id') return sampleIds[event]
  if (row.source === 'payout' && event !== 'Подтверждён') return '0'
  if (row.source === 'reject' && event !== 'Отклонён') return
  return sources.find(item => item.key === row.source)?.[kind]
}

export function exampleRequest(config: Postback, sources: Source[], event: string, kind: 'form' | 'call') {
  const params = new URLSearchParams()
  for (const row of config.rows) {
    const value = valueFor(config, row, sources, event, kind)
    if (value !== undefined && value !== '') params.append(row.name, value)
  }
  const query = params.toString()
  const url = config.url + (query && config.method === 'GET' ? '?' + query : '')
  const body = config.method === 'POST' ? query : ''
  return {url, body, params, text:config.method + ' ' + url + (body ? '\n\n' + body : '')}
}

export type PostbackDelivery = {
  time: number
  lead: string
  kind: 'form' | 'call'
  event: string
  result: 'Доставлен' | 'Повторим' | 'Ошибка' | 'Не отправлен'
  attempts: number
  reply: string
  method: Postback['method']
  url: string
  body: string
  params: [string, string][]
}

export function recentDeliveries(entries: PostbackDelivery[], now = Date.now()) {
  const cutoff = now - 7 * 24 * 60 * 60 * 1000
  return entries.filter(entry => entry.time >= cutoff && entry.time <= now)
    .sort((a,b) => b.time - a.time).slice(0, 50)
}

// Snapshot the demo requests once, so editing a rule never rewrites past deliveries.
export function demoDeliveries(main: Postback, events: string[], overrides: Record<string, Postback>, sources: Source[]): PostbackDelivery[] {
  const now = Date.now()
  const routes = [...events, ...Object.keys(overrides)]
  const examples = [
    {minutes:1, kind:'form', result:'Доставлен', attempts:1, reply:'200 OK'},
    {minutes:8, kind:'call', result:'Ошибка', attempts:2, reply:'Трекер не ответил за 5 секунд. Fixly повторит запрос'},
    {minutes:85, kind:'form', result:'Ошибка', attempts:1, reply:'400 Bad Request · Трекер отклонил параметры запроса'},
    {minutes:1520, kind:'call', result:'Не отправлен', attempts:0, reply:'Отправка была приостановлена. Запрос не ушёл в трекер'},
  ] as const
  return examples.map(({minutes, ...sample}, index) => {
    const event = routes[index % routes.length]
    const config = overrides[event] ?? main
    const lead = String(44166529 + index)
    const fields = sources.map(field => field.key === 'lead_id' ? {...field, form:lead, call:lead} : field)
    const {url, body, params} = exampleRequest(config, fields, event, sample.kind)
    const outcome = params.size ? sample : {kind:sample.kind, result:'Не отправлен' as const, attempts:0, reply:'У лида нет значений для выбранных параметров'}
    return {...outcome, time:now - minutes * 60000, lead, event, method:config.method, url, body, params:[...params]}
  })
}
