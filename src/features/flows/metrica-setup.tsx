import { useId, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupOption } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { KeyValueTable } from '@/components/ui/table'

const counters = [
  {name: 'Сайт услуг · 84210650', owner: 'fixly-partner', access: 'Вы владелец'},
  {name: 'Страница заказа · 84210651', owner: 'team-services', access: 'Можно редактировать'},
  {name: 'Другой сайт · 84210652', owner: 'partner-site', access: 'Только просмотр. Чтобы создать цели, нужен доступ на редактирование', readOnly: true},
]

export function MetricaSetup({step, current, heading, actions, onNext, onSave}: {
  step: number
  current?: string
  heading: ReactNode
  actions: (label: string, action: () => void, disabled?: boolean) => ReactNode
  onNext: () => void
  onSave: (value: string) => void
}) {
  const [login, setLogin] = useState(false)
  const [account, setAccount] = useState('fixly-partner')
  const [selected, setSelected] = useState(current ?? counters[0].name)
  const available = account === 'fixly-partner' ? counters : []
  const canConnect = available.some(counter => counter.name === selected && !counter.readOnly)

  return <>
    <div className="flow-setup-split">
      <div className="flow-detail-stack">
        <header className="flow-webhook-step-heading">{heading}</header>
        {step === 1 ? <p>Войдите в аккаунт Яндекса, в котором у вас есть доступ на редактирование счётчика сайта. Он нужен Fixly, чтобы создать цели и передавать офлайн-конверсии</p> :
          <section className="webhook-mapping-setting flow-detail-stack">
            <h4>Счётчики аккаунта {account}</h4>
            {available.length ? <RadioGroup aria-label="Счётчик сайта" variant="white-cards" value={selected} onValueChange={setSelected}>
              {available.map(counter => <RadioGroupOption key={counter.name} value={counter.name} disabled={counter.readOnly}
                description={'Владелец ' + counter.owner + ' · ' + counter.access}>{counter.name}</RadioGroupOption>)}
            </RadioGroup> : <p>В этом аккаунте пока нет счётчиков. Вернитесь назад и войдите в аккаунт, где настроен счётчик вашего сайта</p>}
          </section>}
      </div>
      {step === 1 && <aside className="grid min-w-0 gap-(--space-8)">
        <h4 className="flow-channel-step-title">Зачем подключать Метрику</h4>
        <p className="flow-snippet-benefits-list">Вы увидите, какая реклама привела к звонку или подтверждённой заявке. Эти цели можно использовать для обучения кампаний в Директе</p>
      </aside>}
    </div>
    {step === 1 ? actions('Войти через Яндекс', () => setLogin(true)) :
      actions('Подключить счётчик', () => { if (canConnect) onSave(selected) }, !canConnect)}
    <Dialog open={login} onOpenChange={setLogin}>
      {login && <DialogContent>
        <DialogHeader><DialogTitle>Доступ к Яндекс Метрике</DialogTitle>
          <DialogDescription>Выберите демонстрационный аккаунт, чтобы разрешить редактирование счётчиков</DialogDescription></DialogHeader>
        <RadioGroup aria-label="Аккаунт Яндекса" variant="filled-cards" value={account} onValueChange={setAccount}>
          <RadioGroupOption value="fixly-partner">fixly-partner</RadioGroupOption>
          <RadioGroupOption value="new-partner" description="Пока нет счётчиков">new-partner</RadioGroupOption>
        </RadioGroup>
        <div><Button onClick={() => {setLogin(false); onNext()}}>Разрешить доступ</Button></div>
      </DialogContent>}
    </Dialog>
  </>
}

export function ConnectedMetrica({counter, expired, phoneConnected, onOpenPhone, onChange, onDisconnect, onExpire}: {
  counter: string
  expired: boolean
  phoneConnected: boolean
  onOpenPhone?: () => void
  onChange: () => void
  onDisconnect: () => void
  onExpire: () => void
}) {
  const [demoPhoneConnected, setDemoPhoneConnected] = useState(false)
  const demoPhoneId = useId()

  return <div className="flow-setup-split">
    <div className="flow-detail-stack">
      <header className="flow-webhook-step-heading">
        <h3 className="flow-channel-step-title">{expired ? 'Восстановите доступ к Метрике' : 'Яндекс Метрика подключена'}</h3>
      </header>
      <section className="webhook-mapping-panel flow-detail-stack">
        <h4 className="flow-channel-step-title">Счётчик и цели</h4>
        {expired && <p role="alert" className="text-muted-foreground">Доступ к счётчику истёк или был отозван. Войдите в Яндекс ещё раз, чтобы возобновить передачу конверсий</p>}
        <div className="rounded-(--radius-card) bg-card px-(--space-16)">
          <KeyValueTable aria-label="Счётчик и цели" rows={[['Счётчик', counter], ['Созданные цели', 'Звонок, Квал лид']]}/>
        </div>
        <div className="flow-detail-inline mt-[calc(var(--space-24)-var(--space-16))]">
          <Button size="sm" onClick={onChange}>{expired ? 'Переподключить' : 'Сменить счётчик'}</Button>
          <Button size="sm" variant="white" onClick={onDisconnect}>Отключить Метрику</Button>
        </div>
      </section>
      {!expired && <details className="supporting-text"><summary>Сценарий демо</summary>
        {onOpenPhone && !phoneConnected && <div className="flow-detail-inline py-(--space-8)">
          <Switch id={demoPhoneId} checked={demoPhoneConnected} onCheckedChange={setDemoPhoneConnected} />
          <Label htmlFor={demoPhoneId}>Телефония подключена</Label>
        </div>}
        <Button size="sm" variant="link" onClick={onExpire}>Отозвать доступ в Яндексе</Button>
      </details>}
    </div>
    {!expired && onOpenPhone && (phoneConnected || demoPhoneConnected) && <aside className="grid gap-(--space-8)">
      <h4 className="flow-channel-step-title">Какая реклама привела к звонку?</h4>
      <p className="text-muted-foreground">Без динамического коллтрекинга Fixly не сможет связать визит на сайт со звонком клиента</p>
      <div><Button size="sm" variant="secondary" onClick={onOpenPhone}>Подключить коллтрекинг</Button></div>
    </aside>}
  </div>
}
