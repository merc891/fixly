import { useLayoutEffect, useRef, useState, type MouseEventHandler } from 'react'
import type { FlowSetupVariant } from '@/features/dashboard/dashboard-sections'
import { PostbackFieldsNavigation } from './postback-fields-navigation'
import { SetupOptions } from './setup-options'
import { FlowReminderDialog } from './flow-reminder-dialog'
import { FlowConnectionSetup, OptionalFlowTools, optionalToolConnected, type OptionalTool } from './flow-connections'
import { Archive, Copy, Pencil } from 'lucide-react'
import criticalArt from '../../../assets/events/notifCrit.png'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { ArrowButton } from '@/components/ui/arrow-button'
import { BackLink } from '@/components/ui/back-link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Accordion, AccordionContent } from '@/components/ui/accordion'
import { Dialog, DialogTrigger, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { Field, FieldError } from '@/components/ui/field'
import { FieldHint } from '@/components/ui/field-hint'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Link } from '@/components/ui/link'
import { KeyValueTable } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Toaster, useToast } from '@/components/ui/toast'
import { DashboardMetricCard, DashboardMetricCards } from '@/features/dashboard/dashboard-metric-card'
import { rangeLabel, formatNumber, rubles } from '@/features/dashboard/dashboard-data'
import { DetailPanel } from '@/features/offers/offer-detail-panel'
import { buildReport, getReportRange, quickPeriods, type ChartMetric, type ReportPeriod } from '@/features/statistics/statistics-data'
import { PeriodControl } from '@/features/statistics/statistics-controls'
import { StatisticsDynamics } from '@/features/statistics/statistics-dynamics'
import { sitePath } from '@/lib/site-path'
import { FlowParametersPanel } from './flow-parameters'
import { flowStatisticsRecords, hasFlowStatistics } from './flow-statistics'
import { activateFlow, canActivateFlow, missingPhoneSnippet, connectedChannels, applyFlowAction, flowLink, flowListTabs, getFlowListTab, flowSignals, phoneAtRisk, signalLabels, supportsFlowSnippet, isFlowSnippetConnected, isFlowSnippetMissing, needsPhoneAttention, type Flow, type FlowAction } from './flows-data'
import '@/styles/statistics.css'
import '@/styles/flow-detail.css'

function FlowSignalNotice({ flow, signal, onNavigate }: {
  flow: Flow
  signal: Exclude<NonNullable<Flow['signals']>[number], 'quiet'>
  onNavigate: MouseEventHandler<HTMLAnchorElement>
}) {
  const affected = signal === 'risk' ? phoneAtRisk(flow) : undefined
  const href: `/${string}` = flow.status === 'active' ? `/preview/flows/${flow.id}?tool=phone` : '/preview/telephony'
  return (
    <Alert className="flow-detail-signal">
      <span className="flow-detail-signal-art grid size-(--size-40) place-items-center rounded-full bg-card">
        <img src={criticalArt} alt="" width={40} height={40} />
      </span>
      <AlertTitle className="[font:var(--type-14-semibold)]">
        <Link href={sitePath(href)} onClick={onNavigate}>{signalLabels[signal]}</Link>
      </AlertTitle>
      <AlertDescription className="flow-detail-signal-content mt-(--space-4)">
        {affected?.outage ? `${affected.number} · ${affected.outage.reason}`
          : signal === 'phone' ? 'Проверьте подключение номера, звонки могут не доходить'
          : 'Проверьте трафик и закрепление номера в телефонии'}
      </AlertDescription>
    </Alert>
  )
}

type Props = {
  setupVariant?: FlowSetupVariant
  snippetSettings?: boolean
  phoneSettings?: boolean
  initialTab?: 'additional' | 'parameters' | 'connection' | 'statistics'
  initialParametersEdit?: boolean
  onEndParametersEdit?: () => void
  flow: Flow; flows: Flow[]; listHref: string; onNavigate: MouseEventHandler<HTMLAnchorElement>
  onEdit: (trigger: HTMLElement) => void; onSave: (flow: Flow) => void; onAction: (flows: Flow[]) => void
}
const exampleFields = { phone: '+79000000011', name: 'Тест Настройка', city: 'Санкт-Петербург', comment: 'Тестовая заявка', yclid: '16891234567890123456' }
const eventLabels = 'Новый лид, визит назначен, подтверждено, отклонено, треш'

export function FlowDetail(props: Props) {
  return <Toaster><FlowDetailContent {...props} /></Toaster>
}

function FlowDetailContent({ setupVariant, initialTab, initialParametersEdit, onEndParametersEdit, snippetSettings, phoneSettings, flow, flows, listHref, onNavigate, onEdit, onSave, onAction }: Props) {
  const receivedFields = flow.connection?.testFields ?? exampleFields
  const toast = useToast()
  const [editingConnection, setEditingConnection] = useState({hook:false, phone:false})
  const active = flow.status === 'active'
  const archived = flow.status === 'archive'
  const overview = active || archived
  const showStatistics = hasFlowStatistics(flow)
  const avito = flow.source === 'Авито'
  const setup = flow.status === 'draft' && flow.basicsComplete
  const site = supportsFlowSnippet(flow.source)
  const [setupTab, setSetupTab] = useState<string>(
    phoneSettings ? 'connection' : snippetSettings && site ? 'additional' :
      initialTab === 'parameters' && !active ? 'parameters' : initialTab === 'additional' ? 'additional' : 'connection',
  )
  const directEntry = !snippetSettings && !phoneSettings && !initialTab && !initialParametersEdit
  const [openTool, setOpenTool] = useState<OptionalTool | null>(
    archived || (active && !snippetSettings) ? null : !site || (initialTab === 'additional' && !snippetSettings) ? 'postback' : 'snippet',
  )
  const [fieldsDestination, setFieldsDestination] = useState<1 | 3 | null>(null)
  const parametersSection = useRef<HTMLDivElement>(null)
  const connectionSection = useRef<HTMLDivElement>(null)
  const phoneSection = useRef<HTMLDivElement>(null)
  const snippetSection = useRef<HTMLDivElement>(null)
  const additionalSection = useRef<HTMLDivElement>(null)
  const needsProtection = active && site && !isFlowSnippetConnected(flow.connection)
  const phoneNeedsAttention = active && needsPhoneAttention(flow)
  const [reminder] = useState(() => {
    if (needsProtection && !snippetSettings && !phoneSettings && !initialParametersEdit) {
      return {kind:'snippet', restore:isFlowSnippetMissing(flow.connection)} as const
    }
    if (!directEntry) return null
    const line = phoneNeedsAttention && phoneAtRisk(flow)
    if (line) return {kind:'phone', line} as const
    if (active && flowSignals(flow).includes('quiet')) return {kind:'quiet'} as const
    return null
  })
  const [openChannel, setOpenChannel] = useState<'hook' | 'phone' | null>(
    archived ? null : phoneSettings ? (avito ? 'hook' : 'phone') : active ? null : 'hook',
  )
  const previousPlacement = useRef({needsProtection, phoneNeedsAttention})
  const scrollTarget = useRef(
    phoneSettings ? phoneSection : snippetSettings && site ? snippetSection :
    initialParametersEdit || initialTab === 'parameters' ? parametersSection :
    initialTab === 'connection' ? connectionSection : initialTab === 'additional' ? additionalSection : null
  )
  useLayoutEffect(() => {
    const previous = previousPlacement.current
    previousPlacement.current = {needsProtection, phoneNeedsAttention}
    if (!active) return
    if (previous.needsProtection !== needsProtection && openTool === 'snippet') scrollTarget.current ??= snippetSection
    if (previous.phoneNeedsAttention !== phoneNeedsAttention && openChannel === 'phone') scrollTarget.current ??= phoneSection
    if (!scrollTarget.current) return
    const target = scrollTarget.current
    function scrollWhenExpanded() {
      // Пока панель раскрывается, браузер ограничивает прокрутку прежней высотой страницы.
      const panel = target.current?.querySelector('.flow-setup-accordion > [data-slot="collapsible-content"]:not([inert])')
      if (panel?.hasAttribute('data-starting-style') || panel?.getAnimations().some(animation =>
        animation instanceof CSSTransition && animation.transitionProperty === 'height' && animation.playState === 'running'
      )) {
        frame = requestAnimationFrame(scrollWhenExpanded)
        return
      }
      scrollTarget.current = null
      target.current?.scrollIntoView({block:'start'})
    }
    let frame = requestAnimationFrame(scrollWhenExpanded)
    return () => cancelAnimationFrame(frame)
  })
  const connectionTab = useRef<HTMLButtonElement>(null)
  const additionalTab = useRef<HTMLButtonElement>(null)
  const tabBar = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const bar = tabBar.current
    const selected = bar?.querySelector('[role="tab"][aria-selected="true"]')
    if (!bar || !selected || bar.scrollWidth <= bar.clientWidth) return
    const bounds = bar.getBoundingClientRect()
    const tab = selected.getBoundingClientRect()
    if (tab.right > bounds.right) bar.scrollLeft += Math.ceil(tab.right - bounds.right)
    else if (tab.left < bounds.left) bar.scrollLeft -= Math.ceil(bounds.left - tab.left)
  }, [setupTab])
  const signals = archived ? [] : flowSignals(flow).filter(signal => signal !== 'quiet').filter(signal =>
    !phoneNeedsAttention || (signal !== 'risk' && signal !== 'phone')
  )
  const [signalsOpen, setSignalsOpen] = useState(false)
  const [period, setPeriod] = useState<ReportPeriod>('week')
  const [metric, setMetric] = useState<ChartMetric>('leads')
  const [pending, setPending] = useState<Exclude<FlowAction, 'delete'> | null>(null)
  const [map, setMap] = useState<Record<string, string>>(flow.connection?.apiMap ?? { phone: flow.connection?.phoneField ?? 'phone', name: 'name', city: 'city', click: 'yclid', comment: 'comment' })
  const [mapError, setMapError] = useState(false)
  const channels = connectedChannels(flow)
  const readyToConnect = canActivateFlow(flow)
  const statusLabel = flowListTabs[getFlowListTab(flow)].statusLabel
  const connected = !flow.connection?.apiDisconnected
  const range = getReportRange(period)
  const records = flowStatisticsRecords(flow)
  const report = buildReport(records, range, 'day', '', { key: 'key', direction: 1 }, false)
  const totals = report.total.totals
  const metrics = [
    { label: 'Начислено', value: rubles(totals.earned), details: [['В холде', rubles(totals.held)]] },
    { label: 'Лиды', value: formatNumber(totals.leads), details: [[avito ? 'Чаты' : 'Формы', formatNumber(totals.forms)], ['Звонки', formatNumber(totals.calls)]] },
    { label: 'Конверсии', value: formatNumber(totals.conversions), details: [['Подтверждение', totals.approval + '%']] },
    { label: 'Подтверждено', value: formatNumber(totals.confirmed), details: [['Отклонено', formatNumber(totals.rejected)], ['В обработке', formatNumber(totals.pending)]] },
  ]

  function openPhone() {
    setOpenChannel('phone')
    if (active) scrollTarget.current = phoneSection
    setSetupTab('connection')
    connectionTab.current?.focus()
  }

  function openSnippet() {
    if (active) scrollTarget.current = snippetSection
    setOpenTool('snippet')
    setSetupTab('additional')
    additionalTab.current?.focus()
  }

  function returnToPostback() {
    setFieldsDestination(null)
    if (active) scrollTarget.current = additionalSection
    setOpenTool('postback')
    setSetupTab('additional')
    additionalTab.current?.focus()
  }

  function updateConnection(changes: Partial<NonNullable<Flow['connection']>>) {
    onSave({ ...flow, connection: { ...flow.connection, ...changes } })
  }
  async function copy(value: string, success: string) {
    try { await navigator.clipboard.writeText(value); toast.add({ type: 'success', title: success, timeout: 5000 }) }
    catch { toast.add({ type: 'error', title: 'Не удалось скопировать', description: value }) }
  }
  function confirm() {
    if (!pending) return
    onAction(applyFlowAction(flows, pending, [flow.id]))
    toast.add({ type: 'success', title: pending === 'duplicate' ? 'Копия потока создана' : pending === 'archive' ? 'Поток архивирован' : 'Поток восстановлен' })
    setPending(null)
  }
  const confirmation = pending && {
    duplicate: ['Дублировать 1 поток?', 'Номер телефона в копии можно подключить при настройке', 'Дублировать'],
    archive: ['Архивировать 1 поток?', 'Поток перестанет принимать заявки. Его можно будет вернуть из архива', 'Архивировать'],
    restore: ['Вернуть поток из архива?', 'Поток вернётся к прежнему состоянию', 'Восстановить'],
  }[pending]

  const parameters = <FlowParametersPanel flow={flow} onNavigate={onNavigate} includeTools={!setup || !setupVariant}
    onSave={setup || active ? onSave : undefined} initialEditing={initialParametersEdit} onEndEdit={onEndParametersEdit} />

  const statistics = <div className="grid min-w-0 gap-(--space-24)">
    <Tabs className="flow-detail-toolbar" data-archived={archived || undefined} value={typeof period === 'string' ? period : 'custom'} onValueChange={(value) => { const preset = quickPeriods.find((key) => key === value); if (preset) setPeriod(preset) }}>
      {showStatistics && <div className="statistics-period-track">
        <PeriodControl value={period} isCustom={typeof period !== 'string'} onChange={setPeriod} />
      </div>}
      <div className="flow-detail-actions">
        {!overview && <IconButton variant="primary" className="flow-detail-mobile-action flow-detail-mobile-edit" aria-label="Редактировать" onClick={(event) => onEdit(event.currentTarget)}><Pencil data-fixly-icon="edit" data-icon-size="large" /></IconButton>}
        {archived && <Button onClick={() => setPending('restore')}>Восстановить</Button>}
        <IconButton aria-label="Дублировать" title="Дублировать" onClick={() => setPending('duplicate')}><Copy data-fixly-icon="copy" data-icon-size="large" /></IconButton>
        {active && <IconButton aria-label="Архивировать" title="Архивировать" onClick={() => setPending('archive')}>
          <Archive data-fixly-icon="archive" data-icon-size="large" />
        </IconButton>}
        {!overview && <Button className="flow-detail-action" onClick={(event) => onEdit(event.currentTarget)}>Редактировать</Button>}
      </div>
    </Tabs>
    {showStatistics && <section className="preview-analytics statistics-panel flow-detail-report" aria-label="Статистика потока">
      <section aria-labelledby="flow-funnel-title">
        <header className="dashboard-stat-heading statistics-funnel-heading"><h2 id="flow-funnel-title">Воронка</h2><span className="supporting-text">{rangeLabel(range, 'date')}</span></header>
        <DashboardMetricCards label="Показатели потока" labels={metrics.map((item) => item.label)} className="flow-detail-metrics">
          {metrics.map((item) => <DashboardMetricCard key={item.label} label={item.label} value={item.value} details={item.details.map(([label, value]) => [label, value] as const)} />)}
        </DashboardMetricCards>
      </section>
      <StatisticsDynamics records={records} range={range} metric={metric} onMetric={setMetric} />
      {active && <label className="supporting-text flex cursor-pointer items-center justify-self-end gap-(--space-8)">
        Показать демоданные
        <Switch checked={flow.demoStatistics ?? true} onCheckedChange={demoStatistics => onSave({...flow, demoStatistics})} />
      </label>}
    </section>}
  </div>
  const details = (
    <div className="flow-detail-grid">
      {parameters}
      <div className="flow-detail-stack flow-detail-side">
      <DetailPanel title="Метки потока" headerAction={showStatistics && <Link className={overview ? "flow-detail-parameters-link" : "flow-detail-parameters-link flow-detail-statistics-desktop"} href={sitePath(`/preview/statistics?flow=${flow.id}`)} onClick={onNavigate}>Статистика потока</Link>}><KeyValueTable rows={[
          ['SubID 1', flow.connection?.marks?.[0] ?? flow.source.toLowerCase().replaceAll(' ', '_') + '_' + flow.id], ['SubID 2', flow.connection?.marks?.[1] || 'Не задан'], ['SubID 3', flow.connection?.marks?.[2] || 'Не задан'],
          ...(flow.source === 'Карты' ? [['URL карточки', 'https://yandex.ru/maps/org/' + flow.id] as const] : []),
        ]} /></DetailPanel>
      {!overview && <DetailPanel title="Постбэки"><div className="flow-detail-stack"><KeyValueTable rows={[
          ['URL', flow.connection?.postbacks ? flow.connection.postbackUrl ?? 'Не задан' : 'Не настроены'], ['События', flow.connection?.postbackEvents?.join(', ') ?? eventLabels],
        ]} /><Link href="#settings" onClick={(event) => { event.preventDefault(); onEdit(event.currentTarget) }}>Изменить настройки</Link></div></DetailPanel>}
      </div>
    </div>
  )

  function renderConnections(channel?: 'hook' | 'phone') {
    return <div key={channel ?? 'connection'} ref={channel === 'phone' ? phoneSection : connectionSection}
      className="flow-setup-workspace scroll-mt-(--space-8)">
      <FlowConnectionSetup key={flow.source} channel={channel} fieldsDestination={channel === 'phone' ? undefined : fieldsDestination}
        onFieldsSaved={returnToPostback} flow={flow} flows={flows} onSave={onSave}
        onCopy={value => copy(value, value.startsWith('+') ? 'Скопирован номер' : 'Скопировано')}
        openChannel={openChannel} setOpenChannel={setOpenChannel}
        onConnectSnippet={openSnippet} editing={editingConnection} setEditing={setEditingConnection} />
    </div>
  }

  function renderTools(tool?: OptionalTool) {
    return <div key={tool ?? 'tools'} ref={tool === 'snippet' ? snippetSection : tool === 'counter' ? undefined : additionalSection}
      className="min-w-0 scroll-mt-(--space-8)">
      <PostbackFieldsNavigation.Provider value={avito ? undefined : () => {
        setFieldsDestination(channels.hook ? 3 : 1)
        setEditingConnection(previous => ({...previous, hook:channels.hook}))
        setOpenChannel('hook')
        if (active) scrollTarget.current = connectionSection
        setSetupTab('connection')
        connectionTab.current?.focus()
      }}>
        <OptionalFlowTools only={tool} openTool={openTool} setOpenTool={setOpenTool}
          onOpenPhone={openPhone}
          flow={flow} flows={flows} onSave={onSave} onCopy={value => copy(value, 'Скопирован код')}/>
      </PostbackFieldsNavigation.Provider>
    </div>
  }

  function lowerCards() {
    const cards = [{connected:channels.hook || (avito && channels.phone), card:renderConnections('hook')}]
    if (!avito) cards.push({connected:channels.phone, card:renderConnections('phone')})
    for (const tool of ['snippet', 'postback', 'counter'] as const) {
      if (tool !== 'postback' && !site) continue
      cards.push({connected:optionalToolConnected(flow, tool), card:renderTools(tool)})
    }
    if (active) cards.sort((a, b) => Number(b.connected) - Number(a.connected))
    return cards.map(({card}) => card)
  }

  const signalNotice = Boolean(signals.length) && (
    <Dialog open={signalsOpen} onOpenChange={setSignalsOpen}>
      <div className="flow-detail-notice flow-detail-signals">
        <span className="grid size-(--size-40) shrink-0 place-items-center rounded-full bg-card">
          <img src={criticalArt} alt="" width={40} height={40} />
        </span>
        <span className="flow-detail-signals-title">Есть проблемы</span>
        <DialogTrigger render={<ArrowButton direction="right" aria-label="Есть проблемы" className="flow-detail-signals-open" />} />
      </div>
      <DialogContent>
        <DialogHeader><DialogTitle>Есть проблемы</DialogTitle></DialogHeader>
        <div className="flow-detail-signal-list">
          {signals.map((signal) => (
            <FlowSignalNotice key={signal} flow={flow} signal={signal} onNavigate={(event) => {
              setSignalsOpen(false)
              if (active) {
                event.preventDefault()
                scrollTarget.current = avito ? connectionSection : phoneSection
                setSetupTab('connection')
                setOpenChannel('phone')
              } else onNavigate(event)
            }} />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )

  return <section className="flow-detail">
    <header className="flow-detail-header">
      <div className="back-heading"><BackLink href={listHref} label="Назад к потокам" onClick={onNavigate} />
        <div className="flow-detail-heading-content" data-back-heading-title="">
          <div className="flow-detail-title-line">
            <h1>{flow.name}</h1>
            <span className="flow-detail-title-status"><Badge variant="secondary">{statusLabel}</Badge></span>
          </div>
          <div className="flow-detail-meta">
            <span className="flow-detail-number">#{flow.id}</span>
            <Badge variant="secondary" className="flow-detail-mobile-status">{statusLabel}</Badge>
          </div>
        </div>
      </div>

    </header>
    {reminder && <FlowReminderDialog flowId={flow.id} reminder={reminder}
      onLater={reminder.kind === 'snippet' ? () => setOpenTool(null) : undefined}
      onNavigate={onNavigate} onConnect={reminder.kind === 'phone' ? openPhone : openSnippet} />}
    {!overview && signalNotice}
    {overview ? <div className="flow-active-sections grid min-w-0 gap-(--space-16)">
      <div className="flow-active-overview grid min-w-0 gap-(--space-24)">
        {signalNotice}
        {statistics}
        <div ref={parametersSection} className="flow-overview-parameters min-w-0 scroll-mt-(--space-96)">{details}</div>
      </div>
      {lowerCards()}
    </div> : setup && setupVariant ? (
      <SetupOptions variant={setupVariant} flow={flow} flows={flows} onSave={onSave} parameters={parameters}/>
    ) : setup ? <div className="grid min-w-0 gap-(--space-24)">
      <Tabs value={setupTab} onValueChange={tab => { setSetupTab(tab); if (tab === 'additional') setFieldsDestination(null) }} className="min-w-0">
        <div className="tab-bar-scroll" ref={tabBar}>
          <TabsList variant="line" aria-label="Разделы потока">
            <TabsTrigger ref={connectionTab} value="connection">Подключение</TabsTrigger>
            <TabsTrigger value="parameters">Параметры</TabsTrigger>
            <TabsTrigger ref={additionalTab} value="additional">Дополнительные опции</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="connection" className="min-w-0" keepMounted>
          {renderConnections()}
        </TabsContent>
        <TabsContent value="parameters" className="min-w-0" keepMounted>
          <div className="flow-detail-setup-panel">{parameters}</div>
        </TabsContent>
        <TabsContent value="additional" className="min-w-0" keepMounted>
          {renderTools()}
        </TabsContent>
      </Tabs>
      {setup && <div className="flex flex-wrap items-center justify-end gap-(--space-12)">
        {missingPhoneSnippet(flow) && <p className="supporting-text">Для активации восстановите JS-сниппет или выберите статичный режим телефонии</p>}
        <Button disabled={!readyToConnect} onClick={() => onSave(activateFlow(flow))}>
          Активировать поток
        </Button>
      </div>}
    </div> : <>{statistics}{details}</>}
    {!setup && !avito && !overview && <DetailPanel id="flow-detail-channel" title="API-канал" boxed={false}
      headerAction={<div className="flow-detail-channel-toggle"><Label htmlFor="api-channel-enabled">{connected ? 'Включён' : 'Отключён'}</Label><Switch aria-controls="api-channel-content" id="api-channel-enabled" checked={connected} onCheckedChange={(enabled) => { updateConnection({ apiDisconnected: !enabled }); setMapError(false) }} /></div>}>
      <Accordion open={connected}><AccordionContent id="api-channel-content">
      <Card size="sm" className="min-w-0 rounded-(--radius-panel)"><CardContent>
      <div className="flow-detail-channel-form">
          <Field className="gap-(--space-4)"><Label htmlFor="detail-hook" hint={<FieldHint label="Как подключить эндпоинт">Форма или CRM отправляет заявки по этому адресу. В предпросмотре используется демоадрес</FieldHint>}>Эндпоинт для POST-запроса</Label><div className="flow-detail-inline flow-detail-endpoint"><Input id="detail-hook" disabled={!connected} value={flowLink(flow)} readOnly />
            <IconButton size="default" disabled={!connected} aria-label="Скопировать вебхук" onClick={() => copy(flowLink(flow), 'Скопирована ссылка')}><Copy data-fixly-icon="copy" data-icon-size="large" /></IconButton></div></Field>
          <div className="flow-detail-json-group">
          <div className="flow-detail-json"><Label id="api-json-label">Пример запроса JSON</Label><pre className="flow-detail-code" aria-labelledby="api-json-label">{JSON.stringify(receivedFields, null, 2)}</pre></div>
            <Button className="justify-self-start" disabled={!connected} onClick={() => toast.add({ type: 'success', title: 'Демонстрационная заявка получена', description: 'Телефон клиента +79000000011, город Санкт-Петербург', timeout: 5000 })}>Получить тестовую заявку</Button>
          </div>
          <section className="flow-detail-map" aria-labelledby="api-fields-title">
            <h3 id="api-fields-title" className="[font:var(--type-16)] text-heading">Настройки полей</h3>
            <div className="flow-detail-map-fields">
            {Object.entries({ phone: 'Телефон клиента', name: 'Имя клиента', city: 'Город', click: 'Click ID', comment: 'Комментарий', sub1: 'SubID 1', sub2: 'SubID 2', sub3: 'SubID 3', client: 'Client ID' }).map(([key, label]) => <DropdownMenuSelect key={key} label={label} fullWidth disabled={!connected} options={[{ value: '', label: 'Не использовать' }, ...Object.keys(receivedFields)]} value={map[key] ?? ''} aria-invalid={key === 'phone' && mapError} aria-describedby={key === 'phone' && mapError ? 'api-map-error' : undefined} onValueChange={(value) => { setMap((previous) => ({ ...previous, [key]: value })); setMapError(false) }} />)}
            </div>
            {mapError && <FieldError id="api-map-error">Выберите поле телефона</FieldError>}
            <div className="flow-detail-inline"><Button variant="secondary" disabled={!connected} onClick={() => { setMap({ phone: 'phone', name: 'name', city: 'city', click: 'yclid', comment: 'comment' }); setMapError(false) }}>Сопоставить автоматически</Button><Button disabled={!connected} onClick={() => { if (!map.phone) { setMapError(true); return } updateConnection({ apiMap: map, phoneField: map.phone }); toast.add({ type: 'success', title: 'Поля сохранены' }) }}>Сохранить поля</Button></div>
          </section>

      </div>
      </CardContent></Card>
      </AccordionContent></Accordion>
    </DetailPanel>}
    <Dialog open={Boolean(pending)} onOpenChange={(open) => { if (!open) setPending(null) }}>
      {confirmation && <DialogContent><DialogHeader><DialogTitle>{confirmation[0]}</DialogTitle><DialogDescription>{confirmation[1]}</DialogDescription></DialogHeader><DialogFooter><DialogClose render={<Button variant="secondary" />}>Отмена</DialogClose><Button onClick={confirm}>{confirmation[2]}</Button></DialogFooter></DialogContent>}
    </Dialog>
  </section>
}
