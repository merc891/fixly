import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { linkColorClasses } from '@/components/ui/link'
import { poolOptions } from './phone-pool'
import { Button } from '@/components/ui/button'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { Field, FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import { TriangleAlert } from 'lucide-react'
import { formatDateTime, today } from '@/lib/date-format'
import { phoneFailures, occupiedNumbers, phoneDigits, phoneLines, dynamicPhone, workingLine, withPhoneLines, type Flow, type PhoneLine } from './flows-data'
import { FlowCopyAddress, FlowSetupCancelLink } from './webhook-field-mapping'
import { CheckResult } from './check-result'

export const ownPhoneMethods = [
  {value:'uri', label:'Переадресация на SIP URI'},
  {value:'trunk', label:'IP-транк'},
  {value:'sip', label:'SIP с логином и паролем'},
] as const

function validNetwork(value: string) {
  const match = /^(\d{1,3}(?:\.\d{1,3}){3})(?:\/(\d{1,2}))?$/.exec(value.trim())
  return match && match[1].split('.').every(part => Number(part) <= 255) && Number(match[2] ?? 32) <= 32
}

export function PhoneField({label, labelAction, error, id: suppliedId, ...props}: ComponentProps<'input'> & {label: string; labelAction?: ReactNode; error?: string; mask?: 'phone'; loadingLabel?: string}) {
  const generatedId = useId()
  const id = suppliedId ?? generatedId
  return <Field className="min-w-0 gap-(--space-4)" data-invalid={Boolean(error)}>
    <Label htmlFor={id} hint={labelAction} className={labelAction ? 'min-h-0' : undefined}>{label}</Label>
    <Input {...props} id={id} aria-invalid={Boolean(error)} aria-describedby={error ? id + '-error' : undefined}/>
    {error && <FieldError id={id + '-error'}>{error}</FieldError>}
  </Field>
}

export function PhoneStepHeading({title, scenario, options, onSelect, disabled, children, openUp}: {
  openUp?: boolean
  children?: ReactNode
  title?: string
  scenario?: string
  options: string[]
  onSelect: (value: string) => void
  disabled?: boolean
}) {
  return <header className="flow-webhook-step-heading phone-step-heading">
    {title && <h3 className="flow-channel-step-title">{title}</h3>}
    {scenario && <details className="supporting-text relative ms-auto text-end">
      <summary className="cursor-pointer">Сценарий демо<span> · {scenario}</span></summary>
      <div className={'absolute end-0 z-10 grid justify-items-end rounded-(--radius-card) bg-popover p-(--space-4) shadow-lg ' + (openUp ? 'bottom-full mb-(--space-4)' : 'top-full mt-(--space-4)')}>
        {children}
        {options.map(option => <Button key={option} size="sm" variant="link" disabled={disabled}
          aria-pressed={scenario === option} onClick={event => {
            onSelect(option)
            event.currentTarget.closest('details')?.removeAttribute('open')
          }}>{option}</Button>)}
      </div>
    </details>}
  </header>
}

export function phoneStatusLabel(line: PhoneLine) {
  if (!line.outage) return 'Работает'
  return Object.entries(phoneFailures).find(([, failure]) => failure.reason === line.outage?.reason)?.[0] ?? 'Нет связи'
}

export function OwnPhoneStatusHeading({title, flow, line, onSave, children}: {
  children?: ReactNode
  title?: string
  flow: Flow
  line: PhoneLine
  onSave: (flow: Flow) => void
}) {
  const failures = Object.entries(phoneFailures).filter(([label]) => label !== 'Ошибка авторизации' || line.method === 'sip')
  const scenario = phoneStatusLabel(line)
  return <PhoneStepHeading title={title} scenario={scenario} openUp={!title}
    options={['Работает', ...failures.map(([label]) => label)]}
    onSelect={value => {
      if (value === scenario) return
      const reason = failures.find(([label]) => label === value)?.[1].reason
      const outage = reason ? {since:Date.now() - 5 * 60_000, reason} : undefined
      onSave(withPhoneLines(flow, phoneLines(flow).map(item => item.number === line.number ? {...item, outage} : item), dynamicPhone(flow)))
    }}>{children}</PhoneStepHeading>
}

function PhoneWarningIcon() {
  return <TriangleAlert aria-hidden="true" className="size-(--size-16) shrink-0 text-destructive"/>
}

export function PhoneConnectionStatus({line, inTable = false}: {line: PhoneLine; inTable?: boolean}) {
  if (!line.outage) return 'Работает'
  const failure = Object.values(phoneFailures).find(item => item.reason === line.outage?.reason)
  return <p role="status" className="flex flex-col items-start gap-(--space-8) md:flex-row">
    {!inTable && <span className="flex h-[1lh] shrink-0 items-center"><PhoneWarningIcon/></span>}
    <span>{failure?.status ?? 'Звонки не поступают'} с {formatDateTime(line.outage.since)}.{inTable ? <br/> : ' '}{failure?.hint ?? line.outage.reason}</span>
  </p>
}

type OwnPhoneSetupProps = {
  flow: Flow
  flows: Flow[]
  allowExisting?: boolean
  edit?: PhoneLine
  title?: string
  description?: string
  submitLabel?: string
  onUnverifiedFinish?: () => void
  onBack?: () => void
  onCancel?: () => void
  onCopy?: (value: string) => Promise<void>
  onSave: (line: PhoneLine) => void
  blocked?: boolean
}

function connectionFields(line?: PhoneLine) {
  return {
    number: line?.number ?? '',
    method: line?.method ?? 'uri',
    server: line?.server ?? '',
    port: line?.port ?? '5060',
    transport: line?.transport ?? 'UDP',
    providerAddresses: line?.providerAddresses ?? '',
    login: line?.login ?? '',
    authName: line?.authName ?? '',
    password: '',
  }
}

export function OwnPhoneSetup({flow, flows, allowExisting, edit, title, submitLabel = 'Завершить', description, onUnverifiedFinish, onBack, onCancel, onCopy, onSave, blocked}: OwnPhoneSetupProps) {
  const verifiedCurrent = edit && workingLine(edit) ? edit : undefined
  const [selected, setSelected] = useState(() => edit ? verifiedCurrent?.number ?? 'new' : undefined)
  const directory = allowExisting ? poolOptions(flow, flows) : undefined
  const fromDirectory = directory && selected !== 'new'
  const savedLine = directory && (selected === verifiedCurrent?.number
    ? verifiedCurrent
    : directory.own.find(line => line.number === selected))
  const numberId = useId()
  const numberErrorId = numberId + '-error'
  const fieldTop = useRef<number | undefined>(undefined)
  useLayoutEffect(() => {
    const field = document.getElementById(numberId)
    if (!field || fieldTop.current === undefined) return
    field.focus({preventScroll:true})
    // WebKit can scroll while the focused menu is removed, before the input receives focus.
    const shift = field.getBoundingClientRect().top - fieldTop.current
    if (shift) window.scrollBy({top:shift, behavior:'instant'})
    fieldTop.current = undefined
  }, [selected, numberId])
  const [fields, setFields] = useState(() => connectionFields(edit))
  const {number, method, server, port, transport, providerAddresses, login, authName, password} = fields
  const [scenario, setScenario] = useState('Успешный звонок')
  const [stage, setStage] = useState<'idle' | 'checking' | 'success'>('idle')
  const checking = stage === 'checking'
  const [attempted, setAttempted] = useState(false)
  const [finishError, setFinishError] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const digits = phoneDigits(number)
  const valid = /^7\d{10}$/.test(digits)
  const readOnlyNumber = Boolean(edit && !allowExisting && !onUnverifiedFinish)
  const [checkedDigits, setCheckedDigits] = useState('')
  const newNumber = !fromDirectory && valid && (!edit || digits !== phoneDigits(edit.number))
  const lookingUp = newNumber && checkedDigits !== digits
  useEffect(() => {
    if (!lookingUp) return
    const timer = window.setTimeout(() => setCheckedDigits(digits), 2000)
    return () => window.clearTimeout(timer)
  }, [digits, lookingUp])
  const owner = !lookingUp && valid && occupiedNumbers(flows, flow.id, edit?.number).get(digits)
  const occupiedError = owner
    ? 'Номер уже привязан к потоку «' + owner.name + '». Укажите свободный номер'
    : !fromDirectory && !lookingUp && valid && directory?.own.some(line => phoneDigits(line.number) === digits)
      ? 'Номер уже есть в телефонии. Выберите его из списка'
      : undefined
  const uri = method === 'uri'
  const sip = method === 'sip'
  const addressReady = !lookingUp && !occupiedError && (!uri || valid)
  const address = uri ? 'sip:flow' + flow.id + '-' + (addressReady ? digits : '00000000000') + '@calls.fixly.example' : 'calls.fixly.example:5060'
  const errors = {
    number: valid ? undefined : fromDirectory ? 'Выберите номер' : 'Введите номер из 11 цифр с кодом страны +7',
    server: !uri && !/^[^\s/:]+$/.test(server.trim()) ? 'Укажите адрес сервера без порта' : undefined,
    port: !uri && (!/^\d+$/.test(port) || +port < 1 || +port > 65535) ? 'Укажите порт от 1 до 65535' : undefined,
    addresses: method === 'trunk' && !providerAddresses.split(',').every(validNetwork) ? 'Укажите IPv4-адреса или подсети через запятую' : undefined,
    login: sip && !login.trim() ? 'Введите логин' : undefined,
    password: sip && !password ? 'Введите пароль' : undefined,
  }

  const numberError = occupiedError || finishError || (attempted ? errors.number : undefined)
  const canFinish = stage === 'success' && !occupiedError && !blocked && !Object.values(errors).some(Boolean)

  function save() {
    if (lookingUp) return
    if (fromDirectory) {
      if (!selected && onUnverifiedFinish) {
        onUnverifiedFinish()
        return
      }
      if (!savedLine || occupiedError || blocked) {
        setFinishError('Выберите свободный номер')
        return
      }
      onSave(savedLine === verifiedCurrent ? savedLine : {...savedLine, date:today()})
      return
    }
    if (!canFinish) {
      if (onUnverifiedFinish && !checking) {
        onUnverifiedFinish()
        return
      }
      setAttempted(true)
      setFinishError(checking ? 'Дождитесь результата проверки связи'
        : !number ? 'Введите номер и проверьте связь'
        : errors.number ?? 'Проверьте связь')
      return
    }
    const line: PhoneLine = {number, method, date:edit && phoneDigits(edit.number) === digits ? edit.date : today()}
    if (!uri) Object.assign(line, {server:server.trim(), port, transport})
    if (sip) Object.assign(line, {login:login.trim(), authName:authName.trim()})
    if (method === 'trunk') line.providerAddresses = providerAddresses.trim()
    onSave(line)
  }

  function resetCheck() {
    setStage('idle')
    setFinishError('')
    setError('')
  }

  function selectNumber(value: string) {
    if (value === selected) return
    fieldTop.current = document.getElementById(numberId)?.getBoundingClientRect().top
    const next = connectionFields(value === edit?.number
      ? edit
      : directory?.own.find(line => line.number === value))
    if (value === 'new') next.method = method
    setSelected(edit && value === edit.number && !verifiedCurrent ? 'new' : value)
    setFields(next)
    setCheckedDigits('')
    setAttempted(false)
    setCopied('')
    setScenario('Успешный звонок')
    resetCheck()
  }

  const finish = useEffectEvent(() => {
    setFinishError('')
    if (scenario in phoneFailures) {
      setStage('idle')
      setError(phoneFailures[scenario as keyof typeof phoneFailures].reason)
    } else {
      setStage('success')
    }
  })
  useEffect(() => {
    if (!checking) return
    const timer = window.setTimeout(finish, 2500)
    return () => window.clearTimeout(timer)
  }, [checking])

  function checkConnection() {
    setAttempted(true)
    setFinishError('')
    setError('')
    if (lookingUp || occupiedError || blocked || Object.values(errors).some(Boolean)) return
    setStage('checking')
  }

  async function copy() {
    if (onCopy) return onCopy(address)
    try { await navigator.clipboard.writeText(address); setCopied('Скопировано') }
    catch { setCopied('Скопируйте значение вручную') }
  }

  return <>
    <PhoneStepHeading title={title} scenario={fromDirectory ? undefined : scenario} disabled={checking}
      options={['Успешный звонок', 'Нет связи','Нет АОН', ...(sip ? ['Ошибка авторизации'] : [])]}
      onSelect={value => {setScenario(value); resetCheck()}}/>
    <fieldset disabled={checking} className="flow-detail-stack grid-cols-1 fields-on-muted webhook-mapping-setting phone-settings" onChange={resetCheck}>
      <div className="mb-(--space-4) grid gap-(--space-8)">
        <h4>Настройки подключения</h4>
        <p className="text-muted-foreground [font:var(--type-14)]">{description && description + '. '}{directory
          ? 'Номера из списка уже проверены. На новый номер Fixly бесплатно позвонит и сразу сбросит звонок, чтобы проверить связь и АОН. Отвечать не нужно'
          : <>Fixly бесплатно позвонит на номер и сразу сбросит звонок. Проверим связь и передачу номера звонящего (АОН). Отвечать не нужно</>}</p>
      </div>
      {fromDirectory ? <div className="grid min-w-0 grid-cols-1 gap-(--space-4)">
        <DropdownMenuSelect id={numberId} fullWidth label="Ваш номер" placeholder="Выберите номер"
          value={selected ?? ''} onValueChange={selectNumber} disabled={checking}
          aria-invalid={Boolean(numberError)} aria-describedby={numberError ? numberErrorId : undefined}
          options={[
            {value:'new', label:'Новый номер'},
            ...(edit ? [{value:edit.number, label:edit.number, description:'Уже в этом потоке'}] : []),
            ...directory.own.map(({number}) => ({value:number, label:number, description:'Свободен'})),
            ...[...directory.assigned.values()].filter(line => line.number !== edit?.number).map(({number, owner}) => ({
              value:number, label:number, description:'Занят · ' + owner.name, disabled:true,
            })),
          ]}/>
        {numberError && <FieldError id={numberErrorId}>{numberError}</FieldError>}
      </div> : <PhoneField id={numberId} label="Ваш номер" mask="phone" placeholder="+7 (900) 000-00-00" value={number}
        labelAction={directory && <button type="button" className={linkColorClasses + ' ms-auto [font:var(--type-12)]'}
          onClick={() => selectNumber('')}>Выбрать<span className="max-[350px]:sr-only"> из списка</span></button>}
        loadingLabel={lookingUp ? 'Проверяем доступность номера' : undefined}
        readOnly={readOnlyNumber} onChange={event => {
          if (phoneDigits(event.target.value) !== digits) setCheckedDigits('')
          setFields({...fields, number:event.target.value})
          setCopied('')
        }}
        error={numberError}/>}
      <DropdownMenuSelect fullWidth label="Способ подключения" placeholder="Выберите номер" value={fromDirectory && !savedLine ? '' : method} options={ownPhoneMethods}
        disabled={checking || fromDirectory} onValueChange={value => {
          setFields({...fields, method:ownPhoneMethods.find(item => item.value === value)!.value})
          setAttempted(false)
          setScenario('Успешный звонок')
          resetCheck()
          setCopied('')
        }}/>
      {!fromDirectory && <>
        {!uri && <>
          <PhoneField label="SIP-сервер провайдера" placeholder="sip.provider.ru" value={server}
            error={attempted ? errors.server : undefined} onChange={event => setFields({...fields, server:event.target.value})}/>
          <div className="grid grid-cols-2 gap-(--space-8)">
            <PhoneField label="Порт" inputMode="numeric" value={port} error={attempted ? errors.port : undefined} onChange={event => setFields({...fields, port:event.target.value})}/>
            <DropdownMenuSelect fullWidth label="Транспорт" options={['UDP','TCP','TLS']} value={transport}
              disabled={checking} onValueChange={value => {setFields({...fields, transport:value}); resetCheck()}}/>
          </div>
        </>}
        {sip ? <>
          <PhoneField label="Логин" value={login} error={attempted ? errors.login : undefined} onChange={event => setFields({...fields, login:event.target.value})}/>
          <PhoneField label="Имя для авторизации, если отличается от логина" value={authName} onChange={event => setFields({...fields, authName:event.target.value})}/>
          <PhoneField label="Пароль" type="password" autoComplete="new-password" value={password}
            error={attempted ? errors.password : undefined} onChange={event => setFields({...fields, password:event.target.value})}/>
        </> : <>
          {!uri && <PhoneField label="IP-адреса провайдера через запятую" placeholder="203.0.113.10, 203.0.113.0/24"
            value={providerAddresses} error={attempted ? errors.addresses : undefined} onChange={event => setFields({...fields, providerAddresses:event.target.value})}/>}
          {(addressReady || directory) && <div className="grid min-w-0 gap-(--space-4)">
            <Label>{uri ? 'Включите переадресацию на этот SIP URI в кабинете оператора' : 'Передайте провайдеру адрес и порт Fixly для настройки IP-транка'}</Label>
            <FlowCopyAddress value={address} placeholder={addressReady ? undefined : 'Здесь появится адрес'}
              copyVariant="white" onCopy={copy}/>
            {copied && <p role="status">{copied}</p>}
          </div>}
        </>}
        <div className="flow-detail-inline">
          <Button size="sm" disabled={lookingUp || checking || Boolean(occupiedError || blocked)}
            onClick={checkConnection}>Проверить связь</Button>
          <div role="status" className="min-w-0 max-w-full">
            {stage === 'checking' && <div className="flex items-center gap-(--space-8) [font:var(--type-12-long)] text-muted-foreground">
              <Spinner aria-hidden="true" className="size-(--size-16) shrink-0"/>
              <span>Проверяем связь и передачу АОН…</span>
            </div>}
            {stage === 'success' && <CheckResult success>Связь установлена, АОН работает</CheckResult>}
            {error && <CheckResult success={false}>{error}</CheckResult>}
          </div>
        </div>
      </>}
    </fieldset>
    {blocked && <p role="alert">Для динамического режима восстановите JS-сниппет или выберите статичный режим</p>}
    <div className="flow-setup-form-footer">
      <Separator/>
      <div className="flow-detail-inline">
        {onBack && <Button variant="secondary" onClick={onBack}>Назад</Button>}
        <Button disabled={lookingUp} onClick={save}>{submitLabel}</Button>
        {onCancel && <FlowSetupCancelLink onCancel={onCancel}/>}
      </div>
    </div>
  </>
}
