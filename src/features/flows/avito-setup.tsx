import { useId, useRef, useState } from 'react'
import { FixlyIcon } from '@/components/fixly-icon'
import avitoArt from '../../../assets/onboarding/step-avito.png'
import { Accordion, AccordionContent, AccordionHeader, AccordionTrigger } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CheckboxOption } from '@/components/ui/checkbox'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { FieldError } from '@/components/ui/field'
import { Link } from '@/components/ui/link'
import { sitePath } from '@/lib/site-path'
import { Input } from '@/components/ui/input'
import { Progress, ProgressLabel } from '@/components/ui/progress'
import { RadioGroup, RadioGroupOption } from '@/components/ui/radio-group'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { SearchSpinner } from '@/components/ui/spinner'
import { Separator } from '@/components/ui/separator'
import { KeyValueTable } from '@/components/ui/table'
import { useContentTransition } from '@/lib/use-content-transition'
import { useDemoSearch } from '@/lib/use-demo-search'
import { accountFlows, adCount, assignedAds, demoAccounts, listingDemoAccount, listings, useAvito, type AvitoAccount } from './avito-data'
import { AvitoPhoneStep } from './avito-phone-step'
import { hasStaticPhoneCard, phoneLines, type Flow, type FlowConnection } from './flows-data'
import { OwnPhoneStatusHeading, PhoneConnectionStatus } from './own-phone-setup'
import { FlowSetupCancelLink } from './webhook-field-mapping'

const profileLinkedToAnotherWebmaster = {id:'817462', name:'Домашний сервис'}

export function AvitoLogin({account, emptyScenario = false, prominent = false, triggerLabel, excludeIds, onConnected}: {
  account?: AvitoAccount
  emptyScenario?: boolean
  prominent?: boolean
  excludeIds?: string[]
  triggerLabel?: string
  onConnected: (account: AvitoAccount) => void
}) {
  const {accounts, updateAccount} = useAvito()
  const [open,setOpen] = useState(false)
  const [profile,setProfile] = useState('')
  const [error,setError] = useState('')
  const [accountConflict,setAccountConflict] = useState(false)
  const choices = emptyScenario
    ? [{id:'938245', name:'Новый аккаунт Авито', balance:0, count:12}]
    : [...accounts, ...demoAccounts.filter(item => !accounts.some(saved => saved.id === item.id))].filter(item => !excludeIds?.includes(item.id))
  if (excludeIds && choices.length === 0) {
    const knownIds = new Set([...accounts.map(item => item.id), ...excludeIds])
    let number = 1
    while (knownIds.has(String(700000 + number))) number++
    choices.push({id:String(700000 + number), name:'Сервис № ' + number, balance:0, count:6})
  }
  function resetLogin() {
    setError('')
    setAccountConflict(false)
    setProfile(account?.id ?? choices.find(item => !accounts.includes(item))?.id ?? choices[0]?.id ?? '')
  }
  return <Dialog open={open} onOpenChange={next => {
    setOpen(next)
    if (next) resetLogin()
  }}>
    <DialogTrigger render={<Button variant={!account && (emptyScenario || prominent || accounts.length === 0) ? 'default' : 'secondary'}
      size={account || prominent ? 'sm' : 'default'} />}>
      {triggerLabel ?? (account ? 'Переподключить' : 'Войти через Авито')}
    </DialogTrigger>
    <DialogContent className="grid-cols-1">
      <DialogHeader>
        <DialogTitle>{accountConflict ? 'Не удалось подключить аккаунт Авито' : 'Вход через Авито'}</DialogTitle>
        <DialogDescription role={accountConflict ? 'alert' : undefined}>
          {accountConflict
            ? `Аккаунт «${profileLinkedToAnotherWebmaster.name}» (ID ${profileLinkedToAnotherWebmaster.id}) уже привязан к другому вебмастеру. Войдите через другой аккаунт Авито`
            : 'Fixly получит доступ к объявлениям и чатам профиля, который открыт в этом браузере. Проверьте профиль перед входом'}
        </DialogDescription>
      </DialogHeader>
      {!accountConflict && (emptyScenario
        ? <p className="text-muted-foreground">После входа подключится аккаунт, открытый в этом браузере</p>
        : <DropdownMenuSelect fullWidth label="Профиль в браузере · демо" value={profile}
            onValueChange={id => {setProfile(id); setError('')}}
            options={[...choices.map(item => ({value:item.id, label:item.name, description:'ID ' + item.id + ' · ' + adCount(item.count)})),
              {value:profileLinkedToAnotherWebmaster.id, label:profileLinkedToAnotherWebmaster.name,
                description:'ID ' + profileLinkedToAnotherWebmaster.id + ' · Привязан к другому вебмастеру'}]}/>)}
      {!accountConflict && error && <FieldError>{error}</FieldError>}
      <DialogFooter>
        <DialogClose render={<Button variant="secondary"/>}>{accountConflict ? 'Закрыть' : 'Отмена'}</DialogClose>
        <Button onClick={() => {
          if (accountConflict) return resetLogin()
          if (profile === profileLinkedToAnotherWebmaster.id) {
            setAccountConflict(true)
            return
          }
          const chosen = choices.find(item => item.id === profile)
          if (!chosen) return setError('Выберите профиль Авито')
          if (account && chosen.id !== account.id) return setError('Для восстановления доступа войдите в профиль «' + account.name + '»')
          const connected = {...chosen, offline:false}
          updateAccount(connected)
          setOpen(false)
          onConnected(connected)
        }}>{accountConflict ? 'Выбрать другой аккаунт' : 'Разрешить доступ'}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
}

type EditorProps = {
  account: AvitoAccount
  flows: Flow[]
  flow: Flow
  onSave: (flow: Flow) => void
  wizard?: boolean
  callsAllowed?: boolean
  onBack: () => void
  onCancel?: () => void
}

export function AvitoAds({account,flows,flow,onSave,onBack,onCancel,wizard,callsAllowed=true}: EditorProps) {
  const ads = listings(account)
  const [selected,setSelected] = useState(() => assignedAds(flow,account))
  const { query, setQuery, isSearching } = useDemoSearch()
  const [city,setCity] = useState('')
  const [transfer,setTransfer] = useState<string[]>([])
  const owners = new Map<string,Flow>()
  for (const other of accountFlows(flows,account)) {
    if (other.id !== flow.id) for (const id of assignedAds(other,account)) owners.set(id,other)
  }
  const visible = ads.filter(ad => (!city || ad.city === city) &&
    [ad.title,ad.city,ad.address,ad.id].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const results = useContentTransition<HTMLDivElement>(isSearching ? null : visible.map(ad => ad.id).join(','))
  const available = visible.filter(ad => !owners.has(ad.id))
  const checked = available.filter(ad => selected.includes(ad.id)).length
  const auto = ads.length > 0 && selected.length === ads.length
  // Show both states above the fold while keeping the rest in catalogue order.
  const firstFree = available[0]
  const firstTaken = visible.find(ad => owners.has(ad.id))
  const rows = firstFree && firstTaken
    ? [firstFree, firstTaken, ...visible.filter(ad => ad !== firstFree && ad !== firstTaken)]
    : visible
  const allVisibleSelected = visible.every(ad => selected.includes(ad.id))
  const previous = [...new Set(transfer.filter(id => !selected.includes(id)).map(id => owners.get(id)?.name).filter(Boolean))]
  function change(ids: string[], add: boolean) {
    setSelected(current => add ? [...new Set([...current,...ids])] : current.filter(id => !ids.includes(id)))
  }
  return <>
    <div className="flow-setup-split">
      <div className="flow-detail-stack grid-cols-1">
        <div className="flex flex-wrap items-center justify-between gap-(--space-8)">
          <h3 className="flow-channel-step-title">Выберите объявления для чатов</h3>
          <p className="ml-auto text-end text-muted-foreground" role="status">Выбрано {selected.length} из {ads.length}</p>
        </div>
        <section className="webhook-mapping-setting fields-on-muted flow-detail-stack grid-cols-1">
          <h4>{account.name} · ID {account.id}</h4>
          {ads.length ? <div className="grid gap-(--table-toolbar-gap)">
            <div className="grid grid-cols-1 gap-(--space-8) @sm:grid-cols-[minmax(0,1fr)_12rem]">
              <Input variant="search" aria-label="Поиск объявлений" placeholder="Название, адрес или ID" value={query} onValueChange={setQuery}/>
              <DropdownMenuSelect label="Город" hideLabel fullWidth value={city} onValueChange={setCity}
                options={[{value:'',label:'Все города'}, ...new Set(ads.map(ad => ad.city))]}/>
            </div>
            <div ref={results} aria-busy={isSearching}>
            {isSearching || !visible.length ? <div className="relative grid gap-(--space-8)">
              <div aria-hidden="true" className="grid gap-(--space-4) [mask-image:var(--placeholder-fade)]">
                {[0, 1, 2].map(row => <div key={row} className="flex items-center gap-(--space-8) rounded-(--radius-card) bg-card px-(--space-12) py-(--space-8)">
                  <Skeleton className="size-(--size-16)" />
                  <div className="grid flex-1 gap-(--space-8)">
                    <Skeleton className="h-(--placeholder-line-compact) w-1/2" />
                    <Skeleton className="h-(--placeholder-line-compact) w-2/3" />
                  </div>
                </div>)}
              </div>
              {isSearching ? <SearchSpinner /> : <p className="empty-state-message" role="status">Объявлений не найдено. Измените запрос или выберите другой город</p>}
            </div> : <ScrollArea className="flow-bulk menu-scroll-area max-h-[min(24rem,50dvh)]" viewportProps={{tabIndex:0,style:{overflowX:'hidden'}}}>
              <div className="grid gap-(--space-4)">
                <div className="grid auto-cols-fr grid-flow-col gap-(--space-8)">
                  {available.length > 0 && <CheckboxOption appearance="white-card" checked={checked === available.length}
                    indeterminate={checked > 0 && checked < available.length}
                    onCheckedChange={next => change(available.map(ad => ad.id), next)}>
                    {city || query ? 'Выбрать доступные в списке' : 'Выбрать все доступные'}
                  </CheckboxOption>}
                  {firstTaken && <CheckboxOption appearance="white-card" checked={allVisibleSelected}
                    onCheckedChange={next => {
                      const ids = visible.map(ad => ad.id)
                      if (next && visible.some(ad => owners.has(ad.id) && !selected.includes(ad.id))) setTransfer(ids)
                      else change(ids,next)
                    }}>
                    Выбрать все, включая занятые
                  </CheckboxOption>}
                </div>
                <div className="grid gap-(--space-4)">
                  {rows.map(ad => {
                    const owner = owners.get(ad.id)
                    const chosen = selected.includes(ad.id)
                    const description = ad.city + ', ' + ad.address + ' · ID ' + ad.id
                    return owner && !chosen ? <div key={ad.id} className="flex flex-wrap items-center gap-(--space-8) rounded-(--radius-card) border border-transparent bg-card px-(--space-12) py-(--space-8)">
                      <div className="flex min-w-0 flex-1 basis-48 items-center gap-(--space-8)">
                        <span className="grid size-(--size-16) shrink-0 place-items-center text-muted-foreground">
                          <FixlyIcon name="lock" size="inline"/>
                        </span>
                        <div className="min-w-0 [overflow-wrap:anywhere]">
                          <p className="text-muted-foreground [font:var(--type-14-semibold)]">{ad.title}</p>
                          <p className="supporting-text">{description}</p>
                          <p className="supporting-text">В потоке «{owner.name}»</p>
                        </div>
                      </div>
                      <Button size="sm" variant="secondary" onClick={() => setTransfer([ad.id])}>Перенести</Button>
                    </div> : <CheckboxOption key={ad.id} appearance="white-card" checked={chosen}
                      description={description} onCheckedChange={next => change([ad.id],next)}>{ad.title}</CheckboxOption>
                  })}
                </div>
              </div>
            </ScrollArea>}
            </div>
          </div> : <p>В этом профиле пока нет объявлений. <a className="text-primary" href="https://www.avito.ru/additem" target="_blank" rel="noreferrer">Создать объявление на Авито</a></p>}
        </section>
      </div>
      <aside className="grid gap-(--space-8)">
        <h4 className="flow-channel-step-title">Какие чаты придут в поток?</h4>
        <div className="flow-snippet-benefits-list grid gap-(--space-8)" aria-live="polite">
          <p>{auto ? 'Все чаты этого аккаунта. Новые объявления добавятся в поток автоматически' :
            selected.length ? 'Только чаты по выбранным объявлениям. Чтобы новые объявления добавлялись автоматически, выберите все объявления аккаунта' :
            'Пока объявления не выбраны, чаты в поток не поступают. Вы можете подключить их позже'}</p>
          <p>{callsAllowed ? 'Звонки поступают на подключённый номер потока, даже если объявления не выбраны' : 'В этом аккаунте Авито разрешены только чаты'}</p>
        </div>
      </aside>
    </div>
    <div className="flow-setup-form-footer">
      <Separator/>
      <div className="flow-detail-inline">
        <Button variant="secondary" onClick={onBack}>Назад</Button>
        <Button onClick={() => onSave({...flow, connection:{...flow.connection,
          avitoAccount:account.id, avitoPreferred:undefined, avitoConnected:true, avitoAds:selected, avitoAll:auto}})}>
          {selected.length ? (wizard ? 'Далее' : 'Сохранить объявления') : 'Продолжить без чатов'}
        </Button>
        {onCancel && <FlowSetupCancelLink onCancel={onCancel}/>}
      </div>
    </div>
    <Dialog open={transfer.length > 0} onOpenChange={open => {if (!open) setTransfer([])}}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Перенести объявления в поток «{flow.name}»?</DialogTitle>
          <DialogDescription>После сохранения чаты по выбранным объявлениям перестанут поступать в {previous.length > 1 ? 'потоки' : 'поток'} «{previous.join('», «')}». Звонки продолжат поступать по прежним номерам</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary"/>}>Отмена</DialogClose>
          <Button onClick={() => {change(transfer,true); setTransfer([])}}>Подтвердить перенос</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>
}

export function AvitoChannel({flow,flows,onSave,open,onOpenChange}: {
  open: boolean
  onOpenChange: (open:boolean) => void
  flow: Flow
  flows: Flow[]
  onSave: (flow:Flow) => void
}) {
  const {accounts, updateAccount, prepareDemoListings} = useAvito()
  const [demoScenario, setDemoScenario] = useState<'empty' | 'one' | 'multiple' | null>(null)
  const [scenarioAccounts, setScenarioAccounts] = useState<AvitoAccount[]>([])
  const current = accounts.find(item => item.id === flow.connection?.avitoAccount)
  const [demoOffline, setDemoOffline] = useState(false)
  const offlineSample = demoAccounts.find(item => item.id === '316842')!
  const visibleAccounts = [...accounts]
  if (flow.connection?.avitoPreferred === listingDemoAccount.id && !accounts.some(item => item.id === listingDemoAccount.id)) {
    visibleAccounts.push(listingDemoAccount)
  }
  if (demoScenario === 'multiple' && demoOffline) {
    const index = visibleAccounts.findIndex(item => item.id === offlineSample.id)
    if (index >= 0) visibleAccounts[index] = {...visibleAccounts[index], offline:true}
    else visibleAccounts.push({...offlineSample, offline:true})
  }
  const activeAccounts = visibleAccounts.filter(item => !item.offline)
  const minimum = demoScenario === 'multiple' ? 2 : demoScenario === 'one' ? 1 : 0
  const demoExtras = demoAccounts.filter(item => !visibleAccounts.some(saved => saved.id === item.id))
    .slice(0, Math.max(0, minimum - activeAccounts.length))
  const selectable = [...activeAccounts, ...demoExtras]
  const singleScenarioOptions = scenarioAccounts.length
    ? scenarioAccounts.map(profile => accounts.find(item => item.id === profile.id) ?? profile)
    : selectable.slice(0,1)
  const active = demoScenario === 'empty' ? [] : demoScenario === 'one' ? singleScenarioOptions : selectable
  const accountOptions = demoScenario === 'empty' ? [] : demoScenario === 'one' ? active : [...visibleAccounts, ...demoExtras]
  const emptyState = accountOptions.length === 0
  const [picked,setPicked] = useState(() => active.find(item => item.id === flow.connection?.avitoPreferred)?.id ?? '')
  const selected = active.find(item => item.id === picked)?.id || active.find(item => item.id === current?.id)?.id || (active.length === 1 ? active[0].id : '')
  const account = active.find(item => item.id === selected)
  const launched = flow.status === 'active'
  const [pending, setPending] = useState<Pick<FlowConnection, 'avitoAccount' | 'avitoAds' | 'avitoAll' | 'avitoCallsAllowed'> | null>(null)
  // Only stage the selection. Other tabs can save changes while the phone step is open.
  const selectedFlow = pending ? {...flow, connection:{...flow.connection, ...pending, avitoPreferred:undefined, avitoConnected:true}} : flow
  const [callModes, setCallModes] = useState<Record<string, boolean>>({})
  const callsAllowed = callModes[selected] ?? (selected === current?.id ? flow.connection?.avitoCallsAllowed : undefined) ?? true
  const [step,setStep] = useState(current || launched ? 0 : 1)
  const heading = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const content = useContentTransition<HTMLDivElement>(step)
  const count = current ? assignedAds(flow,current).length : 0
  const connected = current && !current.offline && count > 0
  const phoneNumber = flow.connection?.avitoCallsAllowed === false ? undefined : flow.phones?.[0]
  const lines = phoneLines(flow)
  const ownLine = phoneNumber && hasStaticPhoneCard(flow, lines) && lines[0].method !== 'system' ? lines[0] : undefined
  const outage = ownLine?.outage
  const phoneStatusRows = ownLine ? [['Связь с номером', <PhoneConnectionStatus line={ownLine}/>] as const] : []
  const summaryTitle = !current ? 'Аккаунт Авито не привязан'
    : current.offline ? 'Восстановите доступ к Авито'
    : connected ? 'Чаты Авито подключены'
    : outage ? 'Проверьте связь с оператором'
    : flow.connection?.phoneChecked ? 'Телефония подключена' : 'Выберите объявления для чатов'
  const channelConnected = Boolean(connected || (phoneNumber && flow.connection?.phoneChecked))
  const cancelEdit = current || launched ? cancel : undefined
  function showScenario(scenario: 'empty' | 'one' | 'multiple') {
    setPicked('')
    setScenarioAccounts([])
    setDemoOffline(scenario === 'multiple' && !accounts.some(item => item.offline))
    setDemoScenario(scenario)
  }
  function navigate(next:number) {
    setStep(next)
    headingRef.current?.focus()
  }
  function cancel() {
    setPending(null)
    setCallModes({})
    setPicked('')
    setDemoScenario(null)
    setScenarioAccounts([])
    navigate(0)
  }
  function finish(entry: Flow) {
    if (account && !accounts.some(item => item.id === account.id)) updateAccount(account)
    onSave(entry)
    cancel()
  }
  const headingContent = <>
      <h2 id={heading} ref={headingRef} tabIndex={-1}>
        <span className="flow-setup-channel-title">
          <span className={channelConnected && !step && !outage ? 'text-(--text-caption)' : undefined}>{launched ? 'Авито' : 'Подключите Авито'}</span>
          <Badge variant="white" className={current?.offline || outage ? 'text-destructive' : channelConnected ? 'text-(--text-success)' : undefined}>
            {current?.offline ? 'Нет доступа' : outage ? 'Проверьте номер' : channelConnected ? 'Подключено' : 'Не подключено'}
          </Badge>
        </span>
      </h2>
      {(!launched || open) && step > 0 && <Progress className="flow-channel-progress" value={step} max={3}>
        <ProgressLabel>Шаг {step} из 3</ProgressLabel>
      </Progress>}
  </>
  const body = <Card className="flow-setup-channel-card rounded-(--radius-panel)" data-step="avito">
      <div className="flow-setup-channel-intro">
        <div className="dashboard-setup-art"><img src={avitoArt} alt=""/></div>
        <p className="flow-setup-card-description">Получайте чаты и звонки из объявлений Авито</p>
      </div>
      <div className="flow-setup-channel-fields min-w-0">
        <div ref={content} className="flow-detail-stack flow-setup-step-content grid-cols-1">
          {!step && (ownLine
            ? <OwnPhoneStatusHeading title={summaryTitle} flow={flow} line={ownLine} onSave={onSave}/>
            : <h3 className="flow-channel-step-title">{summaryTitle}</h3>)}
          {!step && !current ? <>
            <section className="webhook-mapping-panel flow-detail-stack grid-cols-1">
              <h4 className="flow-channel-step-title">Каналы связи</h4>
              <p className="text-muted-foreground">Чтобы получать чаты, привяжите аккаунт и выберите объявления. История потока сохранена{phoneNumber && !outage ? ', звонки продолжают поступать на номер потока' : ''}</p>
              <div className="rounded-(--radius-card) bg-card px-(--space-16)">
                <KeyValueTable rows={[['Чаты', 'Не подключены'], ['Телефония', outage ? 'Проверьте номер' : phoneNumber ? 'Подключена' : 'Не подключена'],
                  ...(phoneNumber ? [['Номер потока', phoneNumber] as const] : []), ...phoneStatusRows]}/>
              </div>
            </section>
            <div className="flow-detail-inline">
              <Button size="sm" onClick={() => navigate(1)}>Привязать аккаунт</Button>
            </div>
          </> : !step && current ? <>
            <section className="webhook-mapping-panel flow-detail-stack grid-cols-1">
              <h4 className="flow-channel-step-title">Аккаунт Авито</h4>
              {current.offline && <p role="alert" className="text-muted-foreground">Проверьте тариф и разрешите доступ к Авито заново. Чаты временно недоступны{phoneNumber && !outage ? ', звонки на номер потока продолжают поступать' : ''}</p>}
              <div className="rounded-(--radius-card) bg-card px-(--space-16)">
                <KeyValueTable rows={[['Профиль', launched
                  ? <Link href={sitePath(`/preview/avito?account=${current.id}`)}>{current.name} · ID {current.id}</Link>
                  : current.name + ' · ID ' + current.id],
                  ...(launched ? [['Связь с Авито', current.offline ? 'Доступ отозван' : 'Есть связь'] as const,
                    ['Чаты', connected ? 'Подключены' : 'Не подключены'] as const] : []),
                  ['Объявления',count + ' из ' + current.count],
                  ['Автодобавление',flow.connection?.avitoAll ? 'Включено' : 'Выключено'],
                  ['Звонки',launched && !callsAllowed ? 'В Авито разрешены только чаты' : phoneNumber ?? (connected ? 'Не подключены. Работают только чаты' : 'Не подключены')],
                  ...phoneStatusRows]}/>
              </div>
            </section>
            <div className="flow-detail-inline">
              <Button size="sm" onClick={() => {setPicked(current.id); navigate(1)}}>Внести изменения</Button>
            </div>
          </> : step === 3 && pending ? <AvitoPhoneStep flow={selectedFlow} flows={flows} allowed={callsAllowed}
            onBack={() => navigate(2)} onCancel={cancelEdit} onFinish={finish}/>
          : step === 2 && account ? <AvitoAds wizard callsAllowed={callsAllowed} key={account.id} account={account}
            flow={pending?.avitoAccount === account.id ? selectedFlow : flow} flows={flows}
            onBack={() => navigate(1)} onCancel={cancelEdit}
            onSave={entry => {
              setPending({avitoAccount:account.id, avitoAds:entry.connection?.avitoAds, avitoAll:entry.connection?.avitoAll,
                avitoCallsAllowed:callsAllowed})
              navigate(3)
            }}/> : <>
            <div className="flow-setup-split">
              <div className="flow-detail-stack grid-cols-1">
                <h3 className="flow-channel-step-title">{emptyState ? 'Подключите аккаунт Авито' : 'Выберите аккаунт Авито'}</h3>
                {accountOptions.length > 0 && <section className="webhook-mapping-setting flow-detail-stack grid-cols-1">
                  <p className="text-muted-foreground">Один аккаунт можно использовать в нескольких потоках. На следующем шаге выберите объявления для этого потока</p>
                  <RadioGroup variant="white-cards" aria-label="Аккаунт Авито" value={selected} onValueChange={setPicked}>
                    {accountOptions.map(item => {
                      const names = accountFlows(flows,item).map(entry => entry.name)
                      return <RadioGroupOption key={item.id} value={item.id} disabled={item.offline}
                        description={['ID ' + item.id,adCount(item.count),names.join(', '),item.offline && 'Нет связи с Авито'].filter(Boolean).join(' · ')}
                        action={item.offline && <AvitoLogin account={item} onConnected={profile => {
                          setDemoOffline(false)
                          setPicked(profile.id)
                        }}/>}>
                        {item.name}
                      </RadioGroupOption>
                    })}
                  </RadioGroup>
                  <div>
                    <AvitoLogin prominent triggerLabel="Выбрать другой аккаунт" excludeIds={accountOptions.map(item => item.id)} onConnected={profile => {
                      if (demoScenario === 'one') setScenarioAccounts([...active, profile])
                      setPicked(profile.id)
                    }}/>
                  </div>
                </section>}
                <div className="grid grid-cols-1 justify-items-start gap-(--space-8)">
                  {emptyState && <p className="text-muted-foreground">Перед входом проверьте, какой профиль Авито открыт в этом браузере. Fixly подключит именно его</p>}
                  {emptyState && <AvitoLogin emptyScenario onConnected={profile => {
                    setDemoScenario(null)
                    setPicked(profile.id)
                  }}/>}
                </div>
              </div>
              <aside className="grid gap-(--space-8)">
                <h4 className="flow-channel-step-title">Как поступают обращения?</h4>
                <div className="flow-snippet-benefits-list grid gap-(--space-8)">
                  <p>Чаты поступают только по объявлениям, которые вы привяжете к потоку</p>
                  <p>Звонки с объявлений поступают на номер, настроенный в телефонии потока</p>
                </div>
                <details className="supporting-text">
                  <summary>Сценарий демо</summary>
                  <div className="grid justify-items-start gap-(--space-4) py-(--space-8)">
                    <Button size="sm-regular" variant="link" aria-pressed={emptyState}
                      onClick={() => showScenario('empty')}>
                      Нет подключённых аккаунтов
                    </Button>
                    <Button size="sm-regular" variant="link" aria-pressed={demoScenario === 'one' || (demoScenario === null && activeAccounts.length === 1)}
                      onClick={() => showScenario('one')}>
                      Подключён один аккаунт
                    </Button>
                    <Button size="sm-regular" variant="link" aria-pressed={demoScenario === 'multiple' || (demoScenario === null && activeAccounts.length > 1)}
                      onClick={() => showScenario('multiple')}>
                      Подключено несколько аккаунтов
                    </Button>
                  </div>
                  {account && <RadioGroup aria-label="Способы связи в Авито" value={callsAllowed ? 'calls' : 'chats'}
                    onValueChange={value => setCallModes(previous => ({...previous, [account.id]:value === 'calls'}))}>
                    <RadioGroupOption value="calls">Чаты и звонки</RadioGroupOption>
                    <RadioGroupOption value="chats">Только чаты</RadioGroupOption>
                  </RadioGroup>}
                </details>
              </aside>
            </div>
            {emptyState && cancelEdit && <FlowSetupCancelLink onCancel={cancelEdit}/>}
            {!emptyState && <div className="flow-setup-form-footer">
              <Separator/>
              <div className="flow-detail-inline">
                <Button disabled={!account} onClick={() => {
                  if (account && (demoScenario === 'one' || demoScenario === 'multiple' || account.count > 0)) {
                    prepareDemoListings(account, flow)
                  }
                  navigate(2)
                }}>Далее</Button>
                {cancelEdit && <FlowSetupCancelLink onCancel={cancelEdit}/>}
              </div>
            </div>}
          </>}
        </div>
      </div>
    </Card>

  if (!launched) return <section aria-labelledby={heading} className="flow-detail-setup-panel flow-setup-static-panel">
    <header className="flow-setup-channel-heading flex items-center gap-(--space-8)">{headingContent}</header>
    {body}
  </section>

  return <Accordion render={<section />} aria-labelledby={heading}
    className="flow-detail-setup-panel flow-setup-accordion" open={open} onOpenChange={onOpenChange}>
    <AccordionHeader className="flow-setup-channel-heading">
      {headingContent}
      <AccordionTrigger open={open} label="Авито" />
    </AccordionHeader>
    <AccordionContent keepMounted inert={!open}>{body}</AccordionContent>
  </Accordion>
}
