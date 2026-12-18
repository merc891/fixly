import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ChartNoAxesCombined, CodeXml, PhoneCall, Send } from 'lucide-react'
import leadArt from '../../../assets/onboarding/step-lead.webp'
import phoneArt from '../../../assets/onboarding/step-telephony.png'
import trackingArt from '../../../assets/onboarding/step-tracking.png'
import snippetArt from '../../../assets/onboarding/step-js-snippet.png'
import postbackArt from '../../../assets/onboarding/step-postback-transfer.png'
import analyticsArt from '../../../assets/onboarding/step-metrica.png'
import { Card } from '@/components/ui/card'
import { Accordion, AccordionContent, AccordionHeader, AccordionTrigger } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CheckboxOption } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { FieldHint } from '@/components/ui/field-hint'
import { Input } from '@/components/ui/input'
import { Link } from '@/components/ui/link'
import { Progress, ProgressLabel } from '@/components/ui/progress'
import { RadioGroup, RadioGroupOption } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { StepIndicator } from '@/components/ui/step-indicator'
import { KeyValueTable } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DetailPanel } from '@/features/offers/offer-detail-panel'
import { useContentTransition } from '@/lib/use-content-transition'
import { flowLink, type Flow, type FlowConnection } from './flows-data'
import { ConnectedWebhook, FlowCopyAddress, FlowSetupCancelLink, WebhookFieldMapping } from './webhook-field-mapping'

const tools = {
  hook: { title: 'Приём заявок', image: leadArt, text: 'Передавайте заявки с формы или из CRM прямо операторам Fixly через вебхук.' },
  phone: { title: 'Телефония', image: phoneArt, text: 'Получите бесплатный номер или подключите свой, чтобы операторы отвечали на звонки клиентов.' },
  snippet: { title: 'JS-сниппет', icon: CodeXml, text: 'Код на сайте отсекает спам и помогает узнать, откуда пришёл клиент.' },
  postback: { title: 'Постбэки', icon: Send, text: 'Получайте статусы заявок и суммы выплат в своём трекере или CRM.' },
  tracking: { title: 'Коллтрекинг', icon: PhoneCall, text: 'Показывайте посетителям сайта разные номера, чтобы узнать, какая реклама привела к звонку.' },
  counter: { title: 'Яндекс Метрика', icon: ChartNoAxesCombined, text: 'Передавайте звонки и подтверждённые заявки в Метрику, чтобы реклама привлекала больше клиентов.' },
}
const setupDescriptions = {
  hook: 'Получайте заявки с форм сайта и CRM',
  phone: 'Получите номер Fixly или подключите свой',
}

const webhookGuides = [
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
      'В обработчике формы после проверки данных отправьте на этот адрес запрос POST. В теле запроса передайте номер телефона в поле phone. Имя и город можно передать в полях name и city.',
      'Нажмите «Далее» в Fixly и отправьте тестовую заявку с сайта, чтобы проверить, какие поля пришли.',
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
  const enabled = {hook:c.channelChecked, phone:c.phoneChecked, snippet:c.snippetSite, postback:c.postbacks, tracking:c.trackingPool, counter:c.counter}
  const ready = Boolean(enabled.hook && enabled.phone)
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

  function optionalPanel(id: 'snippet' | 'postback' | 'tracking' | 'counter') {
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
      {ready && <div className="flow-setup-launch"><Button onClick={()=>onSave({...flow, status:'active', draftProgress:undefined, connectedTool:'Вебхук и телефония'})}>Запустить поток</Button></div>}
    </> : <section className="flow-detail-grid" aria-label="Дополнительные инструменты">
      {optionalPanel('snippet')}{optionalPanel('postback')}{optionalPanel('tracking')}{optionalPanel('counter')}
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
  {id: 'snippet', image: snippetArt, description: 'Код для сайта, который отсеивает спам и определяет источник заявки'},
  {id: 'postback', image: postbackArt, description: 'Передают статусы заявок и суммы выплат в ваш трекер или CRM'},
  {id: 'tracking', image: trackingArt, description: 'Подменяет номер на сайте, чтобы показать, какая реклама привела к звонку'},
  {id: 'counter', image: analyticsArt, description: 'Передаёт звонки и подтверждённые заявки в отчёты Яндекс Метрики'},
] as const

export function OptionalFlowTools({flow, flows, onSave, onCopy}: Pick<Props, 'flow' | 'flows' | 'onSave'> & {
  onCopy: (value: string) => Promise<void>
}) {
  const headingId = useId()
  const [tool, setTool] = useState<Tool | null>(null)
  const connection = flow.connection ?? {}
  const enabled = {
    snippet: connection.snippetSite,
    postback: connection.postbacks,
    tracking: connection.trackingPool,
    counter: connection.counter,
  }

  return <>
    <section className="dashboard-setup" aria-labelledby={headingId}>
      <header className="dashboard-setup-header">
        <h2 id={headingId}>Подключите дополнительно</h2>
      </header>
      <ul className="flow-setup-track flow-optional-tools">
        {optionalToolCards.map(({id, image, description}) => {
          const title = tools[id].title
          const action = enabled[id] ? 'Настроить' : 'Подключить'
          return <li key={id}>
            <Card className="dashboard-setup-card flow-setup-card" data-step={id}>
              <div className="dashboard-setup-art">
                <img src={image} alt=""/>
                {enabled[id] && <div className="flow-optional-status"><Badge variant="white">Готово</Badge></div>}
              </div>
              <h3>{title}</h3>
              <p className="supporting-text">{description}</p>
              <Button size="sm" className="flow-setup-card-action" variant={enabled[id] ? 'secondary' : 'default'}
                aria-label={action + ' · ' + title} onClick={()=>setTool(id)}>{action}</Button>
            </Card>
          </li>
        })}
      </ul>
    </section>
    <FlowToolDialog flow={flow} flows={flows} onSave={onSave} onCopy={onCopy} tool={tool} setTool={setTool}/>
  </>
}

const channelSteps = {
  hook: ['Подключите форму', 'Отправьте тестовую заявку', 'Заявка получена, проверьте поля'],
  phone: ['Выберите номер', 'Проверка связи'],
}

export function FlowConnectionSetup({flow, flows, onSave, onCopy}: Pick<Props, 'flow' | 'flows' | 'onSave'> & {
  onCopy: (value: string) => Promise<void>
}) {
  const titleId = useId()
  const [editing, setEditing] = useState({hook:false, phone:false})
  const [current, setCurrent] = useState({hook:1, phone:1})
  const [openChannel, setOpenChannel] = useState<'hook' | 'phone'>('hook')
  const triggers = useRef<Partial<Record<'hook' | 'phone', HTMLButtonElement | null>>>({})
  const checked = {hook:Boolean(flow.connection?.channelChecked && !flow.connection.apiDisconnected), phone:Boolean(flow.connection?.phoneChecked)}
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

  const steps = ['hook', 'phone'] as const
  const ready = steps.every(id => checked[id] && !editing[id])

  return <>
    <div id="flow-setup" className="flow-setup-panel">
      {steps.map((id, index) => {
        const isHook = id === 'hook'
        const other = isHook ? 'phone' : 'hook'
        const complete = checked[id] && !editing[id]
        const heading = `${titleId}-${id}`
        const step = current[id]
        const cancelEdit = editing[id] ? () => {
          setEditing(previous => ({...previous, [id]: false}))
          triggers.current[id]?.focus({preventScroll: true})
        } : undefined
        const count = channelSteps[id].length
        const open = openChannel === id
        const title = isHook ? 'Подключите заявки с форм' : 'Настройте телефонию'
        return <Accordion key={id} render={<section />} aria-labelledby={heading}
          className="flow-detail-setup-panel flow-setup-accordion" open={open}
          onOpenChange={next => setOpenChannel(next ? id : other)}>
          <AccordionHeader className="flow-setup-channel-heading">
            <h2 id={heading}>
              <StepIndicator number={index + 1} complete={checked[id]}/>
              <span className="flow-setup-channel-title">
                <span className={complete ? 'text-(--text-caption)' : undefined}>{title}</span>
                <Badge variant="white" className={checked[id] ? 'text-(--text-success)' : undefined}>
                  {checked[id] ? 'Подключена' : 'Не подключена'}
                </Badge>
              </span>
            </h2>
            {!complete && <Progress className="flow-channel-progress" value={step} max={count}>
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
                  }} /> : complete ? <>
                  <p>{flow.phones?.[0]}</p>
                  <div><Button size="sm" variant="secondary" onClick={()=>{
                    setCurrent(previous=>({...previous,[id]:1}))
                    setEditing(previous=>({...previous,[id]:true}))
                  }}>Изменить</Button></div>
                </> : <>
                  <ToolForm flow={flow} flows={flows} tool={id} onSave={updated => {
                    if (isHook && step === 3 && updated.connection?.channelChecked && checked.phone) {
                      submittedHeight.current = webhookPanel.current?.getBoundingClientRect().height ?? null
                    }
                    onSave(updated)
                  }} onCopy={onCopy} inline
                    onCancel={cancelEdit}
                    navigation={{step, onStep:next=>setCurrent(previous=>({...previous,[id]:next})), externalProgress:true}}
                    setTool={()=>{
                      setEditing(previous=>({...previous,[id]:false}))
                      const next = isHook
                        ? (checked.phone ? 'hook' : 'phone')
                        : (checked.hook && !editing.hook ? 'phone' : 'hook')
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
    <div className="flex justify-end">
      <Button disabled={!ready} onClick={()=>onSave({...flow, status:'active', draftProgress:undefined, connectedTool:'Вебхук и телефония'})}>
        Подключить поток
      </Button>
    </div>
  </>
}

const sample: Record<string,string> = {phone:'+7 (900) 000-00-00', name:'Анна', city:'Москва', yclid:'482915003', campaign:'Ремонт весной'}
const events = ['В обработке','Подтверждён','Отклонён','Визит назначен']
const counters = ['Сайт услуг · 84210650', 'Страница заказа · 84210651']

export function ToolForm({flow, flows, tool, setTool, onSave, onCopy, onCancel, inline, express, navigation}: Props & {
  tool: Tool
  onCopy?: (value: string) => Promise<void>
  onCancel?: () => void
  inline?: boolean
  express?: boolean
  navigation?: { step: number; onStep: (step: number) => void; externalProgress?: boolean }
}) {
  const c = flow.connection ?? {}
  const [localStep, setLocalStep] = useState(1)
  const step = navigation?.step ?? localStep
  const setStep = navigation?.onStep ?? setLocalStep
  const heightPanel = useRef<HTMLDivElement>(null)
  const previousHeight = useRef<number | null>(null)
  const content = useContentTransition<HTMLDivElement>(step)
  const [message,setMessage] = useState('')
  const [map,setMap] = useState<Record<string,string>>(c.apiMap ?? {phone:'phone', name:'name', city:'city'})
  const [own,setOwn] = useState(flow.phoneTool === 'Свой номер')
  const [phone,setPhone] = useState(own ? flow.phones?.[0] ?? '' : '')
  const [site,setSite] = useState(c.snippetSite ?? '')
  const [pool,setPool] = useState(String(c.trackingPool ?? 3))
  const [counter,setCounter] = useState(c.counter ?? counters[0])
  const [url,setUrl] = useState(c.postbackUrl ?? '')
  const [method,setMethod] = useState(c.postbackMethod ?? 'GET')
  const [selected,setSelected] = useState(c.postbackEvents ?? [events[1]])
  const [fields,setFields] = useState<Record<string,string>>(c.postbackFields ?? {subid:'ID клика',status:'Статус',payout:'Выплата'})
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
    previousHeight.current = heightPanel.current?.getBoundingClientRect().height ?? null
    setStep(next)
    setMessage('')
  }

  const receiveTestApplication = useEffectEvent(() => changeStep(3))
  useEffect(() => {
    if (tool !== 'hook' || express || step !== 2) return

    // The preview simulates an incoming webhook after five seconds, as in the HTML prototype.
    const timer = window.setTimeout(receiveTestApplication, 5000)
    return () => window.clearTimeout(timer)
  }, [flow.id, tool, express, step])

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
  const cancelAction = onCancel && (tool !== 'phone' || step !== 1) && <FlowSetupCancelLink onCancel={onCancel} />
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
  function copyBlock(value:string) {
    async function copy() {
      if (onCopy) return onCopy(value)
      try {await navigator.clipboard.writeText(value);setMessage('Скопировано')}
      catch {setMessage('Выделите текст выше и скопируйте вручную')}
    }
    return <div className="flow-detail-stack">
      {inline ? <FlowCopyAddress value={value} onCopy={copy} /> : <>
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
      <WebhookFieldMapping connection={c} heading={stepHeading} onBack={()=>changeStep(1)} onSave={save} onCancel={onCancel} />
    )
    return stepContent(<>
      <Dialog>
        <header className={step === 1 ? 'flow-webhook-step-heading flow-webhook-start-heading' : 'flow-webhook-step-heading'}>
          {stepHeading}
          {step===1 && <DialogTrigger render={<Button variant="link" size="sm" className="flow-webhook-step-link relative h-auto border-0 px-0 [--button-font:var(--type-14)] before:absolute before:-inset-y-2 before:inset-x-0" />}>
            Пример запроса
          </DialogTrigger>}
          {step===2 && <FieldHint label="Можно ли вернуться к настройке позже?">
            Поток останется в разделе «Незавершённые».
            <br />
            К настройке можно вернуться позже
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
          <div className="flow-webhook-address grid min-w-0 gap-(--space-8)">
            <p>Откройте настройки формы на сайте или в CRM и вставьте этот адрес в разделе «Вебхук»:</p>
            {copyBlock(flowLink(flow))}
          </div>
          <Tabs defaultValue="tilda" className="flow-webhook-guide min-w-0">
            <TabsList variant="line" aria-label="Площадка для подключения">
              {webhookGuides.map(({ id, title }) => <TabsTrigger key={id} value={id}>{title}</TabsTrigger>)}
            </TabsList>
            {webhookGuides.map(({ id, steps, help }) => (
              <TabsContent key={id} value={id} className="rounded-(--radius-panel) bg-muted p-(--space-16)">
                <ol role="list" className="grid list-none gap-(--space-8)">
                  {steps.map((text, index) => (
                    <li key={text} className="flex items-start gap-(--space-8)">
                      <span aria-hidden="true"><StepIndicator number={index + 1} /></span>
                      <span>{text}</span>
                    </li>
                  ))}
                </ol>
                {help && <p className="mt-(--space-12)"><Link href={help.href} target="_blank" rel="noopener noreferrer">{help.label}</Link></p>}
              </TabsContent>
            ))}
          </Tabs>
        </div>
        {actions('Далее', () => changeStep(2))}
      </>}
      {step===2 && <>
        <p>
          Ждём данные с вашей формы. Чтобы завершить настройку, отправьте заявку с сайта.
          <br />
          Как только она поступит, откроется проверка полей
        </p>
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
        <div className="flow-setup-form-footer">
          <Separator />
          <div className="flow-detail-inline">
            <div role="status" className="flex items-center gap-(--space-8) text-muted-foreground">
              <Spinner role="presentation" aria-hidden="true" aria-label={undefined} className="shrink-0" />
              <span>Ждём тестовую заявку…</span>
            </div>
            {cancelAction}
          </div>
        </div>
      </>}
    </>)
  }
  if (tool === 'phone') {
    const digits = (value:string)=>value.replace(/\D/g,'').replace(/^8/,'7')
    const taken = (value:string)=>flows.some(item=>item.id!==flow.id && item.status!=='archive' && item.phones?.some(number=>digits(number)===digits(value)))
    const available = ['+7 (495) 790-15-62','+7 (495) 640-22-18','+7 (499) 350-71-40'].find(value=>!taken(value))
    const number = own ? phone.trim() : available
    const valid = number && /^[+\d ()-]+$/.test(number) && /^7\d{10}$/.test(digits(number)) && !taken(number)
    return stepContent(<>
      {!express && progress(channelSteps.phone.length, channelSteps.phone[step-1])}
      {(express || step===1) && <>
        <RadioGroup variant="filled-cards" aria-label="Номер" value={own?'own':'free'} onValueChange={value=>setOwn(value==='own')}>
          <RadioGroupOption value="free" description="Fixly подберёт свободный номер для этого потока">Получить бесплатный номер</RadioGroupOption>
          <RadioGroupOption value="own" description="Настройте переадресацию у своего оператора">Подключить свой номер</RadioGroupOption>
        </RadioGroup>
        {!express && actions('Далее')}
      </>}
      {(express || step===2) && <>
        {own ? <>
          <div className="cp-field"><label htmlFor="own-phone">Ваш номер</label><Input id="own-phone" type="tel" placeholder="+7 (900) 000-00-00" value={phone} onChange={e=>setPhone(e.target.value)}/></div>
          {phone && !valid && <p role="alert">{taken(phone)?'Этот номер уже занят другим потоком':'Введите номер из 11 цифр с кодом страны +7'}</p>}
          <p>В личном кабинете оператора включите переадресацию по SIP на этот адрес. Сохраните передачу номера звонящего.</p>
          {copyBlock('sip:flow'+flow.id+'@calls.fixly.example')}
        </> : <strong>{available ?? 'Свободных номеров нет. Выберите свой номер.'}</strong>}
        {number && <p>После проверки разместите номер в объявлении или на сайте.</p>}
        {actions('Проверить связь',()=>{if(number) save({phoneChecked:true},{phones:[number],phoneTool:own?'Свой номер':'Номер системы'})},!valid)}
      </>}
    </>)
  }
  if (tool === 'snippet') {
    const valid = /^(https?:\/\/)?[\wа-яё-]+(\.[\wа-яё-]+)+\/?$/i.test(site.trim())
    return <>
      <p>Передайте код специалисту или вставьте его в настройки сайта перед закрывающим тегом &lt;/head&gt;. Опубликуйте изменения и откройте сайт.</p>
      {copyBlock('<script defer src="https://fixly.example/site/'+flow.id+'.js"></script>')}
      <label className="cp-field">Адрес сайта<Input placeholder="site.ru" value={site} onChange={e=>setSite(e.target.value)}/></label>
      {site && !valid && <p role="alert">Укажите домен, например site.ru</p>}
      {actions('Проверить установку',()=>save({snippetSite:site.trim()}),!valid)}
    </>
  }
  if (tool === 'tracking') {
    return <>
      <p>Для подмены нужны телефония и код на сайте. Один и тот же код помогает отсекать спам и связывать звонки с визитами.</p>
      {!c.phoneChecked && <Button onClick={()=>setTool('phone')}>Подключить телефонию</Button>}
      {!c.snippetSite && <Button variant="secondary" onClick={()=>setTool('snippet')}>Установить JS-сниппет</Button>}
      {c.phoneChecked && c.snippetSite && <>
        <DropdownMenuSelect fullWidth label="Сколько номеров использовать" options={['3','5','10']} value={pool} onValueChange={setPool}/>
        <p>Основной номер останется доступен, если все подменные номера заняты.</p>
        {actions('Включить подмену',()=>save({trackingPool:Number(pool)}))}
      </>}
    </>
  }
  if (tool === 'counter') {
    return <>
      {progress(2,step===1?'Доступ к Метрике':'Выбор счётчика')}
      {step===1 ? <>
        {c.counter && <strong>Подключён счётчик «{c.counter}»</strong>}
        <p>Войдите в аккаунт Яндекса, где хранится счётчик сайта. Разрешите редактирование, чтобы Fixly мог создать цели и передавать обращения.</p>
        {actions('Войти через Яндекс',()=>changeStep(2))}
      </> : <>
        <RadioGroup aria-label="Счётчик" variant="filled-cards" value={counter} onValueChange={setCounter}>
          {counters.map((name,i)=><RadioGroupOption key={name} value={name} description={i?'Доступ на редактирование':'Вы владелец'}>{name}</RadioGroupOption>)}
          <RadioGroupOption disabled value="view" description="Только просмотр. Для создания целей нужен доступ на редактирование">Другой сайт · 84210652</RadioGroupOption>
        </RadioGroup>
        <p>В счётчике появятся цели «Звонок» и «Квал лид» для заявок, которые подтвердил оператор.</p>
        {actions('Подключить счётчик',()=>save({counter}))}
      </>}
      {c.counter && <Button variant="secondary" onClick={()=>save({counter:undefined})}>Отключить Метрику</Button>}
    </>
  }
  const examples: Record<string,string> = {'ID клика':'482915003','Статус':selected[0],'Выплата':'1450','Город':'Москва','ID заявки':'1042'}
  for (const tag of c.customFieldsEnabled === false ? [] : c.customFields ?? []) {
    examples['Метка · ' + tag.name] = c.testFields?.[tag.source] ?? ''
  }
  const data = Object.entries(fields)
  const validUrl = /^https?:\/\//i.test(url) && URL.canParse(url)
  const valid = validUrl && selected.length>0 && data.some(([,value])=>value) && data.every(([,value])=>value!=='')
  function readAddress(value:string) {
    setUrl(value)
    if (!URL.canParse(value) || !value.includes('?')) return
    const address = new URL(value)
    const known:Record<string,string> = {subid:'ID клика',click_id:'ID клика',status:'Статус',payout:'Выплата',city:'Город',lead_id:'ID заявки'}
    const params = [...address.searchParams.keys()]
    if (!params.length) return
    setFields(Object.fromEntries(params.map(key=>[key,known[key.toLowerCase()] ?? ''])))
    setUrl(address.origin+address.pathname)
  }
  return <>
    {progress(2,step===1?'Адрес и события':'Проверка отправки')}
    {step===1 ? <>
      <label className="cp-field">Адрес из трекера или CRM<Input placeholder="https://tracker.example/status" value={url} onChange={e=>readAddress(e.target.value)}/></label>
      {url && !validUrl && <p role="alert">Вставьте полный адрес с https:// или http://</p>}
      <fieldset className="grid gap-2"><legend className="mb-2">Когда отправлять</legend>
        {events.map(event=><CheckboxOption key={event} checked={selected.includes(event)}
          onCheckedChange={checked=>setSelected(checked?[...selected,event]:selected.filter(item=>item!==event))}>{event}</CheckboxOption>)}
      </fieldset>
      <div className="flow-detail-stack"><strong>Какие данные отправлять</strong>
        <p>Для каждого параметра трекера выберите значение из заявки.</p>
        {data.map(([key,value])=><DropdownMenuSelect key={key} fullWidth label={'Параметр «'+key+'»'} options={['Не передавать',...Object.keys(examples)]}
          placeholder="Выберите данные" value={value} onValueChange={next=>setFields({...fields,[key]:next})}/>)}
        <DropdownMenuSelect fullWidth label="Способ отправки" options={['GET','POST']} value={method} onValueChange={setMethod}/>
      </div>
      {actions('Посмотреть пример',()=>changeStep(2),!valid || data.every(([,value])=>value==='Не передавать'))}
    </> : <>
      <p>Пример данных для события «{selected[0]}»</p>
      <KeyValueTable rows={data.filter(([,value])=>value!=='Не передавать').map(([key,value])=>[key,examples[value]])}/>
      {actions('Подключить постбэки',()=>save({postbacks:true,postbackMethod:method,postbackUrl:url,postbackEvents:selected,postbackFields:fields}))}
    </>}
    {c.postbacks && <Button variant="secondary" onClick={()=>save({postbacks:false,postbackEvents:undefined})}>Отключить постбэки</Button>}
  </>
}
