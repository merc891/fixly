import { useState, type ReactNode } from 'react'
import { Check, ChevronDown, ChevronRight, ClipboardList, PhoneCall, SlidersHorizontal } from 'lucide-react'
import leadArt from '../../../assets/onboarding/step-lead.webp'
import phoneArt from '../../../assets/onboarding/step-telephony.png'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Drawer, DrawerBody, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'
import { Progress, ProgressLabel } from '@/components/ui/progress'
import { StepIndicator } from '@/components/ui/step-indicator'
import type { FlowSetupVariant } from '@/features/dashboard/dashboard-sections'
import { ToolForm } from './flow-connections'
import type { Flow } from './flows-data'
import '@/styles/setup-options.css'

const channels = [
  { id: 'hook', title: 'Форма заявок', hint: 'Передавайте заявки с сайта или из CRM операторам Fixly.', image: leadArt, icon: ClipboardList },
  { id: 'phone', title: 'Телефония', hint: 'Получите бесплатный номер Fixly или подключите свой.', image: phoneArt, icon: PhoneCall },
] as const

type Channel = typeof channels[number]['id']
type Props = {
  variant: FlowSetupVariant
  flow: Flow
  flows: Flow[]
  onSave: (flow: Flow) => void
  parameters: ReactNode
}

export function SetupOptions({ variant, flow, flows, onSave, parameters }: Props) {
  const checked = {hook: Boolean(flow.connection?.channelChecked), phone: Boolean(flow.connection?.phoneChecked)}
  const [selected, setSelected] = useState<Channel>(checked.hook ? 'phone' : 'hook')
  const [showReview, setShowReview] = useState(checked.hook && checked.phone)
  const [steps, setSteps] = useState({hook: 1, phone: 1})
  const [reached, setReached] = useState({hook: 1, phone: 1})
  const [openChannel, setOpenChannel] = useState<Channel | null>(null)
  const [editing, setEditing] = useState({hook:false, phone:false})
  const done = channels.filter(({id}) => checked[id] && !editing[id]).length
  const ready = done === channels.length
  const tracked = variant === 'route' || variant === 'dual' || variant === 'hub'

  function selectChannel(id: Channel) {
    setSelected(id)
    setShowReview(false)
  }

  function goTo(id: Channel, step: number) {
    selectChannel(id)
    setSteps(previous => ({...previous, [id]:step}))
    setReached(previous => ({...previous, [id]:Math.max(previous[id], step)}))
  }

  function edit(id: Channel, value: boolean) {
    if (value) {
      goTo(id, 1)
      setReached(previous => ({...previous, [id]:1}))
    }
    setEditing(previous => ({...previous, [id]: value}))
  }

  function form(id: Channel) {
    const other = id === 'hook' ? 'phone' : 'hook'
    if (checked[id] && !editing[id] && variant !== 'checklist') {
      return <div className="setup-confirmation">
        <Check aria-hidden size={20}/>
        <strong>{id === 'hook' ? 'Форма проверена' : flow.phones?.[0]}</strong>
        <Button size="sm" variant="link" onClick={()=>edit(id, true)}>Изменить</Button>
      </div>
    }
    return <div className="flow-detail-stack setup-form">
      <ToolForm flow={flow} flows={flows} tool={id} inline express={variant === 'express' || variant === 'accordion'}
        navigation={tracked || variant === 'navigator' ? {step:steps[id], onStep:step=>goTo(id, step)} : undefined}
        onSave={onSave} setTool={()=>{
          edit(id, false)
          setOpenChannel(null)
          if (!checked[other] || editing[other]) {
            selectChannel(other)
            if (variant === 'accordion') setOpenChannel(other)
          } else setShowReview(true)
        }}/>
      {editing[id] && <div><Button variant="link" onClick={()=>edit(id, false)}>Отменить изменения</Button></div>}
    </div>
  }

  const launch = ready && <div className="setup-launch">
    <strong>Оба канала настроены</strong>
    <Button onClick={()=>onSave({...flow, status:'active', draftProgress:undefined, connectedTool:'Вебхук и телефония'})}>Подключить поток</Button>
  </div>
  const summary = <div className="flow-detail-setup-panel">{parameters}</div>

  const settings = <details className="setup-settings">
    <summary><SlidersHorizontal size={16} aria-hidden/>Параметры потока<ChevronDown size={16} aria-hidden/></summary>
    {summary}
  </details>

  if (tracked) {
    const counts = {
      hook: checked.hook && !editing.hook ? 3 : reached.hook - 1,
      phone: checked.phone && !editing.phone ? 2 : reached.phone - 1,
    }
    const completed = counts.hook + counts.phone
    const percent = completed * 20
    const title = ready ? 'Всё готово к запуску' : 'Завершите подключение'
    const progressLabel = `Выполнено ${completed} из 5`
    const labels = {hook: ['Адрес формы', 'Тестовая заявка', 'Поля заявки'], phone: ['Выбор номера', 'Проверка связи']}
    const stepButtons = (id: Channel) => labels[id].map((label, index) => {
      const current = (variant === 'dual' || selected === id) && steps[id] === index + 1
      const complete = counts[id] === labels[id].length
      const disabled = complete ? variant === 'dual' : index >= reached[id]
      return <button type="button" key={label} disabled={disabled}
        data-done={index < counts[id]} aria-current={current && !complete ? 'step' : undefined}
        onClick={()=>{
          if (complete) selectChannel(id)
          else goTo(id, index + 1)
        }}>
        <span aria-hidden="true"/>
        {label}
      </button>
    })

    if (variant === 'route') return <>
      <section className="setup-route" aria-label="Подключение потока">
        <header className="setup-progress-heading">
          <h2>{title}</h2><span role="status">{progressLabel}</span>
        </header>
        <nav className="setup-route-nav" aria-label="Шаги подключения">
          {channels.map(({id, icon:Icon, title})=>
            <div key={id}>
              <h3><Icon size={18} aria-hidden/>{title}</h3>
              <div className="setup-steps">{stepButtons(id)}</div>
            </div>)}
        </nav>
        <div className="flow-detail-setup-panel">
          {channels.map(({id, image, hint, title})=>
            <div key={id} hidden={id !== selected}>
              <div className="setup-route-workspace">
                <div className="setup-route-aside">
                  <img src={image} alt=""/>
                  <strong>{title}</strong>
                  <p>{hint}</p>
                </div>
                <Card className="rounded-(--radius-panel)"><CardContent>{form(id)}</CardContent></Card>
              </div>
            </div>)}
          {launch}
        </div>
      </section>
      {settings}
    </>

    if (variant === 'dual') return <>
      <section className="setup-dual" aria-label="Подключение потока">
        <header className="setup-progress-heading">
          <h2>{title}</h2>
          <Progress max={5} value={completed}><ProgressLabel>{progressLabel}</ProgressLabel></Progress>
        </header>
        <div className="setup-express">
          {channels.map(({id, title, icon:Icon})=>
            <section key={id} className="flow-detail-setup-panel" aria-label={title}>
              <header className="setup-express-heading">
                <Icon size={20} aria-hidden/><h2>{title}</h2>
                <Badge variant="white">{counts[id]} из {labels[id].length}</Badge>
              </header>
              <Card size="sm" className="rounded-(--radius-panel)">
                <CardContent>
                  <nav className="setup-steps" aria-label={title}>{stepButtons(id)}</nav>
                  {form(id)}
                </CardContent>
              </Card>
            </section>)}
        </div>
        {launch}
      </section>
      {settings}
    </>

    return <>
      <section className="flow-detail-setup-panel setup-hub" aria-label="Подключение потока">
        <div className="setup-hub-summary">
          <div className="setup-ring" role="progressbar" aria-label="Подключение потока" aria-valuenow={percent}
            style={{background: `conic-gradient(var(--primary) ${percent}%, var(--card) 0)`}}>
            <span>{percent}%</span>
          </div>
          <div><h2>{title}</h2><p role="status">{progressLabel}</p></div>
        </div>
        <div className="setup-hub-actions">
          {channels.map(({id, title, icon:Icon})=>{
            const complete = counts[id] === labels[id].length
            const action = complete ? 'Посмотреть' : counts[id] ? 'Продолжить' : 'Начать'
            return <Card key={id} size="sm" className="setup-hub-task rounded-(--radius-panel)">
              <div className="setup-hub-icon">{complete ? <Check/> : <Icon/>}</div>
              <div>
                <h3>{title}</h3>
                <p>{complete ? 'Готово' : `Шаг ${steps[id]} из ${labels[id].length} · ${labels[id][steps[id] - 1]}`}</p>
              </div>
              <Dialog open={openChannel === id} onOpenChange={open=>setOpenChannel(open ? id : null)}>
                <DialogTrigger render={<Button size="sm" variant={complete || selected !== id ? 'secondary' : 'default'}/>}
                  aria-label={action + ' · ' + title}>{action}</DialogTrigger>
                <DialogContent keepMounted className="max-w-lg">
                  <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
                  <Progress value={counts[id]} max={labels[id].length}>
                    <ProgressLabel>Выполнено {counts[id]} из {labels[id].length}</ProgressLabel>
                  </Progress>
                  {form(id)}
                </DialogContent>
              </Dialog>
            </Card>
          })}
          {launch}
        </div>
      </section>
      {settings}
    </>
  }

  if (variant === 'stepper') return <>
    <section className="flow-detail-setup-panel setup-stepper" aria-label="Подключение потока">
      <nav className="setup-stages" aria-label="Этапы подключения">
        {channels.map(({id, title}, index) =>
          <button key={id} type="button" aria-current={!showReview && selected === id ? 'step' : undefined}
            onClick={()=>selectChannel(id)}>
            <StepIndicator number={index+1} complete={checked[id] && !editing[id]}/>{title}
          </button>)}
        <button type="button" disabled={!ready} aria-current={showReview ? 'step' : undefined} onClick={()=>setShowReview(true)}>
          <StepIndicator number={3}/>Запуск
        </button>
      </nav>
      <Card className="setup-stage-body rounded-(--radius-panel)">
        {channels.map(({id, title, image, hint}) =>
          <CardContent key={id} hidden={showReview || selected !== id}>
            <div className="setup-stage-layout">
              <div className="setup-stage-intro">
                <img src={image} alt=""/>
                <h2>{title}</h2>
                <p>{hint}</p>
              </div>
              {form(id)}
            </div>
          </CardContent>)}
        {showReview && ready && <CardContent>
          <div className="setup-review">
            <h2>Проверьте подключение</h2>
            <div><Check size={18} aria-hidden/>Тестовая заявка получена</div>
            <div><Check size={18} aria-hidden/>Телефония · {flow.phones?.[0]}</div>
            {launch}
          </div>
        </CardContent>}
      </Card>
    </section>
    {settings}
  </>

  if (variant === 'accordion') return <>
    <section className="setup-accordion" aria-label="Подключение потока">
      <header className="setup-checklist-heading">
        <h2>Настройте приём обращений</h2>
        <span className="supporting-text" role="status">Готово {done} из 2</span>
      </header>
      {channels.map(({id, title, hint, icon:Icon}) => {
        const open = openChannel === id
        const complete = checked[id] && !editing[id]
        return <section key={id} className="setup-disclosure" aria-label={title}>
          <button type="button" aria-expanded={open} aria-controls={'setup-' + id}
            onClick={()=>setOpenChannel(open ? null : id)}>
            <span className="setup-disclosure-icon">{complete ? <Check/> : <Icon/>}</span>
            <span><strong>{title}</strong><span>{complete ? (id === 'hook' ? 'Тестовая заявка получена' : flow.phones?.[0]) : hint}</span></span>
            <span className="setup-disclosure-action">{open ? 'Свернуть' : complete ? 'Готово' : 'Настроить'}</span>
            <ChevronDown size={18} aria-hidden/>
          </button>
          <div id={'setup-' + id} hidden={!open}>{form(id)}</div>
        </section>
      })}
      {launch}
    </section>
    {settings}
  </>

  if (variant === 'navigator') return <>
    <div className="setup-navigator">
      <nav aria-label="План подключения">
        {channels.map(({id, title, icon:Icon}) => {
          const complete = checked[id] && !editing[id]
          const actions = id === 'hook' ? ['Адрес для формы', 'Тестовая заявка', 'Проверка полей'] : ['Выбор номера', 'Проверка связи']
          return <section key={id}>
            <h2><Icon size={18} aria-hidden/>{title}</h2>
            {complete ? <button type="button" aria-current={selected === id ? 'step' : undefined}
              onClick={()=>selectChannel(id)}><Check size={16}/>Готово</button> :
              actions.map((action, index) => {
                const current = steps[id] === index+1
                return <button key={action} type="button" disabled={index >= reached[id]}
                  aria-current={selected === id && current ? 'step' : undefined} onClick={()=>goTo(id,index+1)}>
                  <StepIndicator number={index+1} variant="muted" complete={index+1 < steps[id]}/>
                  {action}
                </button>
              })}
          </section>
        })}
      </nav>
      <section className="flow-detail-setup-panel setup-action" aria-label="Настройка">
        {channels.map(({id, title})=><div key={id} hidden={selected !== id}>
          <div className="setup-action-caption">{title}</div>
          <Card className="rounded-(--radius-panel)"><CardContent>{form(id)}</CardContent></Card>
        </div>)}
        {launch}
      </section>
    </div>
    {settings}
  </>

  if (variant === 'guide') return <>
    <section className="flow-detail-setup-panel setup-guide" aria-label="Подключение потока">
      <div className="setup-guide-nav">
        <h2>Настройте оба канала</h2>
        {channels.map(({id, title}, index) => {
          const complete = checked[id] && !editing[id]
          return <button key={id} type="button" aria-pressed={selected === id} aria-controls={'setup-' + id}
            onClick={()=>setSelected(id)}>
            <StepIndicator number={index+1} complete={complete} variant={selected === id ? 'muted' : 'white'}/>
            <span><strong>{title}</strong>
              <span className="supporting-text">{complete ? 'Готово' : id === 'hook' ? '3 шага' : '2 шага'}</span>
            </span>
            <ChevronRight size={16} aria-hidden/>
          </button>
        })}
      </div>
      <Card className="setup-guide-workspace rounded-(--radius-panel)">
        {channels.map(({id, title, hint}) => <CardContent key={id} id={'setup-' + id} hidden={id !== selected}>
          <div className="setup-intro"><h2>{title}</h2><p>{hint}</p></div>
          {form(id)}
        </CardContent>)}
        {ready && <CardContent>{launch}</CardContent>}
      </Card>
    </section>
    {summary}
  </>

  if (variant === 'checklist') return <div className="setup-overview">
    <section className="flow-detail-setup-panel setup-checklist" aria-label="Задачи для запуска">
      <header className="setup-checklist-heading">
        <h2>Для запуска потока</h2>
        <Progress value={done} max={2}><ProgressLabel>Готово {done} из 2</ProgressLabel></Progress>
      </header>
      {channels.map(({id, title, hint, image}) =>
        <Card key={id} size="sm" className="setup-task rounded-(--radius-panel)">
          <div className="setup-task-art"><img alt="" src={image}/></div>
          <div className="setup-task-info">
            <h3>{title}</h3>
            <p>{checked[id] ? (id === 'hook' ? 'Тестовая заявка получена' : flow.phones?.[0]) : hint}</p>
          </div>
          <Drawer open={openChannel === id} onOpenChange={open=>setOpenChannel(open ? id : null)}>
            <DrawerTrigger render={<Button size="sm" variant={checked[id] ? 'secondary' : 'default'}/>}
              aria-label={(checked[id] ? 'Изменить' : 'Настроить') + ' · ' + title}>
              {checked[id] ? <><Check size={16}/>Изменить</> : 'Настроить'}
            </DrawerTrigger>
            <DrawerContent>
              <DrawerHeader><DrawerTitle>{title}</DrawerTitle><DrawerDescription>{hint}</DrawerDescription></DrawerHeader>
              <DrawerBody>{form(id)}</DrawerBody>
            </DrawerContent>
          </Drawer>
        </Card>)}
      {launch}
    </section>
    {summary}
  </div>

  return <>
    <section className="setup-express" aria-label="Подключение потока">
      {channels.map(({id, title, icon:Icon}) =>
        <section key={id} className="flow-detail-setup-panel" aria-label={title}>
          <header className="setup-express-heading">
            <Icon size={20} aria-hidden/><h2>{title}</h2>
            <Badge variant={checked[id] && !editing[id] ? 'default' : 'white'}>
              {checked[id] && !editing[id] ? 'Готово' : 'Нужна проверка'}
            </Badge>
          </header>
          <Card size="sm" className="rounded-(--radius-panel)"><CardContent>{form(id)}</CardContent></Card>
        </section>)}
    </section>
    {launch}
    {summary}
  </>
}
