import { useState, type MouseEventHandler } from 'react'
import type { FlowSetupVariant } from '@/features/dashboard/dashboard-sections'
import { SetupOptions } from './setup-options'
import { FlowConnectionSetup, OptionalFlowTools } from './flow-connections'
import { Archive, ArchiveRestore, Copy, Pencil } from 'lucide-react'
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
import { connectableOffers } from '@/features/offers/offer-catalog'
import { DetailPanel } from '@/features/offers/offer-detail-panel'
import { offerDetailPath } from '@/features/offers/offer-routes'
import { buildReport, getReportRange, quickPeriods, type ChartMetric, type ReportPeriod } from '@/features/statistics/statistics-data'
import { PeriodControl } from '@/features/statistics/statistics-controls'
import { StatisticsDynamics } from '@/features/statistics/statistics-dynamics'
import { formatDate } from '@/lib/date-format'
import { sitePath } from '@/lib/site-path'
import { flowStatisticsRecords } from './flow-statistics'
import { applyFlowAction, flowLink, flowTools, signalLabels, type Flow, type FlowAction } from './flows-data'
import '@/styles/statistics.css'
import '@/styles/flow-detail.css'

function FlowSignalNotice({ signal, onNavigate }: {
  signal: NonNullable<Flow['signals']>[number]
  onNavigate: MouseEventHandler<HTMLAnchorElement>
}) {
  return (
    <Alert className="flow-detail-signal">
      <span className="flow-detail-signal-art grid size-(--size-40) place-items-center rounded-full bg-card">
        <img src={criticalArt} alt="" width={40} height={40} />
      </span>
      <AlertTitle className="[font:var(--type-14-semibold)]">
        <Link href={sitePath('/preview/telephony')} onClick={onNavigate}>{signalLabels[signal]}</Link>
      </AlertTitle>
      <AlertDescription className="flow-detail-signal-content mt-(--space-4)">
        {signal === 'phone' ? 'Проверьте подключение номера, звонки могут не доходить' : signal === 'risk' || signal === 'expired' ? 'Проверьте трафик и закрепление номера в телефонии' : 'Проверьте трафик и настройки потока'}
      </AlertDescription>
    </Alert>
  )
}

type Props = {
  setupVariant?: FlowSetupVariant
  flow: Flow; flows: Flow[]; listHref: string; onNavigate: MouseEventHandler<HTMLAnchorElement>
  onEdit: (trigger: HTMLElement) => void; onSave: (flow: Flow) => void; onAction: (flows: Flow[]) => void
}
const statusLabels = { active: 'Подключён', draft: 'Незавершённый', archive: 'В архиве' }
const exampleFields = { phone: '+79000000011', name: 'Тест Настройка', city: 'Санкт-Петербург', comment: 'Тестовая заявка', yclid: '16891234567890123456' }
const eventLabels = 'Новый лид, визит назначен, подтверждено, отклонено, треш'

export function FlowDetail(props: Props) {
  return <Toaster><FlowDetailContent {...props} /></Toaster>
}

function FlowDetailContent({ setupVariant, flow, flows, listHref, onNavigate, onEdit, onSave, onAction }: Props) {
  const receivedFields = flow.connection?.testFields ?? exampleFields
  const toast = useToast()
  const [signalsOpen, setSignalsOpen] = useState(false)
  const [period, setPeriod] = useState<ReportPeriod>('week')
  const [metric, setMetric] = useState<ChartMetric>('leads')
  const [pending, setPending] = useState<FlowAction | 'disconnect' | null>(null)
  const [map, setMap] = useState<Record<string, string>>(flow.connection?.apiMap ?? { phone: flow.connection?.phoneField ?? 'phone', name: 'name', city: 'city', click: 'yclid', comment: 'comment' })
  const [mapError, setMapError] = useState(false)
  const avito = flow.source === 'Авито'
  const setup = !avito && flow.status === 'draft' && flow.basicsComplete
  const activeSetup = !avito && flow.status === 'active' && flow.basicsComplete
  const statusLabel = setup ? 'Не подключён' : statusLabels[flow.status]
  const connected = avito ? flow.connection?.avitoConnected !== false : !flow.connection?.apiDisconnected
  const offer = connectableOffers.find((item) => item.title === flow.offer)
  const range = getReportRange(period)
  const records = flowStatisticsRecords(flow)
  const report = buildReport(records, range, 'day', '', { key: 'key', direction: 1 }, false)
  const totals = report.total.totals
  const metrics = [
    { label: 'Начислено', value: rubles(totals.earned), details: [['В холде', rubles(totals.held)]] },
    { label: 'Лиды', value: formatNumber(totals.leads), details: [['Формы', formatNumber(totals.forms)], ['Звонки', formatNumber(totals.calls)]] },
    { label: 'Конверсии', value: formatNumber(totals.conversions), details: [['Подтверждение', totals.approval + '%']] },
    { label: 'Подтверждено', value: formatNumber(totals.confirmed), details: [['Отклонено', formatNumber(totals.rejected)], ['В обработке', formatNumber(totals.pending)]] },
  ]

  function updateConnection(changes: Partial<NonNullable<Flow['connection']>>) {
    onSave({ ...flow, connection: { ...flow.connection, ...changes } })
  }
  async function copy(value: string, success: string) {
    try { await navigator.clipboard.writeText(value); toast.add({ type: 'success', title: success, timeout: 5000 }) }
    catch { toast.add({ type: 'error', title: 'Не удалось скопировать', description: value }) }
  }
  function copyButton(value: string, label: string, success: string, inTable = false, size: 'sm' | 'default' = 'sm') {
    return <IconButton size={size} disabled={!inTable && !connected} className={inTable ? 'flow-detail-table-copy' : undefined} aria-label={label} onClick={() => copy(value, success)}><Copy data-fixly-icon="copy" data-icon-size={size === 'default' ? 'large' : 'inline'} /></IconButton>
  }
  function confirm() {
    if (!pending) return
    if (pending === 'disconnect') updateConnection(avito ? { avitoConnected: false, avitoSync: undefined } : { apiDisconnected: true })
    else onAction(applyFlowAction(flows, pending, [flow.id]))
    toast.add({ type: 'success', title: pending === 'duplicate' ? 'Копия создана в незавершённых' : pending === 'archive' ? 'Поток архивирован' : pending === 'restore' ? 'Поток восстановлен' : 'Подключение отключено' })
    setPending(null)
  }
  const confirmation = pending && {
    duplicate: ['Дублировать 1 поток?', 'Копия появится в незавершённых. Номер телефона можно подключить при настройке', 'Дублировать'],
    archive: ['Архивировать 1 поток?', 'Поток перестанет принимать заявки. Его можно будет вернуть из архива', 'Архивировать'],
    restore: ['Вернуть поток из архива?', 'Поток вернётся к прежнему состоянию', 'Восстановить'],
    disconnect: ['Отключить подключение?', 'Заявки по этому каналу перестанут поступать в поток', 'Отключить'],
  }[pending]

  const editParameters = <Button variant="link" size="sm-regular" className="flow-detail-parameters-edit" onClick={event => onEdit(event.currentTarget)}>Изменить</Button>
  const parametersTable = <KeyValueTable className="flow-detail-parameters-table" rows={[
        ['Дата создания', formatDate(flow.date)],
        ['Сценарий', flow.scenario ?? 'Не задан'], ['Оффер', offer ? <Link key="offer" href={sitePath(offerDetailPath(offer.id))} onClick={onNavigate}>{flow.offer}</Link> : flow.offer],
        ['Комментарий оператору', <span className="flow-detail-operator-comment">{flow.connection?.comment || 'Не задан'}</span>],
        ['Источник', flow.source],
        ...(!setup || !setupVariant ? [
        ['Инструменты', flowTools(flow)] as const,
        ['Телефоны', flow.phones?.length ? flow.phones.map((phone) => <span className="flow-detail-copy-value" key={phone}><span>{phone}</span>{copyButton(phone, 'Скопировать номер ' + phone, 'Скопирован телефон', true)}</span>) : 'Без номера'] as const,
        ] : []),
      ]} />
  const parameters = <DetailPanel title="Параметры потока" headerAction={setup ? editParameters : <Link className="flow-detail-parameters-link flow-detail-statistics-mobile" href={sitePath(`/preview/statistics?flow=${flow.id}`)} onClick={onNavigate}>Статистика потока</Link>}>
    {parametersTable}
  </DetailPanel>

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
    {flow.status === 'archive' && <Alert><AlertTitle>Поток в архиве</AlertTitle><AlertDescription>Восстановите поток, чтобы возобновить приём заявок</AlertDescription></Alert>}
    {Boolean(flow.signals?.length) && (
      <Dialog open={signalsOpen} onOpenChange={setSignalsOpen}>
        <div className="flow-detail-signals">
          <span className="grid size-(--size-40) shrink-0 place-items-center rounded-full bg-card">
            <img src={criticalArt} alt="" width={40} height={40} />
          </span>
          <span className="flow-detail-signals-title">Есть проблемы</span>
          <DialogTrigger render={<ArrowButton direction="right" aria-label="Есть проблемы" className="flow-detail-signals-open" />} />
        </div>
        <DialogContent>
          <DialogHeader><DialogTitle>Есть проблемы</DialogTitle></DialogHeader>
          <div className="flow-detail-signal-list">
            {flow.signals?.map((signal) => (
              <FlowSignalNotice key={signal} signal={signal} onNavigate={(event) => {
                setSignalsOpen(false)
                onNavigate(event)
              }} />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    )}
    {!setup && <Tabs className="flow-detail-toolbar" value={typeof period === 'string' ? period : 'custom'} onValueChange={(value) => { const preset = quickPeriods.find((key) => key === value); if (preset) setPeriod(preset) }}>
      {!setup && <div className="statistics-period-track">
        <PeriodControl value={period} isCustom={typeof period !== 'string'} onChange={setPeriod} />
      </div>}
      <div className="flow-detail-actions">
        {!setup && <IconButton variant="primary" className="flow-detail-mobile-action flow-detail-mobile-edit" aria-label={flow.status === 'draft' ? 'Продолжить настройку' : 'Редактировать'} onClick={(event) => onEdit(event.currentTarget)}><Pencil data-fixly-icon="edit" data-icon-size="large" /></IconButton>}
        {!activeSetup && <><IconButton aria-label="Дублировать" title="Дублировать" onClick={() => setPending('duplicate')}><Copy data-fixly-icon="copy" data-icon-size="large" /></IconButton>
        <IconButton aria-label={flow.status === 'archive' ? 'Восстановить' : 'Архивировать'} title={flow.status === 'archive' ? 'Восстановить' : 'Архивировать'} onClick={() => setPending(flow.status === 'archive' ? 'restore' : 'archive')}>
          {flow.status === 'archive' ? <ArchiveRestore data-fixly-icon="archive" data-icon-size="large" /> : <Archive data-fixly-icon="archive" data-icon-size="large" />}
        </IconButton></>}
        {!setup && <Button className="flow-detail-action" onClick={(event) => onEdit(event.currentTarget)}>{flow.status === 'draft' ? 'Продолжить настройку' : 'Редактировать'}</Button>}
      </div>
    </Tabs>}
    {setup && setupVariant ? (
      <SetupOptions variant={setupVariant} flow={flow} flows={flows} onSave={onSave} parameters={parameters}/>
    ) : setup ? <Tabs defaultValue="connection" className="min-w-0">
      <div className="tab-bar-scroll">
        <TabsList variant="line" aria-label="Разделы потока">
          <TabsTrigger value="connection">Подключение</TabsTrigger>
          <TabsTrigger value="parameters">Параметры потока</TabsTrigger>
          <TabsTrigger value="additional">Дополнительно</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="connection" className="min-w-0" keepMounted>
        <div className="flow-setup-workspace">
          <FlowConnectionSetup flow={flow} flows={flows} onSave={onSave} onCopy={(value) => copy(value, 'Скопирована ссылка')} />
        </div>
      </TabsContent>
      <TabsContent value="parameters" className="min-w-0">
        <div className="flow-detail-setup-panel">{parameters}</div>
      </TabsContent>
      <TabsContent value="additional" className="min-w-0">
        <OptionalFlowTools flow={flow} flows={flows} onSave={onSave} onCopy={(value) => copy(value, 'Скопирован код')}/>
      </TabsContent>
    </Tabs> :
    <section className="preview-analytics statistics-panel flow-detail-report" aria-label="Статистика потока">
      <section aria-labelledby="flow-funnel-title">
        <header className="dashboard-stat-heading statistics-funnel-heading"><h2 id="flow-funnel-title">Воронка</h2><span className="supporting-text">{rangeLabel(range, 'date')}</span></header>
    <DashboardMetricCards label="Показатели потока" labels={metrics.map((item) => item.label)} className="flow-detail-metrics">
      {metrics.map((item) => <DashboardMetricCard key={item.label} label={item.label} value={item.value} details={item.details.map(([label, value]) => [label, value] as const)} />)}
    </DashboardMetricCards>
      </section>
    <StatisticsDynamics records={records} range={range} metric={metric} onMetric={setMetric} />
    </section>}
    {!setup && <div className="flow-detail-grid">
      {parameters}
      <div className="flow-detail-stack flow-detail-side">
      <DetailPanel title="Метки потока" headerAction={!setup && <Link className="flow-detail-parameters-link flow-detail-statistics-desktop" href={sitePath(`/preview/statistics?flow=${flow.id}`)} onClick={onNavigate}>Статистика потока</Link>}><KeyValueTable rows={[
          ['SubID 1', flow.connection?.marks?.[0] ?? flow.source.toLowerCase().replaceAll(' ', '_') + '_' + flow.id], ['SubID 2', flow.connection?.marks?.[1] || 'Не задан'], ['SubID 3', flow.connection?.marks?.[2] || 'Не задан'],
          ...(flow.source === 'Карты' ? [['URL карточки', 'https://yandex.ru/maps/org/' + flow.id] as const] : []),
        ]} /></DetailPanel>
      {flow.status !== 'active' && <DetailPanel title="Постбэки"><div className="flow-detail-stack"><KeyValueTable rows={[
          ['URL', flow.connection?.postbacks ? flow.connection.postbackUrl ?? 'Не задан' : 'Не настроены'], ['События', flow.connection?.postbackEvents?.join(', ') ?? eventLabels],
        ]} /><Link href="#settings" onClick={(event) => { event.preventDefault(); onEdit(event.currentTarget) }}>Изменить настройки</Link></div></DetailPanel>}
      </div>
    </div>}
    {!setup && (avito || flow.status !== 'active') && <DetailPanel id="flow-detail-channel" title={avito ? 'Подключение Авито' : 'API-канал'} boxed={false}
      titleAfter={avito && <Badge variant="white">{connected ? 'Подключён' : 'Отключён'}</Badge>}
      headerAction={!avito && <div className="flow-detail-channel-toggle"><Label htmlFor="api-channel-enabled">{connected ? 'Включён' : 'Отключён'}</Label><Switch aria-controls="api-channel-content" id="api-channel-enabled" checked={connected} onCheckedChange={(enabled) => { updateConnection({ apiDisconnected: !enabled }); setMapError(false) }} /></div>}>
      <Accordion open={avito || connected}><AccordionContent id="api-channel-content">
      <Card size="sm" className="min-w-0 rounded-(--radius-panel)"><CardContent>
      <div className="flow-detail-channel-form">
        {avito ? <>
          <KeyValueTable rows={[
            ['Аккаунт', 'Партнёр Fixly · ID ' + flow.id], ['Объявления', '12'], ['Синхронизация', flow.connection?.avitoSync ?? (connected ? 'Синхронизирован' : 'Остановлена')],
          ]} />
          <p className="supporting-text">Звонки и сообщения с объявлений поступают лидами в поток. Данные аккаунта демонстрационные</p>
          <Button variant="secondary" disabled={!connected} onClick={() => { updateConnection({ avitoSync: 'Только что' }); toast.add({ type: 'success', title: 'Синхронизация проверена' }) }}>Проверить синхронизацию</Button>
        </> : <>
          <Field className="gap-(--space-4)"><Label htmlFor="detail-hook" hint={<FieldHint label="Как подключить эндпоинт">Форма или CRM отправляет заявки по этому адресу. В предпросмотре используется демоадрес</FieldHint>}>Эндпоинт для POST-запроса</Label><div className="flow-detail-inline flow-detail-endpoint"><Input id="detail-hook" disabled={!connected} value={flowLink(flow)} readOnly />{copyButton(flowLink(flow), 'Скопировать вебхук', 'Скопирована ссылка', false, 'default')}</div></Field>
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

        </>}
      </div>
      </CardContent></Card>
      </AccordionContent></Accordion>
      {avito && <div className="flow-detail-channel-footer">
        {connected ? <Button variant="white" size="sm" onClick={() => setPending('disconnect')}>Отключить</Button> : <Button onClick={() => updateConnection(avito ? { avitoConnected: true } : { apiDisconnected: false })}>Подключить демо-канал</Button>}
      </div>}
    </DetailPanel>}
    <Dialog open={Boolean(pending)} onOpenChange={(open) => { if (!open) setPending(null) }}>
      {confirmation && <DialogContent><DialogHeader><DialogTitle>{confirmation[0]}</DialogTitle><DialogDescription>{confirmation[1]}</DialogDescription></DialogHeader><DialogFooter><DialogClose render={<Button variant="secondary" />}>Отмена</DialogClose><Button onClick={confirm}>{confirmation[2]}</Button></DialogFooter></DialogContent>}
    </Dialog>
  </section>
}
