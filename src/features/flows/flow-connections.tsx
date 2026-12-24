import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { ChartNoAxesCombined, CodeXml, Send } from 'lucide-react'
import leadArt from '../../../assets/onboarding/step-lead.webp'
import phoneArt from '../../../assets/onboarding/step-telephony.png'
import snippetArt from '../../../assets/onboarding/step-js-snippet.png'
import postbackArt from '../../../assets/onboarding/step-postback-transfer.png'
import analyticsArt from '../../../assets/onboarding/step-metrica.png'
import { Card } from '@/components/ui/card'
import { Accordion, AccordionContent, AccordionHeader, AccordionTrigger } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AvitoChannel } from './avito-setup'
import { ConnectedMetrica, MetricaSetup } from './metrica-setup'
import { ConnectedPostback, PostbackSetup } from './postback-setup'
import { postbackSteps } from './postback-data'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { FieldHint } from '@/components/ui/field-hint'
import { ConnectedPhone, PhoneSetup } from './phone-setup'
import { Link } from '@/components/ui/link'
import { Progress, ProgressLabel } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { StepIndicator } from '@/components/ui/step-indicator'
import { KeyValueTable } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DetailPanel } from '@/features/offers/offer-detail-panel'
import { useContentTransition } from '@/lib/use-content-transition'
import { activateFlow, canActivateFlow, connectedChannels, dynamicPhone, needsPhoneAttention, flowLink, flowListTabs, isFlowSnippetConnected, isFlowSnippetMissing, recordDemoSnippetVisit, snippetSilenceLimit, supportsFlowSnippet, type Flow, type FlowConnection, type PhoneLine } from './flows-data'
import { SnippetStatus, snippetCode } from './snippet-status'
import { SnippetBenefits } from './snippet-benefits'
import { SnippetDomainCheck } from './snippet-domain-check'
import { ConnectedWebhook, FlowCopyAddress, FlowSetupCancelLink, WebhookFieldMapping } from './webhook-field-mapping'

const tools = {
  hook: { title: 'Приём заявок', image: leadArt, text: 'Передавайте заявки с формы или из CRM прямо операторам Fixly через вебхук.' },
  phone: { title: 'Телефония', image: phoneArt, text: 'Получите бесплатный номер или подключите свой, чтобы операторы отвечали на звонки клиентов.' },
  snippet: { title: 'JS-сниппет', icon: CodeXml, text: 'Код на сайте отсекает спам и помогает узнать, откуда пришёл клиент.' },
  postback: { title: 'Постбэки', icon: Send, text: 'Получайте статусы заявок и суммы выплат в своём трекере или CRM.' },
  counter: { title: 'Яндекс Метрика', icon: ChartNoAxesCombined, text: 'Передавайте звонки и подтверждённые заявки в Метрику, чтобы реклама привлекала больше клиентов.' },
}
const setupDescriptions = {
  hook: 'Получайте заявки с форм сайта и CRM',
  phone: 'Принимайте звонки на свои номера и номера Fixly',
}

type FlowGuide = {
  id: string
  title: string
  steps: readonly string[]
  help?: {href: string; label: string}
}

const webhookGuides: FlowGuide[] = [
  {
    id: 'tilda',
    title: 'Tilda',
    steps: [
      'Откройте «Настройки сайта», перейдите в раздел «Формы» и выберите Webhook.',
      'Вставьте ссылку Fixly в поле Webhook URL и сохраните настройки.',
      'В редакторе страницы откройте «Контент» блока с формой. Отметьте Webhook в списке сервисов приёма данных, сохраните изменения и опубликуйте страницу.',
    ],
    help: { href: 'https://help-ru.tilda.cc/forms/webhook', label: 'Инструкция в Tilda' },
  },
  {
    id: 'wordpress',
    title: 'WordPress',
    steps: [
      'В WordPress активируйте дополнение Webhooks для WPForms. Для него нужна лицензия Elite.',
      'Откройте форму в WPForms. В разделе Settings → Webhooks включите Enable Webhooks. Вставьте ссылку Fixly в Request URL, выберите метод POST и формат FORM.',
      'В разделе Request Body добавьте ключ phone и выберите поле с телефоном клиента. Сохраните форму.',
    ],
  },
  {
    id: 'yandex-direct',
    title: 'Яндекс Директ',
    steps: [
      'Подключите аккаунт Яндекс Директа в Альбато. Создайте связку с триггером новой заявки из лид-формы и выберите нужный лендинг.',
      'Добавьте действие «HTTP Запрос» → «Отправить запрос». Выберите метод POST и вставьте ссылку Fixly в поле URL.',
      'Добавьте в тело запроса поле phone и подставьте в него телефон из лид-формы. Сохраните и запустите связку.',
    ],
  },
  {
    id: 'flexbe',
    title: 'Flexbe',
    steps: [
      'В списке сайтов откройте настройки нужного сайта и перейдите в раздел «API».',
      'В блоке уведомлений о новых событиях нажмите «Добавить Webhook».',
      'Вставьте ссылку Fixly в появившееся поле Webhook и сохраните изменения.',
    ],
  },
  {
    id: 'custom-site',
    title: 'Свой сайт',
    steps: [
      'Скопируйте ссылку Fixly и добавьте её в серверные настройки сайта как адрес вебхука.',
      'Отправляйте данные формы на этот адрес POST-запросом. Сохраните названия полей с сайта. Например, поле с телефоном может называться tel или Input_2.',
      'Нажмите «Далее» в Fixly и отправьте тестовую заявку с сайта. Когда она появится, выберите поле с телефоном клиента и при необходимости свяжите остальные поля.',
    ],
  },
]

const snippetGuides: FlowGuide[] = [
  {
    id: 'tilda',
    title: 'Tilda',
    steps: [
      'В настройках сайта откройте «Вставка кода» и найдите поле для HTML-кода внутри <head>.',
      'Вставьте код Fixly целиком и сохраните настройки.',
      'Переопубликуйте все страницы сайта. Простого сохранения настроек недостаточно.',
    ],
    help: { href: 'https://help-ru.tilda.cc/html', label: 'Инструкция в Tilda' },
  },
  {
    id: 'flexbe',
    title: 'Flexbe',
    steps: [
      'В настройках нужного сайта откройте раздел «Вставка кода».',
      'Вставьте код Fixly в поле перед закрывающим тегом </head>.',
      'Сохраните настройки и откройте сайт по его публичному адресу.',
    ],
  },
  {
    id: 'wordpress',
    title: 'WordPress',
    steps: [
      'Установите и активируйте плагин WPCode.',
      'Откройте Code Snippets → Header & Footer. Вставьте код Fixly в поле Header и сохраните изменения.',
      'Если включено кэширование, очистите кэш страниц в плагине или на хостинге и заново откройте сайт.',
    ],
    help: { href: 'https://wpcode.com/docs/using-the-global-header-footer-settings/', label: 'Инструкция WPCode' },
  },
  {
    id: 'lpgenerator',
    title: 'LPgenerator',
    steps: [
      'Откройте лендинг в редакторе и выберите «Скрипты» → «Добавить скрипт».',
      'Вставьте код Fixly и выберите размещение внутри <head>.',
      'Сохраните скрипт и сам лендинг. Повторите для всех остальных страниц сайта.',
    ],
  },
  {
    id: 'custom-site',
    title: 'Свой сайт',
    steps: [
      'Откройте общий шаблон страниц сайта или передайте код разработчику.',
      'Вставьте код Fixly целиком в <head> на всех страницах сайта.',
      'Опубликуйте изменения на сайте и откройте обновлённую страницу.',
    ],
  },
]

export type Tool = keyof typeof tools
type Props = {
  flow: Flow
  flows: Flow[]
  tool: Tool | null
  setTool: (tool: Tool | null) => void
  onSave: (flow: Flow) => void
  heading?: string
}

export function FlowConnections(props: Props) {
  const {flow, setTool, onSave, heading = 'Настройте подключение'} = props
  const headingId = useId()
  const c = flow.connection ?? {}
  const enabled = {...connectedChannels(flow), snippet:isFlowSnippetConnected(c), postback:c.postbacks, counter:c.counter}
  const ready = canActivateFlow(flow)
  const website = !['Карты', 'Маркетплейсы'].includes(flow.source)

  function requiredCard(id: 'hook' | 'phone') {
    const {title, image} = tools[id]
    const connected = Boolean(enabled[id])
    return <li key={id}>
      <Card className="dashboard-setup-card flow-setup-card" data-complete={connected} data-step={id}>
        <div className="dashboard-setup-art">
          <img src={image} alt="" width={id === 'phone' ? 576 : 512} height={id === 'phone' ? 384 : 512}/>
          <StepIndicator number={id === 'hook' ? 1 : 2} complete={connected}/>
        </div>
        <h3>{title}</h3>
        <p className="supporting-text">{setupDescriptions[id]}</p>
        <Button size="sm" className="flow-setup-card-action" variant={connected ? 'secondary' : 'default'}
          aria-label={(connected ? 'Настроить' : 'Подключить') + ' · ' + title} onClick={()=>setTool(id)}>
          {connected ? 'Настроить' : 'Подключить'}
        </Button>
      </Card>
    </li>
  }

  function optionalPanel(id: 'snippet' | 'postback' | 'counter') {
    const {title, icon: Icon, text} = tools[id]
    const status = id === 'counter' ? 'Подключена' : id === 'postback' ? 'Подключены' : 'Подключён'
    return <DetailPanel key={id} title={title} titleAfter={<Badge variant={enabled[id] ? 'default' : 'white'}>{enabled[id] ? status : 'Не ' + status.toLowerCase()}</Badge>}>
      <div className="connection-card">
        <span className="connection-symbol"><Icon size={20}/></span>
        <p>{text}</p>
        <div className="flow-detail-inline">
          <Button size="sm" variant="secondary"
            aria-label={(enabled[id] ? 'Настроить' : 'Подключить') + ' · ' + title} onClick={()=>setTool(id)}>
            {enabled[id] ? 'Настроить' : 'Подключить'}
          </Button>
          {!website && id !== 'postback' && <span className="supporting-text">Для своего сайта</span>}
        </div>
      </div>
    </DetailPanel>
  }

  return <>
    {flow.status === 'draft' ? <>
      <section className="flow-setup-section" aria-labelledby={headingId}>
        <header className="dashboard-setup-header"><h2 id={headingId}>{heading}</h2></header>
        <ol className="flow-setup-track">{requiredCard('hook')}{requiredCard('phone')}</ol>
      </section>
      {ready && <div className="flow-setup-launch"><Button onClick={()=>onSave(activateFlow(flow))}>Активировать поток</Button></div>}
    </> : <section className="flow-detail-grid" aria-label="Дополнительные инструменты">
      {supportsFlowSnippet(flow.source) && optionalPanel('snippet')}{optionalPanel('postback')}{optionalPanel('counter')}
    </section>}
    <FlowToolDialog {...props}/>
  </>
}

function FlowToolDialog({tool, setTool, ...props}: Props & { onCopy?: (value: string) => Promise<void> }) {
  return <Dialog open={Boolean(tool)} onOpenChange={open=>{if (!open) setTool(null)}}>
      {tool && <DialogContent className="max-w-lg"><DialogHeader>
        <DialogTitle>{tools[tool].title}</DialogTitle><DialogDescription>{tools[tool].text}</DialogDescription>
      </DialogHeader>
        <ToolForm key={tool} {...props} setTool={setTool} tool={tool}/>
      </DialogContent>}
  </Dialog>
}

const optionalToolCards = [
  {id: 'snippet', image: snippetArt, status: 'Подключён', description: 'Код для сайта, который отсеивает спам и определяет источник заявки'},
  {id: 'postback', image: postbackArt, status: 'Подключены', description: 'Передают статусы заявок и суммы выплат в ваш трекер или CRM'},
  {id: 'counter', image: analyticsArt, status: 'Подключена', description: 'Передаёт звонки и подтверждённые заявки в отчёты Яндекс Метрики'},
] as const

type OptionalToolCard = (typeof optionalToolCards)[number]
export type OptionalTool = OptionalToolCard['id']

export function optionalToolConnected(flow: Flow, id: OptionalTool) {
  const connection = flow.connection
  if (id === 'snippet') return isFlowSnippetConnected(connection)
  if (id === 'counter') return Boolean(connection?.counter && !connection.counterAccessExpired)
  return Boolean(connection?.postbackProfiles?.some(profile => profile.enabled) ?? connection?.postbacks)
}

const optionalToolSteps = {
  snippet: ['Установите код на сайт', 'Откройте страницу сайта'],
  postback: postbackSteps,
  counter: ['Войдите в Яндекс', 'Выберите счётчик'],
}

function ArchivedConnection({title, configured, open, onOpenChange, rows}: {
  title: string
  configured: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  rows: [string, string | number][]
}) {
  const heading = useId()
  return <Accordion render={<section />} aria-labelledby={heading}
    className="flow-detail-setup-panel flow-setup-accordion" open={open} onOpenChange={onOpenChange}>
    <AccordionHeader className="flow-setup-channel-heading">
      <h2 id={heading} className="flow-setup-channel-title">
        <span>{title}</span>
        <Badge variant="white">{configured ? 'Настроено' : 'Не настроено'}</Badge>
      </h2>
      <AccordionTrigger open={open} label={title} />
    </AccordionHeader>
    <AccordionContent>
      <Card className="rounded-(--radius-panel) px-(--space-16)">
        <KeyValueTable rows={rows} />
      </Card>
    </AccordionContent>
  </Accordion>
}

export function OptionalFlowTools({flow, flows, onSave, onCopy, openTool, setOpenTool, onOpenPhone, only}: Pick<Props, 'flow' | 'flows' | 'onSave'> & {
  only?: OptionalTool
  onCopy: (value: string) => Promise<void>
  openTool: OptionalTool | null
  setOpenTool: (tool: OptionalTool | null) => void
  onOpenPhone: () => void
}) {
  const cards = optionalToolCards.filter(({id}) => {
    if (only && id !== only) return false
    return id === 'postback' || supportsFlowSnippet(flow.source) ||
      (id === 'counter' && flow.status === 'draft' && flow.source !== 'Авито')
  })

  return <section className="flow-setup-workspace" aria-label={only ? undefined : 'Дополнительные инструменты'}>
    <div className="flow-setup-panel flow-optional-tools">
      {cards.map(card => <OptionalFlowTool key={card.id} card={card} flow={flow} flows={flows}
        open={openTool === card.id} onOpenChange={open => setOpenTool(open ? card.id : null)}
        onSave={onSave} onCopy={onCopy} onOpenPhone={onOpenPhone} />)}
    </div>
  </section>
}

function OptionalFlowTool({card, flow, flows, open, onOpenChange, onSave, onCopy, onOpenPhone}: Pick<Props, 'flow' | 'flows' | 'onSave'> & {
  card: OptionalToolCard
  open: boolean
  onOpenChange: (open: boolean) => void
  onCopy: (value: string) => Promise<void>
  onOpenPhone?: () => void
}) {
  const heading = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const [step, setStep] = useState(1)
  const [editing, setEditing] = useState(false)
  const [additionalSite, setAdditionalSite] = useState(false)
  const [profileId, setProfileId] = useState<string>()
  const {id, image, description} = card
  const protection = id === 'snippet' && flow.status !== 'draft'
  const title = protection ? 'Защита от спама' : tools[id].title
  const status = protection ? 'Подключена' : card.status
  const connection = flow.connection ?? {}
  const connected = optionalToolConnected(flow, id)
  const accessExpired = id === 'counter' && Boolean(connection.counter && connection.counterAccessExpired)
  const snippetMissing = id === 'snippet' && isFlowSnippetMissing(connection)
  const complete = (connected || accessExpired || snippetMissing || (id === 'postback' && Boolean(connection.postbackProfiles?.length || (flow.status === 'active' && connection.postbackUrl) || connection.postbackConfig || Object.keys(connection.postbackOverrides ?? {}).length))) && !editing
  const count = optionalToolSteps[id].length

  function finishEditing() {
    setAdditionalSite(false)
    setProfileId(undefined)
    setEditing(false)
    setStep(1)
    if (open && trigger.current?.checkVisibility()) trigger.current.focus({preventScroll: true})
  }

  if (flow.status === 'archive') {
    return <ArchivedConnection title={title} configured={connected} open={open} onOpenChange={onOpenChange}
      rows={id === 'snippet' ? [['Сайт', connection.snippetSite || 'Не указан']]
        : id === 'counter' ? [['Счётчик', connection.counter || 'Не указан']]
        : [['Активные постбэки', connection.postbackProfiles?.filter(profile => profile.enabled).length ?? Number(connected)]]} />
  }

  const headingContent = <>
      <h3 id={heading} className="flow-setup-channel-title">
        <span className={complete && !(protection && snippetMissing) ? 'text-(--text-caption)' : undefined}>{title}</span>
        <Badge variant="white" className={accessExpired || (snippetMissing && !protection) ? 'text-destructive' : connected ? 'text-(--text-success)' : undefined}>
          {snippetMissing && !protection ? 'Сниппет пропал с сайта' : accessExpired ? 'Нет доступа' : connected ? status : 'Не ' + status.toLowerCase()}
        </Badge>
      </h3>
      {open && (!complete || id === 'counter') && <Progress className={complete ? 'flow-channel-progress invisible' : 'flow-channel-progress'}
        aria-hidden={complete || undefined} value={step} max={count}>
        <ProgressLabel>Шаг {step} из {count}</ProgressLabel>
      </Progress>}
  </>

  const body = <Card className="flow-setup-channel-card rounded-(--radius-panel)" data-step={id}>
        <div className="flow-setup-channel-intro">
          <div className="dashboard-setup-art"><img src={image} alt="" /></div>
          <p className="flow-setup-card-description">{description}</p>
        </div>
        <div className="flow-detail-stack flow-setup-channel-fields">
          {complete && id === 'counter' ? <ConnectedMetrica counter={connection.counter!} expired={accessExpired}
            phoneConnected={Boolean(connection.phoneChecked)}
            onOpenPhone={dynamicPhone(flow) || !supportsFlowSnippet(flow.source) ? undefined : onOpenPhone}
            onChange={() => {setStep(accessExpired ? 1 : 2); setEditing(true)}}
            onDisconnect={() => {onSave({...flow, connection:{...connection, counter:undefined, counterAccessExpired:undefined}}); finishEditing()}}
            onExpire={() => onSave({...flow, connection:{...connection, counterAccessExpired:true}})} />
          : complete ? id === 'postback' ? <ConnectedPostback flow={flow} onSave={onSave}
            onEdit={id => {setProfileId(id); setStep(1); setEditing(true)}} /> : <SnippetStatus connection={connection} code={snippetCode(flow.id)}
              onCopy={() => {void onCopy(snippetCode(flow.id))}}
              onInstall={another => {setAdditionalSite(another); setStep(1); setEditing(true)}}
              onSimulateLoss={() => {
                const visits = connection.snippetVisits ?? recordDemoSnippetVisit(connection).snippetVisits!
                const last = Date.now() - snippetSilenceLimit
                const shift = visits.last - last
                onSave({...flow, connection:{...connection, snippetVisits:{...visits, last, first:visits.first - shift,
                  outcomes:visits.outcomes.map(row => ({...row, at:row.at - shift}))}}})
              }} />
          : <ToolForm flow={flow} flows={flows} tool={id} onSave={onSave} onCopy={onCopy} inline
            navigation={{step, onStep: setStep, externalProgress: true}}
            onCancel={editing ? finishEditing : undefined} profileId={profileId} additionalSite={additionalSite}
            setTool={finishEditing} />}
        </div>
      </Card>

  return <Accordion render={<section />} aria-labelledby={heading}
    className="flow-detail-setup-panel flow-setup-accordion" open={open} onOpenChange={onOpenChange}>
    <AccordionHeader className="flow-setup-channel-heading">
      {headingContent}
      <AccordionTrigger ref={trigger} open={open} label={title} />
    </AccordionHeader>
    <AccordionContent keepMounted inert={!open}>{body}</AccordionContent>
  </Accordion>
}

const channelSteps = {
  hook: ['Подключите форму', 'Отправьте тестовую заявку', 'Заявка получена, проверьте поля'],
  phone: ['Выберите режим и номер', 'Подключите номер'],
}

export function FlowConnectionSetup({flow, flows, onSave, onCopy, editing, setEditing, openChannel, setOpenChannel, onConnectSnippet, fieldsDestination, onFieldsSaved, channel}: Pick<Props, 'flow' | 'flows' | 'onSave'> & {
  channel?: 'hook' | 'phone'
  onCopy: (value: string) => Promise<void>
  fieldsDestination?: 1 | 3 | null
  onFieldsSaved?: () => void
  openChannel: 'hook' | 'phone' | null
  setOpenChannel: (id: 'hook' | 'phone' | null) => void
  onConnectSnippet: () => void
  editing: {hook: boolean; phone: boolean}
  setEditing: Dispatch<SetStateAction<{hook: boolean; phone: boolean}>>
}) {
  const titleId = useId()
  const [current, setCurrent] = useState({hook:1, phone:1})
  useLayoutEffect(() => {
    if (fieldsDestination) setCurrent(previous => ({...previous, hook:fieldsDestination}))
  }, [fieldsDestination])
  const [editPool, setEditPool] = useState(false)
  const [editLine, setEditLine] = useState<PhoneLine>()
  const triggers = useRef<Partial<Record<'hook' | 'phone', HTMLButtonElement | null>>>({})
  const checked = {hook:Boolean(flow.connection?.channelChecked && !flow.connection.apiDisconnected), phone:Boolean(flow.connection?.phoneChecked)}
  const hasLines = Boolean(flow.connection?.lines?.length)
  useLayoutEffect(() => {
    if (editLine?.method === 'system' && (!editing.phone || !checked.phone)) {
      setEditLine(undefined)
      setCurrent(previous => ({...previous, phone:1}))
      if (editing.phone) setEditing(previous => ({...previous, phone:false}))
    }
  }, [editLine, editing.phone, checked.phone, setEditing])
  const phoneOutage = flow.connection?.lines?.some(line => line.outage)
  const phoneIssue = needsPhoneAttention(flow)
  const phoneStatus = phoneIssue ? 'Не подключена' : phoneOutage ? 'Проверьте номера'
    : checked.phone && !connectedChannels(flow).phone ? 'Проверьте сниппет'
    : checked.phone ? 'Подключена' : hasLines ? 'Ждёт настройки' : 'Не подключена'
  const hookStatus = flow.status === 'active' ? (checked.hook ? 'Подключены' : 'Не подключены') : (checked.hook ? 'Подключена' : 'Не подключена')
  const webhookPanel = useRef<HTMLDivElement>(null)
  const submittedHeight = useRef<number | null>(null)
  const webhookComplete = checked.hook && !editing.hook

  useLayoutEffect(() => {
    const panel = webhookPanel.current
    const from = submittedHeight.current
    submittedHeight.current = null
    if (!webhookComplete || !panel || from === null) return

    const styles = getComputedStyle(panel)
    const animation = panel.animate(
      [{ height: from + 'px', overflow: 'clip', opacity: 0.6 },
       { height: panel.getBoundingClientRect().height + 'px', overflow: 'clip', opacity: 1 }],
      { duration: parseFloat(styles.getPropertyValue('--collapse-duration')), easing: styles.getPropertyValue('--overlay-ease').trim() },
    )
    return () => animation.cancel()
  }, [webhookComplete])

  const steps: ('hook' | 'phone')[] = channel ? [channel] : flow.source === 'Авито' ? ['hook'] : ['hook', 'phone']

  return <div id={channel === 'phone' ? 'flow-setup-phone' : 'flow-setup'} className="flow-setup-panel">
      {steps.map((id, index) => {
        const isHook = id === 'hook'
        const channelAfterClose = flow.status === 'active' ? null : isHook ? 'phone' : 'hook'
        const complete = (checked[id] || (!isHook && hasLines)) && !editing[id]
        const showPhoneError = !isHook && phoneOutage && !phoneIssue
        const heading = `${titleId}-${id}`
        const step = current[id]
        const cancelEdit = editing[id] ? () => {
          setEditing(previous => ({...previous, [id]: false}))
          triggers.current[id]?.focus({preventScroll: true})
        } : undefined
        const count = channelSteps[id].length
        const open = openChannel === id
        if (flow.status === 'archive') {
          const avito = flow.source === 'Авито'
          const connection = flow.connection
          return <ArchivedConnection key={id} title={avito ? 'Авито' : isHook ? 'Заявки с форм' : 'Телефония'}
            configured={connectedChannels(flow)[id]} open={open} onOpenChange={next => setOpenChannel(next ? id : null)}
            rows={avito ? [['Аккаунт', connection?.avitoAccount || 'Не указан'], ['Объявления', connection?.avitoAds?.length ?? 0]]
              : isHook ? [['Поле телефона', connection?.apiMap?.phone || connection?.phoneField || 'Не задано'],
                ['Тестовая заявка', connection?.received ? 'Получена' : 'Не получена']]
              : [['Тип номера', flow.phoneTool || 'Не задан'], ['Телефоны', flow.phones?.join(', ') || 'Без номера']]} />
        }
        if (isHook && flow.source === 'Авито') return <AvitoChannel key={id} flow={flow} flows={flows}
          open={open} onOpenChange={next => setOpenChannel(next ? id : null)}
          onSave={onSave}/>
        const title = flow.status === 'active'
          ? (isHook ? 'Заявки с форм' : 'Телефония')
          : (isHook ? 'Подключите заявки с форм' : 'Настройте телефонию')
        return <Accordion key={id} render={<section />} aria-labelledby={heading}
          className="flow-detail-setup-panel flow-setup-accordion" open={open}
          onOpenChange={next => setOpenChannel(next ? id : channelAfterClose)}>
          <AccordionHeader className="flow-setup-channel-heading">
            <h2 id={heading}>
              {steps.length > 1 && flow.status !== 'active' && (
                <span className="flex shrink-0 items-center max-md:h-[1lh] max-md:self-start">
                  <StepIndicator number={index + 1} complete={checked[id]}/>
                </span>
              )}
              <span className="flow-setup-channel-title">
                <span className={complete && !showPhoneError && (isHook || !phoneIssue) ? 'text-(--text-caption)' : undefined}>{title}</span>
                <Badge variant="white" className={showPhoneError ? 'text-destructive' : (isHook ? checked.hook : phoneStatus === 'Подключена') ? 'text-(--text-success)' : undefined}>
                  {isHook ? hookStatus : phoneStatus}
                </Badge>
              </span>
            </h2>
            {open && !complete && <Progress className="flow-channel-progress" value={step} max={count}>
                <ProgressLabel>Шаг {step} из {count}</ProgressLabel>
              </Progress>}
            <AccordionTrigger ref={element=>{triggers.current[id] = element}} open={open} label={title} />
          </AccordionHeader>
          <AccordionContent keepMounted inert={!open}>
            <Card className="flow-setup-channel-card rounded-(--radius-panel)" data-step={id}>
              <div className="flow-setup-channel-intro">
                <div className="dashboard-setup-art">
                  <img src={tools[id].image} alt="" width={isHook ? 512 : 576} height={isHook ? 512 : 384}/>
                </div>
                <p className="flow-setup-card-description">{setupDescriptions[id]}</p>
              </div>
              <div ref={isHook ? webhookPanel : undefined} className="flow-detail-stack flow-setup-channel-fields">
                {complete && isHook ? <ConnectedWebhook connection={flow.connection ?? {}} address={flowLink(flow)} onCopy={onCopy}
                  onEdit={() => {
                    setCurrent(previous => ({...previous, hook: 2}))
                    setEditing(previous => ({...previous, hook: true}))
                    triggers.current.hook?.focus({preventScroll: true})
                  }}
                  onDisconnect={() => {
                    setCurrent(previous => ({...previous, hook: 1}))
                    onSave({...flow, connection: {...flow.connection, apiDisconnected: true, channelChecked: false, received: false}})
                    triggers.current.hook?.focus({preventScroll: true})
                  }} /> : complete ? <ConnectedPhone flow={flow} onCopy={onCopy}
                  onConnectSnippet={onConnectSnippet} onSave={updated => {
                    if (!updated.connection?.phoneChecked) setCurrent(previous => ({...previous,phone:1}))
                    onSave(updated)
                  }} onEdit={(line, wholePool = false) => {
                    setEditPool(wholePool)
                    setEditLine(line)
                    const repairLine = line && (dynamicPhone(flow) || (line.outage && flow.status !== 'active'))
                    setCurrent(previous => ({...previous, phone:repairLine ? 2 : 1}))
                    setEditing(previous => ({...previous, phone:true}))
                  }}/> : <>
                  <ToolForm openCustomFields={isHook && Boolean(fieldsDestination)} flow={flow} flows={flows} tool={id} onSave={updated => {
                    if (isHook && step === 3 && updated.connection?.channelChecked && checked.phone) {
                      submittedHeight.current = webhookPanel.current?.getBoundingClientRect().height ?? null
                    }
                    onSave(updated)
                  }} onCopy={onCopy} inline
                    onCancel={cancelEdit}
                    onConnectSnippet={onConnectSnippet} editPool={!isHook && editing.phone && editPool} editLine={!isHook && editing.phone ? editLine : undefined}
                    navigation={{step, onStep:next=>setCurrent(previous=>({...previous,[id]:next})), externalProgress:true}}
                    setTool={()=>{
                      if (!isHook) setCurrent(previous => ({...previous, phone:1}))
                      setEditing(previous=>({...previous,[id]:false}))
                      if (isHook && fieldsDestination) { onFieldsSaved?.(); return }
                      const next = isHook && (checked.phone || flow.status === 'active') ? 'hook' : 'phone'
                      setOpenChannel(next)
                      triggers.current[next]?.focus({ preventScroll: isHook })
                    }}/>
                </>}
              </div>
            </Card>
          </AccordionContent>
        </Accordion>
      })}
    </div>
}

const sample: Record<string,string> = {phone:'+7 (900) 000-00-00', name:'Анна', city:'Москва', yclid:'482915003', campaign:'Ремонт весной'}

function NumberedFlowList({items}: {items: readonly string[]}) {
  return <ol role="list" className="flow-numbered-list grid list-none gap-(--space-8)">
    {items.map((text, index) => <li key={text} className="flex items-start gap-(--space-8)">
      <span aria-hidden="true"><StepIndicator number={index + 1} /></span>
      <span>{text}</span>
    </li>)}
  </ol>
}

function FlowGuideTabs({guides, label}: {guides: readonly FlowGuide[]; label: string}) {
  return <Tabs defaultValue={guides[0].id} className="min-w-0">
    <TabsList variant="line" aria-label={label}>
      {guides.map(({id, title}) => <TabsTrigger key={id} value={id}>{title}</TabsTrigger>)}
    </TabsList>
    {guides.map(({id, steps, help}) => (
      <TabsContent key={id} value={id} className="rounded-(--radius-panel) bg-muted p-(--space-16)">
        <NumberedFlowList items={steps} />
        {help && <p className="mt-(--space-12)"><Link href={help.href} target="_blank" rel="noopener noreferrer">{help.label}</Link></p>}
      </TabsContent>
    ))}
  </Tabs>
}

export function ToolForm({flow, flows, editLine, editPool, tool, setTool, onSave, onCopy, onCancel, onConnectSnippet, inline, express, navigation, profileId, additionalSite, openCustomFields}: Props & {
  tool: Tool
  onCopy?: (value: string) => Promise<void>
  editPool?: boolean
  editLine?: PhoneLine
  onCancel?: () => void
  onConnectSnippet?: () => void
  inline?: boolean
  express?: boolean
  openCustomFields?: boolean
  additionalSite?: boolean
  profileId?: string
  navigation?: { step: number; onStep: (step: number) => void; externalProgress?: boolean }
}) {
  const c = flow.connection ?? {}
  const [localStep, setLocalStep] = useState(1)
  const step = navigation?.step ?? localStep
  const setStep = navigation?.onStep ?? setLocalStep
  const heightPanel = useRef<HTMLDivElement>(null)
  const previousHeight = useRef<number | null>(null)
  const content = useContentTransition<HTMLDivElement>(step)
  const leaving = useRef<Animation | null>(null)
  useLayoutEffect(() => () => {
    leaving.current?.cancel()
    leaving.current = null
  }, [step])
  const [message,setMessage] = useState('')
  const [map,setMap] = useState<Record<string,string>>(c.apiMap ?? {phone:'phone', name:'name', city:'city'})
  const [domainCheckOpen, setDomainCheckOpen] = useState(false)
  const [verifiedDomain, setVerifiedDomain] = useState<string>()
  useLayoutEffect(() => {
    const panel = heightPanel.current
    const from = previousHeight.current
    previousHeight.current = null
    if (!panel || from === null || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const to = panel.getBoundingClientRect().height
    if (from === to) return
    const styles = getComputedStyle(panel)
    const animation = panel.animate(
      [{height: from + 'px', overflow: 'clip'}, {height: to + 'px', overflow: 'clip'}],
      {duration: parseFloat(styles.getPropertyValue('--collapse-duration')), easing: styles.getPropertyValue('--overlay-ease').trim()},
    )
    return () => animation.cancel()
  }, [step])

  function changeStep(next: number) {
    if (next === step || leaving.current) return
    const advance = () => {
      previousHeight.current = heightPanel.current?.getBoundingClientRect().height ?? null
      setStep(next)
      setMessage('')
    }
    const element = content.current
    if (!element || !element.checkVisibility()) {
      advance()
      return
    }

    const styles = getComputedStyle(element)
    const exit = element.animate([{opacity: 1}, {opacity: 0.6}], {
      duration: parseFloat(styles.getPropertyValue('--interaction-color-duration')),
      easing: styles.getPropertyValue('--interaction-color-ease').trim(),
      fill: 'forwards',
    })
    leaving.current = exit
    exit.onfinish = () => { if (leaving.current === exit) advance() }
  }

  const receiveSetupEvent = useEffectEvent(() => {
    if (tool === 'hook') changeStep(3)
    if (tool === 'snippet') save(recordDemoSnippetVisit(c, additionalSite, verifiedDomain))
  })
  useEffect(() => {
    if ((tool !== 'hook' && tool !== 'snippet') || express || step !== 2 || domainCheckOpen) return

    // The preview simulates the incoming webhook or first site visit after five seconds.
    const timer = window.setTimeout(receiveSetupEvent, 5000)
    return () => window.clearTimeout(timer)
  }, [flow.id, tool, express, step, domainCheckOpen])

  function stepContent(children: ReactNode) {
    if (!navigation?.externalProgress) return children
    return <div ref={heightPanel} className="min-w-0">
      <div ref={content} className="flow-detail-stack flow-setup-step-content">{children}</div>
    </div>
  }

  function save(changes:Partial<FlowConnection>, details:Partial<Flow> = {}) {
    onSave({...flow,...details,connection:{...c,...changes}})
    setTool(null)
  }
  function progress(count:number, title:string) {
    if (navigation?.externalProgress) return <h3 className="flow-channel-step-title">{title}</h3>
    if (navigation) return <h2 className="setup-action-title">{title}</h2>
    return <Progress value={step * 100 / count}><ProgressLabel>Шаг {step} из {count} · {title}</ProgressLabel></Progress>
  }
  const cancelAction = onCancel && <FlowSetupCancelLink onCancel={onCancel} />
  function waitingFooter(label?: string) {
    if (!label && !cancelAction) return null
    return <div className="flow-setup-form-footer">
      <Separator />
      <div className="flow-detail-inline">
        {label && <div role="status" className="flex items-center gap-(--space-8) text-muted-foreground">
          <Spinner role="presentation" aria-hidden="true" aria-label={undefined} className="shrink-0" />
          <span>{label}</span>
        </div>}
        {cancelAction}
      </div>
    </div>
  }
  function actions(label:string, action?:()=>void, disabled=false, previousStep=step-1) {
    const buttons = <div className="flow-detail-inline">
      {step>1 && <Button variant="secondary" onClick={()=>changeStep(previousStep)}>Назад</Button>}
      <Button disabled={disabled} onClick={action}>{label}</Button>
      {cancelAction}
    </div>
    return navigation?.externalProgress
      ? <div className="flow-setup-form-footer"><Separator />{buttons}</div>
      : buttons
  }
  function copyBlock(value:string, copyLabel?:string) {
    async function copy() {
      if (onCopy) return onCopy(value)
      try {await navigator.clipboard.writeText(value);setMessage('Скопировано')}
      catch {setMessage('Выделите текст выше и скопируйте вручную')}
    }
    return <div className="flow-detail-stack">
      {inline ? <FlowCopyAddress value={value} copyLabel={copyLabel} onCopy={copy} /> : <>
        <code className="flow-detail-code break-all">{value}</code>
        <div><Button variant="secondary" size="sm" onClick={copy}>Скопировать</Button></div>
      </>}
      {message && <span role="status">{message}</span>}
    </div>
  }
  if (tool === 'hook') {
    const labels = {phone:'Телефон клиента',name:'Имя',city:'Город',yclid:'ID клика',campaign:'Кампания'}
    const saveFields = ()=>save({apiMap:map,phoneField:map.phone,channelChecked:true,received:true,apiDisconnected:false})
    const mappings = <>
      <div className="flow-detail-stack">
        {Object.entries(labels).map(([key,label])=><DropdownMenuSelect key={key} fullWidth label={label}
          value={map[key] ?? ''} options={[{value:'',label:'Пропустить'},...Object.entries(sample).map(([value,label])=>({value,label}))]}
          onValueChange={value=>setMap({...map,[key]:value})}/>)}
      </div>
      {map.phone!=='phone' && <p role="alert" className="text-destructive">Выберите поле с номером телефона клиента.</p>}
    </>
    const fieldsView = <>
      {express ? <details>
        <summary>Изменить поля заявки</summary>
        {mappings}
      </details> : mappings}
      <div className="flow-detail-stack"><strong>Так заявку увидит оператор</strong>
        <KeyValueTable rows={[['Телефон',sample[map.phone] ?? 'Не выбран'],['Имя',sample[map.name] ?? 'Новый контакт'],['Город',sample[map.city] ?? 'Нет города']]}/>
      </div>
    </>
    if (express) return <>
      <p>Вставьте этот адрес в поле «Вебхук» в настройках формы на сайте или в CRM.</p>
      {copyBlock(flowLink(flow))}
      {step === 1 ? <>
        <p className="supporting-text">Для проверки используйте пример заявки. Оператор не будет звонить клиенту.</p>
        {actions('Получить тестовую заявку', () => changeStep(2))}
      </> : <>
        {fieldsView}
        {actions('Подтвердить поля', saveFields, map.phone !== 'phone')}
      </>}
    </>
    const stepHeading = progress(channelSteps.hook.length, channelSteps.hook[step-1])
    if (step === 3) return stepContent(
      <WebhookFieldMapping openCustomFields={openCustomFields} connection={c} supportsSnippet={supportsFlowSnippet(flow.source)}
        heading={stepHeading} onBack={()=>changeStep(1)} onSave={save} onCancel={onCancel} onConnectSnippet={onConnectSnippet} />
    )
    return stepContent(<>
      <Dialog>
        <header className="flow-webhook-step-heading">
          {stepHeading}
          {step===1 && <DialogTrigger render={<Button variant="link" size="sm" className="flow-webhook-step-link relative h-auto border-0 px-0 [--button-font:var(--type-14)] before:absolute before:-inset-y-2 before:inset-x-0" />}>
            Пример запроса
          </DialogTrigger>}
          {step===2 && <FieldHint label="Можно ли вернуться к настройке позже?">
            {flow.status === 'active'
              ? 'Поток останется активным. К настройке можно вернуться позже'
              : <>Поток останется в разделе «{flowListTabs.unfinished.label}».<br />К настройке можно вернуться позже</>}
          </FieldHint>}
        </header>
        {step===1 && <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Пример запроса</DialogTitle></DialogHeader>
          <pre className="flow-detail-code whitespace-pre-wrap [overflow-wrap:anywhere]"><code className="font-mono">{[
            `curl -X POST '${flowLink(flow)}'`,
            "  -H 'Content-Type: application/json'",
            `  -d '{"name":"Иван","phone":"+79000000011","city":"Москва"}'`,
          ].join(' \\' + '\n')}</code></pre>
        </DialogContent>}
      </Dialog>
      {step===1 && <>
        <div className="grid min-w-0 gap-(--space-16)">
          <div className="flow-setup-intro-controls">
            <p>Откройте настройки формы на сайте или в CRM и вставьте этот адрес в разделе «Вебхук»:</p>
            {copyBlock(flowLink(flow))}
          </div>
          <FlowGuideTabs guides={webhookGuides} label="Площадка для подключения" />
        </div>
        {actions('Далее', () => changeStep(2))}
      </>}
      {step===2 && <>
        <p>
          Ждём данные с вашей формы. Чтобы завершить настройку, отправьте заявку с сайта.
          <br />
          Как только она поступит, откроется проверка полей
        </p>
        {flow.status === 'active' && c.channelChecked && !c.apiDisconnected &&
          <p className="text-muted-foreground">До сохранения изменений заявки поступают по прежним настройкам</p>}
        <div className="flow-detail-stack [&>div:last-child>[data-slot=skeleton]]:[mask-image:var(--placeholder-fade)]" aria-hidden="true">
          {['w-(--size-96)', 'w-(--size-40)', 'w-(--size-48)'].map((labelWidth) => (
            <div key={labelWidth} className="grid gap-(--space-4)">
              <div className="flex h-[1lh] items-center [font:var(--type-12)]">
                <Skeleton className={`h-(--placeholder-line-compact) ${labelWidth}`} />
              </div>
              <Skeleton className="h-(--control-default) rounded-(--radius-card)" />
            </div>
          ))}
        </div>
        {waitingFooter('Ждём тестовую заявку…')}
      </>}
    </>)
  }
  if (tool === 'phone') {
    return stepContent(<PhoneSetup flow={flow} flows={flows} edit={editLine} editPool={editPool}
      step={step} changeStep={changeStep} onConnectSnippet={onConnectSnippet}
      onCancel={onCancel} onCopy={onCopy} onSave={updated => {
        onSave(updated)
        setTool(null)
      }}/>)
  }
  if (tool === 'snippet') {
    const titles = optionalToolSteps.snippet
    const install = <div className="flow-setup-split">
      <div className="flow-detail-stack">
        {navigation?.externalProgress && <header className="flow-webhook-step-heading">{progress(titles.length, titles[0])}</header>}
        <div className="flow-setup-intro-controls">
          <p>Скопируйте код Fixly и выберите, на чём сделан ваш сайт</p>
          {copyBlock(snippetCode(flow.id), 'Скопировать код')}
        </div>
        <FlowGuideTabs guides={snippetGuides} label="Площадка для установки JS-сниппета" />
      </div>
      <aside className="flow-snippet-benefits grid gap-(--space-8)">
        <h4 className="flow-channel-step-title">Зачем устанавливать JS-сниппет</h4>
        <SnippetBenefits className="flow-snippet-benefits-list" />
      </aside>
    </div>
    const visitHeading = progress(titles.length, titles[1])
    const visitInstructions = <p className="text-muted-foreground">Опубликуйте изменения и откройте любую страницу сайта в браузере.<br />
      Как только Fixly получит первый визит, статус обновится автоматически</p>
    return stepContent(<>
      {step === 1 ? <>{install}{actions('Далее', () => changeStep(2))}</> : <>
        <SnippetDomainCheck heading={visitHeading} open={domainCheckOpen}
          onOpenChange={setDomainCheckOpen} onVerifiedDomainChange={setVerifiedDomain}>
          {visitInstructions}
        </SnippetDomainCheck>
        {waitingFooter(domainCheckOpen ? undefined : 'Ждём первый визит…')}
      </>}
    </>)
  }
  if (tool === 'counter') {
    const titles = optionalToolSteps.counter
    return stepContent(<>
      <MetricaSetup step={step} current={c.counter} heading={progress(titles.length, titles[step - 1])}
        actions={actions} onNext={() => changeStep(2)} onSave={counter => save({counter, counterAccessExpired:undefined})} />
      {c.counter && !inline && <div><Button variant="secondary" onClick={()=>save({counter:undefined, counterAccessExpired:undefined})}>Отключить Метрику</Button></div>}
    </>)
  }
  return stepContent(<PostbackSetup flow={flow} step={step} onStep={changeStep} profileId={profileId}
    heading={progress(postbackSteps.length, postbackSteps[step - 1])}
    actions={actions} save={save} onCopy={onCopy} />)
}
