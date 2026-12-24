import { Fragment, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Ellipsis, Plus } from 'lucide-react'
import { formatCount } from '@/lib/number-format'
import { formatDateTime } from '@/lib/date-format'
import { CloseIcon } from '@/components/fixly-icon'
import { Drawer, DrawerBody, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CheckboxOption } from '@/components/ui/checkbox'
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { FieldError } from '@/components/ui/field'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { KeyValueTable, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHeader } from '@/components/ui/table'
import type { Flow, FlowConnection, PostbackProfile } from './flows-data'
import { PostbackReview, postbackPanel as panel } from './postback-review'
import {
  demoDeliveries, inactivePostbackStatuses, recentDeliveries, type PostbackDelivery, initialPostback, mappingErrors, parseAddress, sampleUrl, sourcesFor, statuses, valueFor,
  type Mapping, type Postback, type PostbackExample, type Source,
} from './postback-data'

import { PostbackFieldsNavigation } from './postback-fields-navigation'

const textLink = 'h-auto border-0 px-0 [--button-font:var(--type-14)]'

function AddressExample() {
  return <Dialog>
    <DialogTrigger render={<Button variant="link" size="sm" className={textLink} />}>
      Пример ссылки
    </DialogTrigger>
    <DialogContent className="max-w-xl">
      <DialogHeader>
        <DialogTitle>Пример ссылки из трекера</DialogTitle>
      </DialogHeader>
      <code className="flow-detail-code [overflow-wrap:anywhere]">{sampleUrl}</code>
    </DialogContent>
  </Dialog>
}

function AddData({sources, rows, add}: {sources: Source[]; rows: Mapping[]; add: (fields: Mapping[]) => void}) {
  const [open, setOpen] = useState(false)
  const configureFields = useContext(PostbackFieldsNavigation)
  const [query, setQuery] = useState('')
  const [checked, setChecked] = useState<string[]>([])
  const available = sources.filter(item => !rows.some(row => row.source === item.key))
  const search = query.trim().toLowerCase()
  const options = available.filter(item => [item.label, item.name, item.form, item.call, ...item.aliases ?? []]
    .some(text => text?.toLowerCase().includes(search)))
  const selected = available.filter(item => checked.includes(item.key))
  return <Dialog open={open} onOpenChange={next => {
    if (next) {
      setQuery('')
      setChecked([])
    }
    setOpen(next)
  }}>
    <DialogTrigger render={<Button variant="white" size="sm" />}><Plus />Добавить данные</DialogTrigger>
    <DialogContent className="max-w-xl grid-rows-[auto_auto_minmax(0,1fr)_auto] overflow-hidden gap-(--space-16)">
      <DialogHeader>
        <DialogTitle>Какие данные отправлять</DialogTitle>
        <DialogDescription>Отметьте поля, которые Fixly будет передавать в запросе. Примеры и доля заполнения показаны на демоданных</DialogDescription>
      </DialogHeader>
      <Input variant="search" aria-label="Поиск по полям" placeholder="Название или значение" value={query} onValueChange={setQuery} />
      <ScrollArea className="menu-scroll-area max-h-[50dvh]" viewportProps={{tabIndex:0, style:{overflowX:'hidden'}}}>
        {!options.length && (search || !configureFields || sources.some(item => item.group === 'Поля формы')) ? <p className="text-muted-foreground">
          {search ? 'По вашему запросу ничего не найдено' : 'Все доступные поля уже добавлены'}
        </p> : <div className="grid gap-(--space-4)" role="group" aria-label="Данные для отправки">
          {(['Данные лида','Поля формы','Метки перехода'] as const).map(group => {
            const fields = options.filter(item => item.group === group)
            const missingForm = configureFields && !search && group === 'Поля формы' && !sources.some(item => item.group === group)
            if (!fields.length && !missingForm) return null
            return <Fragment key={group}>
              <h4 className="flow-channel-step-title mb-(--space-4) mt-(--space-12) first:mt-0">
                {group}{group === 'Поля формы' && ' · только заявки'}
              </h4>
              {missingForm && <div className="grid justify-items-start gap-(--space-4)">
                <p className="text-muted-foreground">Здесь появятся свои поля, которые вы свяжете с заявкой в настройках формы</p>
                <Button variant="link" size="sm" className={textLink} onClick={() => {
                  setOpen(false)
                  configureFields()
                }}>Настроить поля формы</Button>
              </div>}
              {fields.some(field => field.needsSnippet) && <p className="mb-(--space-4) text-muted-foreground">Чтобы получать эти метки, подключите JS-сниппет</p>}
              {fields.map(item => <CheckboxOption key={item.key} checked={checked.includes(item.key)}
                onCheckedChange={isChecked => setChecked(previous =>
                  isChecked ? [...previous,item.key] : previous.filter(key => key !== item.key))}
                description={(item.form ? 'Пример · ' + item.form : 'Нет примера') +
                  (item.coverage === undefined ? '' : ' · Есть у ' + item.coverage + '% лидов')}>
                {item.label}
              </CheckboxOption>)}
            </Fragment>
          })}
        </div>}
      </ScrollArea>
      <DialogFooter className="flex-row justify-end">
        <DialogClose render={<Button variant="secondary" />}>Отмена</DialogClose>
        <Button disabled={!selected.length} onClick={() => {
          add(selected.map(item => ({source:item.key, name:item.name})))
          setOpen(false)
        }}>Добавить</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
}

type Settings = {avito?: boolean; config: Postback; update: (patch: Partial<Postback>) => void; sources: Source[]; events: string[]}

function StatusCodes({config, update, events, submitted}: Omit<Settings, 'sources'> & {submitted: boolean}) {
  const id = useId()
  const enabled = config.codesEnabled ?? Object.keys(config.codes).length > 0
  return <Collapsible render={<section />} className="webhook-mapping-setting" aria-labelledby={id+'-heading'} open={enabled}>
    <header className="webhook-mapping-setting-header">
      <h4 id={id+'-heading'}>Свои значения статусов{' '}
        <span className="whitespace-nowrap [font:var(--type-12)] text-muted-foreground">· Не обязательно</span>
      </h4>
      <Switch checked={enabled} onCheckedChange={codesEnabled => update({codesEnabled})}
        aria-labelledby={id+'-heading'} aria-controls={id+'-content'} />
    </header>
    <CollapsibleContent id={id+'-content'} keepMounted inert={!enabled}>
      <div className="webhook-mapping-setting-fields fields-on-muted flow-detail-stack grid-cols-1">
        <p className="webhook-mapping-description text-muted-foreground">Если трекер ждёт свои значения, укажите, что передавать для каждого статуса. Например, для «Подтверждён» можно передать sale</p>
        {events.map((event, index) => {
          const fieldId = id+'-status-'+index
          const value = config.codes[event] ?? event
          const error = enabled && submitted && !value.trim()
          return <div key={event} className="grid gap-(--space-4)">
            <Label htmlFor={fieldId}>{event}</Label>
            <Input id={fieldId} aria-label={'Значение статуса «' + event + '»'} aria-invalid={error || undefined}
              aria-describedby={error ? fieldId+'-error' : undefined} value={value}
              onChange={e => update({codes:{...config.codes, [event]:e.target.value}})} />
            {error && <FieldError id={fieldId+'-error'}>Введите значение статуса или сбросьте изменения</FieldError>}
          </div>
        })}
        <Button className={'justify-self-start ' + textLink} size="sm" variant="link" onClick={() => update({codes:{}})}>Сбросить</Button>
      </div>
    </CollapsibleContent>
  </Collapsible>
}

function DeliveryExample({config, sources, events, avito}: Pick<Settings, 'config' | 'sources' | 'events' | 'avito'>) {
  const [kind, setKind] = useState<'form' | 'call'>('form')
  const rows = config.rows.filter(row => row.name && !mappingErrors(row, config.rows, sources).name)
  return <aside className="grid min-w-0 gap-(--space-12)" aria-label="Пример отправки">
    <header className="flow-webhook-step-heading">
      <h4 className="flow-channel-step-title">Что отправим для каждого статуса</h4>
    </header>
    <Tabs value={kind} onValueChange={value => setKind(value === 'call' ? 'call' : 'form')}>
      <TabsList variant="line" aria-label="Источник лида">
        <TabsTrigger value="form">{avito ? 'Чат Авито' : 'Заявка с формы'}</TabsTrigger>
        <TabsTrigger value="call">Звонок</TabsTrigger>
      </TabsList>
    </Tabs>
    <div className="webhook-lead-preview-values divide-y divide-dashed divide-input">
      {events.map(event => <section key={event} className="grid gap-(--space-8) py-(--space-12) first:pt-0 last:pb-0">
        <h5 className="flow-channel-step-title">{event}</h5>
        {rows.length ? <dl className="grid gap-(--space-4)">
          {rows.map(row => {
            const field = sources.find(item => item.key === row.source)
            const value = valueFor(config, row, sources, event, kind)
            return <div key={row.name} className="postback-pair">
              <dt className="supporting-text">{row.name}</dt>
              <dd>{kind === 'call' && field?.group === 'Поля формы' ? 'Нет у звонков' : value || '—'}</dd>
            </div>
          })}
        </dl> : <p className="supporting-text">Добавьте параметры трекера</p>}
      </section>)}
    </div>
    <p className="supporting-text">Пример данных, которые получит трекер при смене статуса</p>
  </aside>
}

export function MappingFields({heading, separateNote, imported, unknown, ...props}: Settings & {
  heading: ReactNode
  separateNote: ReactNode
  imported: boolean
  unknown: number
  submitted: boolean
}) {
  const {config, update, sources, submitted} = props
  const {rows} = config
  const options = [...sources.map(item => ({value:item.key, label:item.label, description:item.form})),
    {value:'literal', label:'Своё значение', description:'Одинаковое для всех лидов'}]
  function add(fields: Mapping[]) {
    update({rows:[...rows, ...fields]})
  }
  return <div className="flow-setup-split">
    <div className="flow-detail-stack grid-cols-1">
      {heading && <header className="flow-webhook-step-heading">{heading}</header>}
      {separateNote}
      <section className={panel}>
        <div className="grid gap-(--space-8)">
          <h4 className="flow-channel-step-title">{imported ? 'Проверьте поля из ссылки' : 'Какие данные отправлять'}</h4>
          <p className="text-muted-foreground">Укажите, в какой параметр трекера передать каждое поле. Например, для ID клика укажите subid</p>
          {imported && unknown > 0 && <p className="text-muted-foreground" role="status">Выберите данные для выделенных строк</p>}
        </div>
        <div className="postback-table">
          <div className="postback-row postback-head supporting-text" aria-hidden="true">
            <span>Поле Fixly</span><span/><span>Параметр в трекере</span>
          </div>
          {rows.map((row, i) => {
            const item = sources.find(field => field.key === row.source)
            const errors = mappingErrors(row, rows, sources)
            const sourceError = (submitted || row.original || (row.source && row.source !== 'literal')) && errors.source
            const nameError = (submitted || row.name) && errors.name
            const literal = row.source === 'literal'
            const patch = (change: Partial<Mapping>) => update({rows:rows.map((old,index) => index === i ? {...old, ...change} : old)})
            const label = row.name || 'параметр ' + (i + 1)
            return <div className="postback-entry" key={i}>
              <div className="postback-row">
                <div className="postback-source grid gap-(--space-4)">
                  <span className="postback-mobile supporting-text">Поле Fixly</span>
                  <DropdownMenuSelect fullWidth hideLabel label={'Данные Fixly для «' + label + '»'} options={options}
                    placeholder="Выберите поле" value={item || literal ? row.source : ''} aria-invalid={Boolean(sourceError) || undefined}
                    onValueChange={source => patch({source, original:undefined, literal:undefined})} />
                  {literal && <Input value={row.literal ?? ''} aria-label={'Своё значение для «' + label + '»'} placeholder="Например, RUB"
                    aria-invalid={Boolean(sourceError) || undefined} onChange={e => patch({literal:e.target.value})} />}
                </div>
                <ArrowRight size={16} className="postback-arrow text-muted-foreground" aria-hidden="true"/>
                <div className="postback-target grid gap-(--space-4)">
                  <span className="postback-mobile supporting-text">Параметр в трекере</span>
                  <Input aria-label={'Название у вас, строка ' + (i+1)} placeholder="Имя параметра" value={row.name}
                    clearable={false} aria-invalid={Boolean(nameError) || undefined} onChange={e => patch({name:e.target.value})}/>
                </div>
                <IconButton size="sm" variant="white" aria-label={'Удалить «' + label + '»'} className="postback-delete"
                  onClick={() => update({rows:rows.filter((_,index) => index !== i)})}><CloseIcon /></IconButton>
              </div>
              {item?.group === 'Поля формы' && <p className="supporting-text">Только заявки</p>}
              {item?.needsSnippet && <p className="supporting-text">Эта метка появится после подключения JS-сниппета</p>}
              {sourceError && <FieldError>{sourceError}{row.original && ' · В ссылке было ' + row.original}</FieldError>}
              {nameError && <FieldError>{nameError}</FieldError>}
            </div>
          })}
        </div>
        {!rows.length && (submitted ? <FieldError>Добавьте хотя бы один параметр</FieldError> : <p>Выберите, какие данные получит трекер</p>)}
        <div className="flow-detail-inline">
          <AddData sources={sources} rows={rows} add={add}/>
          <Button variant="white" size="sm" onClick={() => add([{source:'literal', name:'', literal:''}])}><Plus/>Своё значение</Button>
        </div>
      </section>
      {rows.some(row => row.source === 'status') && <StatusCodes {...props} />}
    </div>
    <DeliveryExample {...props}/>
  </div>
}

function profilesFor(flow: Flow): PostbackProfile[] {
  const c = flow.connection ?? {}
  if (!c.postbackProfiles && !c.postbacks && !(flow.status === 'active' && c.postbackUrl) && !c.postbackConfig && !Object.keys(c.postbackOverrides ?? {}).length) return []
  const sources = sourcesFor(flow)
  const inactive = inactivePostbackStatuses(c)
  const events = (c.postbackEvents ?? ['Подтверждён','Отклонён']).filter(event =>
    !c.postbackOverrides?.[event] || inactive.includes(event))
  const profiles: PostbackProfile[] = c.postbackProfiles ?? [
    {id:'main', name:'Правило 1', enabled:Boolean(c.postbacks && events.length), events,
      config:initialPostback(c,sources), example:c.postbackExample},
    ...Object.entries(c.postbackOverrides ?? {}).map(([event,config]) => ({
      id:'status-'+event, legacy:'separate' as const, name:event, events:[event], enabled:Boolean(c.postbacks && !inactive.includes(event)),
      config:config.url.includes('?') ? {...config,...parseAddress(config.url,sources)} : config,
    })),
  ]
  const migrated = new Map<string, PostbackDelivery[]>()
  for (const delivery of c.postbackHistory ?? []) {
    const matches = profiles.filter(item => item.events.includes(delivery.event) &&
      item.config.url.split('?')[0] === delivery.url.split('?')[0])
    const owner = profiles.length === 1 ? profiles[0] : matches.length === 1 ? matches[0] : undefined
    if (owner) migrated.set(owner.id, [...(migrated.get(owner.id) ?? []), delivery])
  }
  return profiles.map(profile => ({
    ...profile,
    history:profile.history ?? (c.postbackHistory ? migrated.get(profile.id) ?? []
      : flow.id === '1082' && profile.enabled && profile.events.length ? demoDeliveries(profile.config,profile.events,{},sources) : []),
  }))
}

function profilePatch(profiles: PostbackProfile[]): Partial<FlowConnection> {
  const active = profiles.filter(profile => profile.enabled)
  return {postbackProfiles:profiles, postbacks:Boolean(active.length), postbackUrl:active[0]?.config.url,
    postbackConfig:active[0]?.config, postbackMethod:active[0]?.config.method, postbackEvents:active.flatMap(profile => profile.events),
    postbackOverrides:undefined, postbackInactiveStatuses:undefined, postbackOverridesEnabled:undefined, postbackFields:undefined}
}

function conflictMessage(profiles: PostbackProfile[], id: string | undefined, events: string[]) {
  for (const event of events) {
    const owner = profiles.find(profile => profile.id !== id && profile.enabled && profile.events.includes(event))
    if (owner) return 'Статус «'+event+'» уже подключён в правиле «'+owner.name+'»'
  }
  return ''
}

export function PostbackSetup({flow, step, heading, onStep, actions, save, onCopy, separate, inlineStatus, profileId}: {
  flow: Flow
  step: number
  heading: ReactNode
  onStep: (step: number) => void
  actions: (label: string, action: () => void) => ReactNode
  save: (changes: Partial<FlowConnection>) => void
  onCopy?: (value: string) => Promise<void>
  separate?: string
  profileId?: string
  inlineStatus?: boolean
}) {
  const c = flow.connection ?? {}
  const sources = sourcesFor(flow)
  const profiles = profilesFor(flow)
  const profile = profiles.find(item => item.id === profileId) ?? (!profileId ? profiles[0] : undefined)
  const blank = initialPostback({},sources)
  const defaultName = 'Правило '+(profiles.length+1)
  const [name,setName] = useState(profile?.name ?? defaultName)
  const [config, setConfig] = useState(() => separate ? c.postbackOverrides?.[separate] ?? initialPostback(c,sources)
    : profile?.config ?? (profiles.length ? blank : initialPostback(c,sources)))
  const [selected, setSelected] = useState(profile?.events ?? (profiles.length ? [] : c.postbackEvents ?? ['Подтверждён', 'Отклонён']))
  const [example, setExample] = useState<PostbackExample>(profile?.example ?? {kind:'form', event:''})
  const conflict = !separate && (profile?.enabled ?? true) ? conflictMessage(profiles,profile?.id,selected) : ''
  const [submitted, setSubmitted] = useState(false)
  const [imported, setImported] = useState(!c.postbackConfig && Boolean(c.postbackUrl?.includes('?')))
  const root = useRef<HTMLDivElement>(null)
  const id = useId()
  const events = separate ? [separate] : selected
  const activeExample = {...example, event:events.includes(example.event) ? example.event : events[0]}
  const {rows, url} = config
  const parsed = parseAddress(url.trim(), sources)
  const addressError = submitted && !parsed
  const unknown = rows.filter(row => row.source !== 'literal' && !sources.some(item => item.key === row.source)).length
  const invalid = !rows.length || rows.some(row => {
    const errors = mappingErrors(row, rows, sources)
    return errors.source || errors.name || (row.source === 'status' && config.codesEnabled !== false && events.some(event => !(config.codes[event] ?? event).trim()))
  })
  function update(patch: Partial<Postback>) {
    if (patch.url === '') setImported(false)
    setConfig(prev => ({...prev,...patch}))
  }
  function importUrl(value: string) {
    const result = parseAddress(value.trim(), sources)
    if (!result?.rows.length) {
      update({url:value})
      return
    }
    update(result)
    setImported(true)
  }
  function showErrors() {
    setSubmitted(true)
    requestAnimationFrame(() => {
      const field = root.current?.querySelector<HTMLElement>('[aria-invalid=true], [role=alert]')
      field?.focus({preventScroll:true})
      field?.scrollIntoView({block:'center'})
    })
  }
  function next() {
    if (!separate && (!name.trim() || conflict)) {
      onStep(1)
      return showErrors()
    }
    if (step === 1) {
      if (!parsed || !events.length) return showErrors()
      if (parsed.rows.length) importUrl(url)
      else update({url:parsed.url})
    }
    if (step === 3 && !events.length) {
      onStep(1)
      return showErrors()
    }
    if (step > 1 && invalid) {
      if (step === 3) onStep(2)
      return showErrors()
    }
    if (step < 3) {
      setSubmitted(false)
      onStep(step+1)
      return
    }
    if (separate) save({postbackOverrides:{...c.postbackOverrides,[separate]:config}})
    else {
      const updated: PostbackProfile = {
        id:profile?.id ?? crypto.randomUUID(), name:name.trim(), config, events:selected,
        enabled:profile?.enabled ?? true, example:activeExample,
        history:profile?.history ?? [],
      }
      save(profilePatch(profile ? profiles.map(item => item.id === profile.id ? updated : item) : [...profiles,updated]))
    }
  }
  const settings = {config, update, events, sources, avito:flow.source === 'Авито'}
  const content = (
    <div ref={root} className="postback-setup flow-detail-stack grid-cols-1">
      {step === 1 && <div className="flow-setup-split">
        <div className="flow-detail-stack grid-cols-1">
          {heading && <header className="flow-webhook-step-heading">{heading}</header>}
          {!separate && <div className="grid gap-(--space-4)">
            <Label htmlFor={id+'-name'}>Название правила</Label>
            <Input id={id+'-name'} placeholder={defaultName} value={name} onChange={e => setName(e.target.value)} aria-invalid={submitted && !name.trim() || undefined}/>
            {submitted && !name.trim() && <FieldError>Введите название правила</FieldError>}
          </div>}
          <div className={'flow-setup-intro-controls' + (inlineStatus ? ' webhook-mapping-panel fields-on-muted' : '')}>
            <Label htmlFor={id} className="[font:var(--type-14)] text-foreground">Вставьте ссылку из трекера или CRM целиком. Fixly разберёт её на адрес и параметры</Label>
            <Input id={id} type="url" aria-label="Адрес из трекера или CRM" placeholder="https://tracker.example.ru/postback"
              aria-invalid={addressError || undefined} aria-describedby={addressError ? id+'-error' : undefined}
              value={url} onChange={e => {
                const next = e.target.value
                if (next.length > url.length + 1 && parseAddress(next.trim(), sources)?.rows.length) importUrl(next)
                else update({url:next})
              }}
              onPaste={e => {
                const text = e.clipboardData.getData('text')
                if (parseAddress(text.trim(), sources)?.rows.length) {
                  e.preventDefault()
                  importUrl(text)
                }
              }}/>
            {addressError && <FieldError id={id+'-error'}>Введите полный адрес с https:// или http:// без логина, пароля и фрагмента #</FieldError>}
            <div className="justify-self-start"><AddressExample /></div>
          </div>
          {!separate && <section className={panel} aria-labelledby={id+'-statuses'}>
            <div className="grid gap-(--space-8)">
              <h4 id={id+'-statuses'} className="flow-channel-step-title">Когда отправлять постбэк</h4>
              <p className="text-muted-foreground">Fixly отправит данные, когда лид перейдёт в один из выбранных статусов</p>
            </div>
            <div className="grid gap-(--space-4)" role="group" aria-labelledby={id+'-statuses'}>
              {statuses.map(event => <CheckboxOption key={event} appearance="white-card" checked={selected.includes(event)}
                onCheckedChange={checked => setSelected(checked ? [...selected,event] : selected.filter(item => item !== event))}>{event}</CheckboxOption>)}
            </div>
            {conflict && <FieldError>{conflict}</FieldError>}
            {submitted && !events.length && <FieldError>Выберите хотя бы один статус</FieldError>}
          </section>}
        </div>
        {!separate && <aside className="grid min-w-0 gap-(--space-8)">
          <h4 className="flow-channel-step-title">Зачем нужны постбэки</h4>
          <div className="flow-snippet-benefits-list grid gap-(--space-8)">
            <p>Постбэк — это запрос, который Fixly автоматически отправляет в ваш трекер, например Keitaro или Binom, либо в CRM при смене статуса лида</p>
            <p>Например, лид был в обработке, затем назначили визит, а после этого заявку подтвердили или отклонили. Постбэк передаст каждый статус, который вы выбрали</p>
          </div>
        </aside>}
      </div>}
      {step === 2 && <MappingFields {...settings} heading={heading} separateNote={null}
        imported={imported && rows.length > 0} unknown={unknown} submitted={submitted} />}
      {step === 3 && <>
        {events.length ? <PostbackReview {...settings} heading={heading} note={null} onCopy={onCopy}
          example={activeExample} onExampleChange={setExample}/> : <div className="grid gap-(--space-8)">
          {heading}
          <FieldError>Выберите хотя бы один статус для общего постбэка на первом шаге</FieldError>
        </div>}
      </>}

    </div>
  )
  return <>
    {content}
    {actions(step === 1 ? 'Далее' : step === 2 ? 'Проверить запрос' : profiles.length ? 'Сохранить изменения' : 'Подключить постбэки', next)}
  </>
}

export function ConnectedPostback({flow,onEdit,onSave}: {
  flow: Flow; onEdit:(id:string) => void; onSave:(flow:Flow) => void
}) {
  const profiles = profilesFor(flow)
  const c = flow.connection ?? {}
  const [error,setError] = useState('')
  const [transferId, setTransferId] = useState('')
  const legacy = profiles.find(item => item.id === transferId)
  const main = profiles.find(item => item.id === 'main')
  const undo = legacy?.legacy === 'merged'
  const sources = sourcesFor(flow)
  const canMerge = main?.enabled && parseAddress(main.config.url, sources) && main.config.rows.length &&
    main.config.rows.every(row => {
      const errors = mappingErrors(row, main.config.rows, sources)
      return !errors.source && !errors.name
    })
  function openRule(item: PostbackProfile) {
    if (item.legacy === 'merged') setTransferId(item.id)
    else onEdit(item.id)
  }
  function transfer() {
    if (!legacy || !main) return
    const event = legacy.events[0]
    const conflict = conflictMessage(profiles.filter(item => item !== main && item !== legacy),undefined,[event])
    setTransferId('')
    setError(conflict)
    if (conflict) return
    const updated = profiles.map((item): PostbackProfile => {
      if (item === legacy) return {...item, legacy:undo ? 'separate' : 'merged', enabled:undo}
      if (item !== main) return item
      const events = undo ? item.events.filter(value => value !== event) : [...new Set([...item.events,event])]
      return {...item, events, enabled:item.enabled && events.length > 0}
    })
    onSave({...flow,connection:{...c,...profilePatch(updated)}})
  }
  function toggle(profile: PostbackProfile) {
    const message = !profile.enabled && (!profile.events.length ? 'Выберите статусы в настройках правила' :
      conflictMessage(profiles,profile.id,profile.events))
    setError(message || '')
    if (!message) onSave({...flow,connection:{...c,...profilePatch(profiles.map(item => item.id === profile.id ? {...item,enabled:!item.enabled} : item))}})
  }
  return <section className="flow-detail-stack grid-cols-1">
    <h3 className="flow-channel-step-title">{profiles.some(item => item.enabled) ? 'Постбэки подключены' : 'Правила постбэков'}</h3>
    <div className="min-w-0 rounded-(--radius-panel) bg-muted p-(--space-12)">
      <Table rowStyle="cards" mobileLayout="cards" className="flow-connection-table" aria-label="Правила постбэков">
        <TableHeader>
          <TableRow>
            <TableHead scope="col" className="flow-connection-name">Правило</TableHead>
            <TableHead scope="col">Статусы</TableHead>
            <TableHead scope="col" className="flow-connection-actions"><span className="sr-only">Действия</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody role="rowgroup">
          {profiles.map(item => <TableRow key={item.id} role="row" className="cursor-pointer"
            onClick={({target,currentTarget}) => {
              if (target instanceof Element && currentTarget.contains(target) && !target.closest('button, .flow-connection-actions')) {
                openRule(item)
              }
            }}>
            <TableRowHeader role="rowheader" className="flow-connection-name">
              <div className="flow-connection-label flex items-center gap-(--space-8)">
                <button type="button" className="postback-profile-link min-w-0" onClick={() => openRule(item)}>{item.name}</button>
                <span className="inline-grid shrink-0 justify-items-start">
                  <Badge variant="outline"
                    className={'col-start-1 row-start-1 text-(--text-success)' + (item.enabled ? '' : ' invisible')}
                    aria-hidden={!item.enabled || undefined}>Включён</Badge>
                  <Badge variant="secondary" className={'col-start-1 row-start-1' + (item.enabled ? ' invisible' : '')}
                    aria-hidden={item.enabled || undefined}>Отключён</Badge>
                </span>
              </div>
              <p className="supporting-text mt-(--space-4)">{item.legacy && flow.status === 'active' && 'Старая ссылка · '}{item.config.method} · {item.config.url || 'Адрес не задан'}</p>
            </TableRowHeader>
            <TableCell role="cell" mobileLabel="Статусы" className="flow-connection-status">
              {item.events.join(', ') || '—'}
            </TableCell>
            <TableCell role="cell" className="flow-connection-actions">
              <PostbackProfileMenu profile={item} onEdit={() => onEdit(item.id)} onToggle={() => toggle(item)}
                onTransfer={flow.status === 'active' && main && (item.legacy === 'merged' ||
                  (item.legacy && item.enabled && canMerge))
                  ? () => setTransferId(item.id) : undefined}/>
            </TableCell>
          </TableRow>)}
        </TableBody>
      </Table>
    </div>
    {error && <FieldError>{error}</FieldError>}
    <Dialog open={Boolean(legacy)} onOpenChange={open => {if (!open) setTransferId('')}}>
      {legacy && main && <DialogContent>
        <DialogHeader>
          <DialogTitle>{undo ? 'Вернуть старую ссылку?' : 'Перенести статус в общее правило?'}</DialogTitle>
          <DialogDescription>Статус «{legacy.events[0]}» будет отправляться по правилу «{undo ? legacy.name : main.name}». История отправок сохранится{!undo && ', перенос можно отменить'}</DialogDescription>
        </DialogHeader>
        <div className="flow-detail-code">{(undo ? legacy : main).config.url}</div>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary"/>}>Отмена</DialogClose>
          <Button onClick={transfer}>{undo ? 'Вернуть ссылку' : 'Перенести'}</Button>
        </DialogFooter>
      </DialogContent>}
    </Dialog>
    <Button size="sm" className="justify-self-start" onClick={() => onEdit('new')}><Plus/>Добавить правило</Button>
  </section>
}

function PostbackProfileMenu({profile, onEdit, onToggle, onTransfer}: {
  onTransfer?: () => void
  profile: PostbackProfile
  onEdit: () => void
  onToggle: () => void
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [detail, setDetail] = useState<PostbackDelivery>()
  const history = recentDeliveries(profile.history ?? [])
  return <>
    <DropdownMenu>
      <DropdownMenuTrigger ref={trigger} render={<Button type="button" variant="ghost" size="icon-sm"/>}
        aria-label={`Действия правила «${profile.name}»`}>
        <Ellipsis aria-hidden="true"/>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="menu-surface w-max">
        {profile.legacy !== 'merged' && <DropdownMenuItem onClick={onEdit}>Изменить</DropdownMenuItem>}
        {onTransfer && <DropdownMenuItem onClick={onTransfer}>
          {profile.legacy === 'merged' ? 'Вернуть старую ссылку' : 'Перенести в общее правило'}
        </DropdownMenuItem>}
        {history.length > 0 && <DropdownMenuItem onClick={() => {
          setDetail(undefined)
          setHistoryOpen(true)
        }}>История отправок</DropdownMenuItem>}
        {profile.legacy !== 'merged' && <DropdownMenuItem onClick={onToggle}>{profile.enabled ? 'Отключить' : 'Включить'}</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
    {history.length > 0 && <Drawer open={historyOpen} onOpenChange={setHistoryOpen}>
      <DrawerContent finalFocus={trigger}>
        <PostbackHistory entries={history} profileName={profile.name} detail={detail} onSelect={setDetail}/>
      </DrawerContent>
    </Drawer>}
  </>
}

const attemptForms = ['попытка', 'попытки', 'попыток'] as const

function deliveryResult(delivery: PostbackDelivery) {
  return delivery.result === 'Повторим' ? 'Ошибка' : delivery.result
}

function PostbackHistory({entries, profileName, detail, onSelect}: {
  entries: PostbackDelivery[]
  profileName: string
  detail?: PostbackDelivery
  onSelect: (delivery?: PostbackDelivery) => void
}) {
  const title = useRef<HTMLHeadingElement>(null)
  const selectedEntry = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (detail) title.current?.focus({preventScroll:true})
    else selectedEntry.current?.focus({preventScroll:true})
  }, [detail])

  return <>
    <DrawerHeader>
      <DrawerTitle ref={title} tabIndex={-1}>{detail ? 'Постбэк · лид ' + detail.lead : 'История отправок'}</DrawerTitle>
      <DrawerDescription>{detail ? (detail.kind === 'form' ? 'Заявка' : 'Звонок') + ' · ' + detail.event : profileName}</DrawerDescription>
    </DrawerHeader>
    <DrawerBody hidden={Boolean(detail)}>
      <ul className="grid gap-(--space-8)" aria-label="История отправок">
        {entries.map(item => <li key={item.time+'-'+item.lead+'-'+item.event}>
          <button type="button" className="postback-history-entry" onClick={event => {
            selectedEntry.current = event.currentTarget
            onSelect(item)
          }}>
            <span className="flow-channel-step-title">{deliveryResult(item)}</span>
            <span className="grid grid-cols-2 gap-x-(--space-8) gap-y-(--space-4) [font:var(--type-12-long)] [overflow-wrap:anywhere]">
              <span className="text-muted-foreground">Дата отправки</span>
              <time className="text-end" dateTime={new Date(item.time).toISOString()}>{formatDateTime(item.time)}</time>
              <span className="text-muted-foreground">Лид</span>
              <span className="text-end">{item.lead}</span>
              <span className="text-muted-foreground">Статус</span>
              <span className="text-end">{item.event}</span>
              <span className="text-muted-foreground">Количество попыток</span>
              <span className="text-end">{item.attempts}</span>
            </span>
          </button>
        </li>)}
      </ul>
    </DrawerBody>
    {detail && <>
      <DrawerBody>
        <div className="flow-detail-stack [overflow-wrap:anywhere]">
          <section className="flow-detail-stack">
            <h3 className="[font:var(--type-16)] text-heading">{deliveryResult(detail)} · {formatCount(detail.attempts, attemptForms)}</h3>
            <p className="flow-detail-code">{detail.reply}</p>
          </section>
          <figure className="grid min-w-0 gap-(--space-4)">
            <figcaption className="[font:var(--type-12)] text-muted-foreground">{detail.attempts ? 'Запрос' : 'Подготовленный запрос'}</figcaption>
            <code className="flow-detail-code whitespace-pre-wrap">{detail.method} {detail.url}{detail.body && '\n\n'+detail.body}</code>
          </figure>
          {detail.params.length > 0 && <section className="flow-detail-stack">
            <h3 className="[font:var(--type-16)] text-heading">Параметры {detail.method === 'POST' ? 'в теле запроса' : 'в ссылке'}</h3>
            <KeyValueTable aria-label="Параметры запроса" rows={detail.params}/>
          </section>}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <Button variant="secondary" className="me-auto" onClick={() => onSelect()}><ArrowLeft/>Назад</Button>
      </DrawerFooter>
    </>}
  </>
}
