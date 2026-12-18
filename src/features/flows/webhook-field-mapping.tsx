import { useId, useState, type ReactNode } from 'react'
import { Copy } from 'lucide-react'
import { CheckIcon, CloseIcon } from '@/components/fixly-icon'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { IconButton } from '@/components/ui/icon-button'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { FieldError } from '@/components/ui/field'
import { Link } from '@/components/ui/link'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { KeyValueTable } from '@/components/ui/table'
import type { FlowConnection } from './flows-data'

const example: Record<string, string> = {
  phone: '+7 (916) 442-18-90', name: 'Иван', city: 'Москва', yclid: '482915003',
  sub_id: 'banner_42', ad_id: 'ad_128', campaign: 'Ремонт весной',
  domain: 'example.com', page_url: 'https://example.com/remont',
}

const customFieldLabels: Record<string, string> = {
  sub_id_1: 'SubID 1', sub_id_2: 'SubID 2', sub_id_3: 'SubID 3', client_id: 'Client ID', comment: 'Комментарий',
}

const formFieldLabels = { name: 'Имя клиента', city: 'Город', click: 'ID клика' }

const visitorLabels = {
  client_id: 'ClientID Метрики', ip: 'IP-адрес', domain: 'Домен',
  page_url: 'Адрес страницы', referrer: 'Источник перехода', device: 'Устройство',
}

export function FlowCopyAddress({ value, connected = false, onCopy }: { value: string; connected?: boolean; onCopy: () => void }) {
  return <div className="flow-setup-copy">
    <code className="flow-detail-code">
      {connected && <CheckIcon className="shrink-0" />}
      <span>{value}</span>
    </code>
    <IconButton aria-label="Скопировать адрес" title="Скопировать адрес" onClick={onCopy}>
      <Copy data-fixly-icon="copy" data-icon-size="inline" />
    </IconButton>
  </div>
}

export function FlowSetupCancelLink({ onCancel }: { onCancel: () => void }) {
  return <Link href="#flow-setup" className="flow-setup-cancel ms-auto" onClick={event => {
    event.preventDefault()
    onCancel()
  }}>Отменить изменения</Link>
}

export function ConnectedWebhook({ connection, address, onCopy, onEdit, onDisconnect }: {
  connection: FlowConnection
  address: string
  onCopy: (value: string) => Promise<void>
  onEdit: () => void
  onDisconnect: () => void
}) {
  const headingId = useId()
  const map = connection.apiMap ?? {}
  const submission = connection.testFields
  const fields = Object.entries({ phone: 'Телефон клиента', ...formFieldLabels })
    .map(([name, label]) => ({
      name, label, source: map[name] || (name === 'phone' ? connection.phoneField : name === 'click' ? map.yclid : undefined),
    }))
  const custom = connection.customFieldsEnabled === false ? [] : connection.customFields ?? []
  const visitor = connection.visitorDataEnabled === false ? {} : connection.visitorMap ?? {}
  const mappings = [
    ...fields,
    ...custom.map(({ name, source }) => ({ name: 'custom-' + name, label: customFieldLabels[name] ?? name, source })),
    ...Object.entries(visitorLabels).map(([name, label]) => ({ name: 'visitor-' + name, label, source: visitor[name] })),
  ]
  const rows = mappings.flatMap(({ name, label, source }) => source
    ? [[label, <code className="font-mono [overflow-wrap:anywhere]">{source}</code>, name] as const]
    : [])

  return <div className="webhook-connected flow-detail-stack">
    <div className="grid gap-(--space-8)">
      <h3 className="flow-channel-step-title">API-канал подключён · поля формы связаны</h3>
      <FlowCopyAddress value={address} connected onCopy={() => onCopy(address)} />
    </div>
    <section aria-labelledby={headingId} className="webhook-mapping-panel flow-detail-stack">
      <header className="flow-webhook-step-heading">
        <h3 id={headingId} className="flow-channel-step-title">Связанные поля</h3>
        {submission && <WebhookJsonLink label="Пример запроса (JSON)" values={submission} />}
      </header>
      {rows.length ? <div className="rounded-(--radius-card) bg-card px-(--space-16)">
        <KeyValueTable aria-label="Связанные поля формы" rows={rows} />
      </div> : <p className="text-muted-foreground">Нет связанных полей</p>}
      {!submission && <p className="text-muted-foreground">Тестовая заявка ещё не получена</p>}
      <div className="flow-detail-inline mt-[calc(var(--space-24)-var(--space-16))]">
        <Button size="sm" onClick={onEdit}>Изменить поля</Button>
        <Button size="sm" variant="white" onClick={onDisconnect}>Отключить канал</Button>
      </div>
    </section>
  </div>
}

function WebhookJsonLink({ label, values }: { label: string; values: Record<string, string> }) {
  return <Dialog>
    <DialogTrigger render={<Button variant="link" size="sm" className="flow-webhook-step-link relative h-auto border-0 px-0 [--button-font:var(--type-14)] before:absolute before:-inset-y-2 before:inset-x-0" />}>
      {label}
    </DialogTrigger>
    <DialogContent className="max-w-xl">
      <DialogHeader>
        <DialogTitle>{label}</DialogTitle>
        <DialogDescription>Поля и значения, которые форма передала в тестовой заявке</DialogDescription>
      </DialogHeader>
      <pre className="flow-detail-code max-h-[60dvh] whitespace-pre-wrap [overflow-wrap:anywhere]"><code className="font-mono">{JSON.stringify(values, null, 2)}</code></pre>
    </DialogContent>
  </Dialog>
}

function MappingDescription({ children }: { children: ReactNode }) {
  return <p className="webhook-mapping-description text-muted-foreground">{children}</p>
}

function isPhone(value = '') {
  return /^[+\d][\d\s()-]*$/.test(value) && /^\d{10,15}$/.test(value.replace(/\D/g, ''))
}

export function WebhookFieldMapping({connection, heading, onBack, onSave, onCancel}: {
  connection: FlowConnection
  heading: ReactNode
  onBack: () => void
  onSave: (changes: Partial<FlowConnection>) => void
  onCancel?: () => void
}) {
  const values = connection.testFields ?? example
  const options = Object.entries(values).map(([source, label]) => ({value: source, label, description: source}))
  const receivedField = (...candidates: (string | undefined)[]) =>
    candidates.find(source => source && Object.hasOwn(values, source) && values[source].trim()) ?? ''
  const savedMap = connection.apiMap
  const [map, setMap] = useState<Record<string, string>>(() => ({
    ...savedMap,
    phone: receivedField(savedMap?.phone, connection.phoneField),
    name: receivedField(savedMap?.name, !isPhone(values.name) ? 'name' : undefined),
    city: receivedField(savedMap?.city, 'city'),
    click: receivedField(savedMap?.click, savedMap?.yclid, 'yclid'),
  }))
  const [visitor, setVisitor] = useState<Record<string, string>>(() => ({
    ...connection.visitorMap,
    ...Object.fromEntries(Object.keys(visitorLabels).map(key =>
      [key, receivedField(connection.visitorMap?.[key], key)])),
  }))
  const [tags, setTags] = useState(() => {
    if (connection.customFields) return connection.customFields
    const defaults = Object.keys(customFieldLabels).map(name => ({
      name, source: receivedField(name, name === 'sub_id_1' ? 'sub_id' : undefined),
    })).filter(tag => tag.source)
    if (savedMap?.campaign) defaults.push({name: 'campaign', source: savedMap.campaign})
    return defaults
  })
  const [tagsEnabled, setTagsEnabled] = useState(() =>
    connection.customFieldsEnabled ?? Boolean(connection.customFields?.length ?? savedMap?.campaign))
  const [visitorEnabled, setVisitorEnabled] = useState(() =>
    connection.visitorDataEnabled ?? Object.values(connection.visitorMap ?? {}).some(Boolean))
  const inputId = useId()
  const [submitted, setSubmitted] = useState(false)
  const phoneError = submitted && !map.phone
  const tagIsValid = (tag: typeof tags[number], rows: typeof tags) => Boolean(values[tag.source]) &&
    /^[A-Za-z0-9_]+$/.test(tag.name) && rows.filter(row => row.name === tag.name).length === 1
  const validTags = tags.every(tag => tagIsValid(tag, tags))

  function select(label: string, value: string, onChange: (source: string) => void, required = false) {
    return <DropdownMenuSelect fullWidth id={required ? inputId + '-phone' : undefined} label={label} value={value || ''} onValueChange={onChange}
      placeholder={required ? 'Выберите поле' : undefined}
      options={options}
      aria-invalid={required && phoneError || undefined}
      aria-describedby={required && phoneError ? inputId + '-phone-error' : undefined} />
  }

  const targetNames = Array.from(new Set([
    ...Object.keys(customFieldLabels),
    ...(connection.customFields?.map(tag => tag.name) ?? (savedMap?.campaign ? ['campaign'] : [])),
  ]))
  const sourceOptions = Object.entries(values).map(([source, sample]) => ({
    value: source, label: source, description: sample,
  }))

  function mapCustomField(name: string, source: string) {
    setTags(previous => [
      ...previous.filter(tag => tag.name !== name),
      ...(source ? [{ name, source }] : []),
    ])
  }

  return <div className="webhook-mapping flow-detail-stack">
    <div className="webhook-mapping-columns">
      <header className="flow-webhook-step-heading col-span-full">
        {heading}
        <WebhookJsonLink label="Полученные данные (JSON)" values={values} />
      </header>
      <div className="flow-detail-stack col-start-1">
        <section className="webhook-mapping-panel fields-on-muted flow-detail-stack grid-cols-1" aria-labelledby={`${inputId}-fields-heading`}>
          <div className="mb-(--space-4) grid gap-(--space-8)">
            <h4 id={`${inputId}-fields-heading`} className="[font:var(--type-14-semibold)] text-heading">Поля формы</h4>
            <MappingDescription>Проверьте соответствие полей формы и заявки, чтобы оператор получал корректные данные. Обязателен только телефон клиента, остальные поля можно пропустить</MappingDescription>
          </div>
          <div className="grid gap-(--space-4)">
            {select('Телефон клиента · Обязательно', map.phone, source => setMap({...map, phone:source}), true)}
            {phoneError && <FieldError id={inputId + '-phone-error'}>Выберите поле формы для телефона клиента</FieldError>}
          </div>
          {Object.entries(formFieldLabels).map(([key,label]) =>
            <div key={key}>{select(label, map[key], source => setMap({...map,[key]:source}))}</div>)}
        </section>
        <div className="webhook-mapping-settings">
          <Collapsible render={<section />} className="webhook-mapping-setting" aria-labelledby={`${inputId}-tags-heading`}
            open={tagsEnabled}>
            <header className="webhook-mapping-setting-header">
              <h4 id={`${inputId}-tags-heading`}>Свои поля{' '}
                <span className="whitespace-nowrap [font:var(--type-12)] text-muted-foreground">· Не обязательно</span>
              </h4>
              <Switch
                checked={tagsEnabled}
                aria-labelledby={`${inputId}-tags-heading`}
                aria-controls={`${inputId}-tags-content`}
                onCheckedChange={setTagsEnabled}
              />
            </header>
            <CollapsibleContent id={`${inputId}-tags-content`} keepMounted inert={!tagsEnabled}>
              <div className="webhook-mapping-setting-fields fields-on-muted flow-detail-stack grid-cols-1">
                <MappingDescription>Выберите, какие поля формы сохранить в заявке для вашей аналитики. Например, свяжите SubID 1 с ID объявления, чтобы видеть, какая реклама привела клиента. Эти данные будут доступны в карточке лида, постбэках и API</MappingDescription>
                {targetNames.map(name => {
                  const target = Object.hasOwn(customFieldLabels, name) ? customFieldLabels[name] : name
                  const source = tags.find(tag => tag.name === name)?.source ?? ''
                  return <div key={name} className="grid grid-cols-[minmax(0,1fr)_var(--control-default)] items-end gap-(--space-8)">
                    <DropdownMenuSelect fullWidth label={target} value={source}
                      options={sourceOptions} placeholder="Выберите поле формы"
                      onValueChange={value => mapCustomField(name, value)} />
                    <IconButton variant="white" disabled={!source} onClick={() => mapCustomField(name, '')}
                      aria-label={`Очистить соответствие для ${target}`} title={`Очистить соответствие для ${target}`}><CloseIcon /></IconButton>
                  </div>
                })}
                {!validTags && <p className="supporting-text" role="status">Проверьте настройки своих полей</p>}
              </div>
            </CollapsibleContent>
          </Collapsible>
          <Collapsible render={<section />} className="webhook-mapping-setting" aria-labelledby={`${inputId}-visitor-heading`}
            open={visitorEnabled}>
            <header className="webhook-mapping-setting-header">
              <h4 id={`${inputId}-visitor-heading`}>Откуда пришёл посетитель{' '}
                <span className="whitespace-nowrap [font:var(--type-12)] text-muted-foreground">· Не обязательно</span>
              </h4>
              <Switch
                checked={visitorEnabled}
                aria-labelledby={`${inputId}-visitor-heading`}
                aria-controls={`${inputId}-visitor-content`}
                onCheckedChange={setVisitorEnabled}
              />
            </header>
            <CollapsibleContent id={`${inputId}-visitor-content`} keepMounted inert={!visitorEnabled}>
              <div className="webhook-mapping-setting-fields fields-on-muted flow-detail-stack grid-cols-1">
                <MappingDescription>{connection.snippetSite ? 'JS-сниппет собирает эти данные автоматически.' : 'Если на сайте установлен JS-сниппет, он соберёт эти данные автоматически.'} Выберите поля, если передаёте данные посетителя со своего сервера.</MappingDescription>
                {connection.snippetSite && <Badge variant="white" className="justify-self-start">Собираются автоматически</Badge>}
                {Object.entries(visitorLabels).map(([key,label]) => <div key={key}>
                  {select(label, visitor[key], source => setVisitor(previous => ({...previous, [key]:source})))}
                </div>)}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </div>
      <figure className="grid min-w-0 gap-(--space-8)">
        <dl className="webhook-lead-preview-values divide-y divide-dashed divide-input">
          {[
            ['Телефон', values[map.phone] ?? 'Не выбран'],
            ['Имя клиента', values[map.name] || 'Новый контакт'],
            ['Город', values[map.city] || 'Нет города'],
          ].map(([label, value]) => (
            <div key={label} className="grid gap-(--space-4) py-(--space-12) first:pt-0 last:pb-0">
              <dt className="[font:var(--type-12)] text-muted-foreground">{label}</dt>
              <dd className="[font:var(--type-14-semibold)] text-muted-foreground [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
        <figcaption className="[font:var(--type-12)] text-muted-foreground">Так оператор увидит данные</figcaption>
      </figure>
    </div>
    <div className="flow-setup-form-footer">
      <Separator />
      <div className="flow-detail-inline">
        <Button variant="secondary" onClick={onBack}>Назад</Button>
        <Button onClick={() => {
          setSubmitted(true)
          if (!map.phone) {
            document.getElementById(inputId + '-phone')?.focus()
            return
          }
          if (tagsEnabled && !validTags) return
          onSave({
            apiMap:map, phoneField:map.phone, testFields:values, visitorMap:visitor, visitorDataEnabled:visitorEnabled,
            customFields:tags, customFieldsEnabled:tagsEnabled, channelChecked:true, received:true, apiDisconnected:false,
          })
        }}>Подключить заявки</Button>
        {onCancel && <FlowSetupCancelLink onCancel={onCancel} />}
      </div>
    </div>
  </div>
}
