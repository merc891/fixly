import { useId, useState, type ReactNode } from 'react'
import { FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupOption } from '@/components/ui/radio-group'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Drawer, DrawerBody, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { demoFlows } from '@/features/flows/flows-data'
import { MappingFields, PostbackSetup } from '@/features/flows/postback-setup'
import { exampleRequest, initialPostback, mappingErrors, parseAddress, postbackSteps, sourcesFor, statuses, type Postback } from '@/features/flows/postback-data'
import { PostbackMethod, PostbackRequest, PostbackReview, postbackPanel } from '@/features/flows/postback-review'
import { sitePath } from '@/lib/site-path'
import '@/styles/flow-detail.css'

const modes = [
  { id: 'drawer', label: 'Боковая панель', description: 'На шаге проверки есть одна ссылка. Она открывает список статусов в боковой панели, где можно настроить несколько исключений подряд.' },
  { id: 'routing', label: 'На шаге проверки', description: 'На третьем шаге выберите способ отправки общего запроса. Для отдельных статусов можно задать исключения и сразу проверить результат.' },
  { id: 'context', label: 'Из примера запроса', description: 'Выберите статус в блоке проверки. Рядом с его запросом можно открыть настройки именно этого статуса и сразу увидеть результат.' },
  { id: 'connected', label: 'После подключения', description: 'Сначала подключите общий постбэк. Затем на вкладке «По статусам» можно задать исключения, когда они понадобятся.' },
] as const
type Mode = typeof modes[number]['id']
const baseFlow = demoFlows[0]
const sources = sourcesFor(baseFlow)
const initial = initialPostback({postbackUrl:'https://tracker.example/postback?subid={subid}&status={status}&payout={payout}'}, sources)

function RequestWizard({config, events, scope, ruleFor, selectedEvent, onSelectEvent, update, finish, cancel}: {
  config: Postback
  events: string[]
  selectedEvent?: string
  onSelectEvent?: (event: string) => void
  scope?: ReactNode
  ruleFor?: (event: string) => Postback | undefined
  update: (patch: Partial<Postback>) => void
  finish: () => void
  cancel?: () => void
}) {
  const [stage, setStage] = useState(scope ? 3 : 1)
  const [submitted, setSubmitted] = useState(false)
  const [kind, setKind] = useState<'form' | 'call'>('form')
  const example = {kind, event:selectedEvent ?? events[0]}
  const id = useId()
  const commonEvents = events.filter(event => !ruleFor?.(event))
  const preview = ruleFor?.(example.event) ?? config
  const parsed = parseAddress(config.url.trim(), sources)
  function advance() {
    setSubmitted(true)
    if (stage === 1) {
      if (!parsed) return
      update(parsed.rows.length ? parsed : {url:parsed.url})
    }
    if (stage === 2 && (!config.rows.length || config.rows.some(row => {
      const error = mappingErrors(row, config.rows, sources)
      return error.name || error.source || (row.source === 'status' && config.codesEnabled !== false &&
        commonEvents.some(event => !(config.codes[event] ?? event).trim()))
    }))) return
    setSubmitted(false)
    if (stage === 3) finish()
    else setStage(stage + 1)
  }
  return <div className="postback-setup flow-detail-stack grid-cols-1">
    <header className="flex items-center justify-between gap-(--space-8)">
      <h2 className="[font:var(--type-16)] text-heading">{['Укажите адрес', 'Свяжите поля', 'Проверьте запрос'][stage-1]}</h2>
      <span className="supporting-text whitespace-nowrap">Шаг {stage} из 3</span>
    </header>
    {stage === 1 && <>
      <section className={postbackPanel}>
        <h3 className="flow-channel-step-title">{scope ? 'Общий запрос' : 'Запрос для статуса'}</h3>
        <div className="grid gap-(--space-4)">
          <Label htmlFor={id}>Адрес трекера или CRM</Label>
          <Input id={id} type="url" value={config.url} onChange={e => update({url:e.target.value})}
            aria-invalid={submitted && !parsed || undefined} aria-describedby={submitted && !parsed ? id+'-error' : undefined}/>
          {submitted && !parsed && <FieldError id={id+'-error'}>Введите полный адрес с https:// или http://</FieldError>}
        </div>
      </section>
    </>}
    {stage === 2 && <MappingFields config={config} events={commonEvents} sources={sources} update={update}
      heading={null} separateNote={null} submitted={submitted} imported={false} unknown={0}/>}
    {stage === 3 && <PostbackReview config={preview} sources={sources} events={events}
      showMethod={false} heading={null} note={<>
        <section className={postbackPanel}>
          <h3 className="flow-channel-step-title">{scope ? 'Способ отправки общего запроса' : 'Способ отправки'}</h3>
          <PostbackMethod value={config.method} onChange={method => update({method})}/>
        </section>
        {scope}
      </>} example={example} onExampleChange={next => {setKind(next.kind); onSelectEvent?.(next.event)}}
      update={update} />}
    <Separator/>
    <div className="flow-detail-inline">
      {stage > 1 && <Button variant="secondary" onClick={() => {setSubmitted(false); setStage(stage - 1)}}>Назад</Button>}
      <Button onClick={advance}>{stage === 3 ? (scope ? 'Подключить постбэки' : 'Сохранить') : 'Далее'}</Button>
      {cancel && <Button variant="link" onClick={cancel}>Отмена</Button>}
    </div>
  </div>
}

function Scenario({mode}: {mode: Mode}) {
  const [common, setCommon] = useState(initial)
  const [rules, setRules] = useState<Record<string, Postback>>({})
  const [editing, setEditing] = useState('')
  const [step, setStep] = useState(1)
  const [drawer, setDrawer] = useState(false)
  const [connected, setConnected] = useState(false)
  const [example, setExample] = useState({kind:'form' as 'form' | 'call', event:statuses[2]})
  const [view, setView] = useState('common')
  const count = Object.keys(rules).length
  const flow = {...baseFlow, connection:{postbackConfig:common, postbackOverrides:rules}}
  const effective = rules[example.event] ?? common
  const start = (event: string) => { setStep(1); setEditing(event) }
  const linkStyle = 'px-0 justify-self-start h-auto [font:var(--type-14)]'
  const editor = editing && <div className="flow-detail-stack grid-cols-1">
    <PostbackSetup flow={flow} step={step} onStep={setStep} separate={editing} inlineStatus
      heading={<div className="flex flex-wrap items-baseline justify-between gap-(--space-8) w-full">
        <h3 className="flow-channel-step-title">{step === 1 ? 'Укажите адрес' : postbackSteps[step-1]}</h3>
        <span className="supporting-text">Шаг {step} из 3</span>
      </div>}
      save={patch => {
        if (patch.postbackOverrides) setRules(patch.postbackOverrides)
        setEditing('')
      }}
      actions={(label, action) => <div className="flow-detail-stack">
        <Separator/>
        <div className="flow-detail-inline">
          {step > 1 && <Button variant="secondary" onClick={() => setStep(step-1)}>Назад</Button>}
          <Button onClick={action}>{step === 3 ? 'Сохранить' : label}</Button>
          <Button variant="link" onClick={() => setEditing('')}>Отмена</Button>
        </div>
      </div>}/>
  </div>

  function resetRule(event: string) {
    setRules(previous => {
      const updated = {...previous}
      delete updated[event]
      return updated
    })
  }
  const canEdit = (event: string) => Boolean(rules[event]) || count < statuses.length - 1
  const list = <div className="grid gap-(--space-8)">
    {statuses.map(event => <div key={event} className="flex flex-wrap items-center justify-between gap-(--space-8) rounded-(--radius-card) bg-muted p-(--space-16)">
      <div className="min-w-0">
        <h3 className="flow-channel-step-title">{event}</h3>
        <p className="supporting-text break-all">{rules[event] ? rules[event].method + ' ' + rules[event].url : 'Общий постбэк'}</p>
      </div>
      <div className="flow-detail-inline">
        {rules[event] && <Button variant="link" size="sm" onClick={() => resetRule(event)}>Вернуть общий</Button>}
        <Button size="sm" variant="white" disabled={!canEdit(event)} onClick={() => start(event)}>{rules[event] ? 'Изменить' : 'Настроить'}</Button>
      </div>
    </div>)}
    {count === statuses.length - 1 && <p className="supporting-text">Для одного статуса сохраняется общий постбэк</p>}
  </div>

  if (mode === 'connected' && connected) return <Tabs value={view} onValueChange={value => { setView(String(value)); setEditing('') }} className="gap-(--space-16)">
    <h2 className="[font:var(--type-16)] text-heading">Постбэки подключены</h2>
    <TabsList variant="line" aria-label="Настройки постбэков"><TabsTrigger value="common">Общий запрос</TabsTrigger><TabsTrigger value="rules">По статусам{count > 0 && ' · ' + count}</TabsTrigger></TabsList>
    <TabsContent value="common"><section className={postbackPanel}><PostbackRequest method={common.method} request={exampleRequest(common,sources,example.event,example.kind)}/></section></TabsContent>
    <TabsContent value="rules">{editing ? <div className="flow-detail-stack"><h2 className="[font:var(--type-16)]">{editing}</h2>{editor}</div> : list}</TabsContent>
  </Tabs>

  return <div className="flow-detail-stack grid-cols-1">
    <div className="flex flex-wrap items-center justify-between gap-(--space-8)">
      <h2 className="[font:var(--type-16)] text-heading">Проверьте запрос</h2>
      {mode === 'drawer' && <Drawer open={drawer} onOpenChange={open => {setDrawer(open); if (!open) setEditing('')}}>
        <DrawerTrigger render={<Button variant="link" className={linkStyle}/>}>Настройки по статусам{count > 0 && ' · ' + count}</DrawerTrigger>
        <DrawerContent><DrawerHeader><DrawerTitle>{editing || 'Настройки по статусам'}</DrawerTitle></DrawerHeader>
          <DrawerBody>{editor || list}</DrawerBody>
        </DrawerContent>
      </Drawer>}
    </div>
    {mode === 'context' ? <section className={postbackPanel}>
      <PostbackContext example={example} select={event => setExample({...example,event})} config={effective}/>
      <div className="flow-detail-inline">
        <Button size="sm" variant="white" disabled={!canEdit(example.event)} onClick={() => start(example.event)}>{rules[example.event] ? 'Изменить настройки статуса' : 'Настроить этот статус'}</Button>
        {rules[example.event] && <Button variant="link" size="sm" onClick={() => resetRule(example.event)}>Вернуть общий</Button>}
      </div>
      {!canEdit(example.event) && <p className="supporting-text">Для этого статуса сохраняется общий постбэк</p>}
      <Dialog open={Boolean(editing)} onOpenChange={open => {if (!open) setEditing('')}}>
        <DialogContent className="max-w-2xl"><DialogTitle>{editing}</DialogTitle>{editor}</DialogContent>
      </Dialog>
    </section> : <PostbackReview config={common} update={patch => setCommon({...common,...patch})} events={statuses.filter(event => !rules[event])}
      sources={sources} heading={null} note={null} example={{...example,event:rules[example.event] ? statuses.find(event => !rules[event])! : example.event}} onExampleChange={setExample}/>}
    <Separator/>
    <div className="flow-detail-inline">
      {connected ? <span role="status" className="flow-channel-step-title">Постбэки подключены</span> : <Button onClick={() => setConnected(true)}>Подключить постбэки</Button>}
    </div>
  </div>
}


function ReviewSettings() {
  const [common, setCommon] = useState(initial)
  const [rules, setRules] = useState<Record<string, Postback>>({})
  const [scope, setScope] = useState<'all' | 'custom'>('all')
  const [selectedEvent, setSelectedEvent] = useState(statuses[2])
  const [event, setEvent] = useState('')
  const [draft, setDraft] = useState(initial)
  const [connected, setConnected] = useState(false)
  const close = () => setEvent('')
  const count = Object.keys(rules).length
  const selector = <section className={postbackPanel}>
    <h3 className="flow-channel-step-title">Как отправлять статусы</h3>
    <RadioGroup<'all' | 'custom'> variant="white-cards" aria-label="Как отправлять статусы" value={scope} onValueChange={setScope}>
      <RadioGroupOption value="all" description="Использовать общий адрес, способ отправки и поля">Одинаково для всех</RadioGroupOption>
      <RadioGroupOption value="custom" description="Задать исключения. Остальные статусы используют общий запрос">По статусам</RadioGroupOption>
    </RadioGroup>
    {scope === 'custom' && <div className="grid gap-(--space-4)">
      {statuses.map(status => <div key={status} className="flex flex-wrap items-center justify-between gap-(--space-8) rounded-(--radius-card) bg-card p-(--space-12)">
        <div className="min-w-0"><h4 className="flow-channel-step-title">{status}</h4>
          <p className="supporting-text break-all">{rules[status] ? rules[status].method+' '+rules[status].url : 'Общий запрос'}</p></div>
        <Button size="sm" variant="secondary" disabled={!rules[status] && count === statuses.length - 1}
          onClick={() => {setDraft(rules[status] ?? common); setEvent(status)}}>{rules[status] ? 'Изменить' : 'Настроить'}</Button>
      </div>)}
      {count === statuses.length - 1 && <p className="supporting-text">Для одного статуса сохраняется общий запрос</p>}
    </div>}
  </section>
  if (connected) return <div className="flow-detail-stack justify-items-start" role="status">
    <h2 className="[font:var(--type-16)] text-heading">Постбэки подключены</h2>
    <p>{scope === 'custom' && count ? 'Статусы со своими настройками · '+Object.keys(rules).join(', ') : 'Все статусы используют общий запрос'}</p>
    <Button variant="secondary" onClick={() => setConnected(false)}>Изменить настройки</Button>
  </div>
  return <>
    <RequestWizard config={common} events={statuses} update={patch => setCommon({...common,...patch})} scope={selector}
      selectedEvent={selectedEvent} onSelectEvent={setSelectedEvent}
      ruleFor={status => scope === 'custom' ? rules[status] : undefined} finish={() => setConnected(true)}/>
    <Drawer open={Boolean(event)} onOpenChange={open => {if (!open) close()}}>
      <DrawerContent><DrawerHeader><DrawerTitle>{event}</DrawerTitle></DrawerHeader>
        <DrawerBody>{event && <RequestWizard key={event} config={draft} events={[event]} update={patch => setDraft({...draft,...patch})}
          finish={() => {setRules({...rules,[event]:draft}); setSelectedEvent(event); close()}} cancel={close}/>}
          {rules[event] && <Button className="mt-(--space-16)" variant="link" onClick={() => {
            const next = {...rules}
            delete next[event]
            setRules(next)
            close()
          }}>Вернуть общий запрос</Button>}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  </>
}

function PostbackContext({example, select, config}: {example: {kind:'form' | 'call'; event:string}; select:(event:string) => void; config:Postback}) {
  return <>
    <h3 className="flow-channel-step-title">Что получит трекер</h3>
    <div className="max-w-(--dropdown-menu-width)"><DropdownMenuSelect fullWidth label="Статус" options={statuses} value={example.event} onValueChange={select}/></div>
    <PostbackRequest method={config.method} request={exampleRequest(config,sources,example.event,example.kind)}/>
  </>
}

export default function PostbackStatusOptions() {
  return <main id="main" className="mx-auto max-w-6xl px-(--space-16) py-(--space-32) sm:px-(--space-24)">
    <a className="text-primary" href={sitePath('/preview/flows/1093')}>← К потоку</a>
    <h1 className="mt-(--space-24) mb-(--space-16) text-heading [font:var(--type-24)]">Варианты настройки статусов постбэка</h1>
    <Tabs defaultValue={new URLSearchParams(location.search).get('variant') === 'routing' ? 'routing' : 'drawer'} className="gap-(--space-16)">
      <div className="overflow-x-auto"><TabsList variant="line" aria-label="Варианты интерфейса">
        {modes.map(mode => <TabsTrigger key={mode.id} value={mode.id}>{mode.label}</TabsTrigger>)}
      </TabsList></div>
      {modes.map(mode => <TabsContent key={mode.id} value={mode.id} keepMounted>
        <p className="mb-(--space-24) max-w-2xl text-muted-foreground">{mode.description}</p>
        <div className="rounded-(--radius-panel) bg-muted p-(--space-16) sm:p-(--space-24)">
          <div className="flow-setup-channel-fields min-w-0 rounded-(--radius-panel) bg-card p-(--space-16) sm:p-(--space-24)">
            {mode.id === 'routing' ? <ReviewSettings/> : <Scenario mode={mode.id}/>}
          </div>
        </div>
      </TabsContent>)}
    </Tabs>
  </main>
}
