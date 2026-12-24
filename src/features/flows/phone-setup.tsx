import { useCallback, useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Ellipsis, RefreshCw } from 'lucide-react'
import { IconButton } from '@/components/ui/icon-button'
import { CheckResult } from './check-result'
import { OwnPhoneSetup, OwnPhoneStatusHeading, PhoneConnectionStatus, ownPhoneMethods, phoneStatusLabel, PhoneField, PhoneStepHeading } from './own-phone-setup'
import { RadioGroup, RadioGroupOption } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { KeyValueTable, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableRowHeader } from '@/components/ui/table'
import { Spinner } from '@/components/ui/spinner'
import { DynamicPool } from './phone-pool-setup'
import { fixlyLine, freeFixlyNumbers, poolLimit } from './phone-pool'
import { formatDate } from '@/lib/date-format'
import { releaseExpiredLines, occupiedNumbers, phoneDigits, workingLine, dynamicPhone, hasStaticPhoneCard, isFlowSnippetConnected, phoneLines, supportsFlowSnippet, withPhoneLines, type Flow, type PhoneLine } from './flows-data'
import { FlowCopyAddress, FlowSetupCancelLink } from './webhook-field-mapping'

function Reservation({until, inline}: {until: number; inline?: boolean}) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.ceil((until - now) / 1000))
  const time = new Date(seconds * 1000).toISOString().slice(11,19)
  if (inline) return <>Осталось {time}</>
  return <p>Бронь до активации потока · осталось <span className="tabular-nums">{time}</span></p>
}

type Props = {
  flow: Flow
  onSave: (flow: Flow) => void
  onConnectSnippet?: () => void
  onCopy?: (value: string) => Promise<void>
}

function Mode({flow, dynamic, change, onConnectSnippet, adding, lineCount}: Pick<Props, 'flow' | 'onConnectSnippet'> & {
  dynamic: boolean
  lineCount?: number
  adding?: boolean
  change: (dynamic: boolean) => void
}) {
  const tooMany = (lineCount ?? phoneLines(flow).length) + (adding ? 1 : 0) > 1
  const site = supportsFlowSnippet(flow.source)
  if (flow.source === 'Авито') return <p className="text-muted-foreground">Укажите номер потока в объявлениях на Авито. Звонки на этот номер поступят операторам, даже если чаты не подключены</p>
  const missing = !site || !isFlowSnippetConnected(flow.connection)
  return <>
    <section className="webhook-mapping-setting flow-detail-stack">
      <h4>Режим телефонии</h4>
      <RadioGroup variant="white-cards" aria-label="Режим телефонии" value={dynamic ? 'dynamic' : 'static'}
        onValueChange={value => change(value === 'dynamic')}>
        <RadioGroupOption value="static" disabled={tooMany} description="Разместите постоянный номер на сайте или в объявлении">Статичный</RadioGroupOption>
        <RadioGroupOption value="dynamic" disabled={!site} description={site
          ? 'JS-сниппет показывает посетителям разные номера, чтобы связать звонки с рекламой'
          : 'Для подмены номеров нужен JS-сниппет. Для этого источника он недоступен'}>
          Динамический
        </RadioGroupOption>
      </RadioGroup>
      {tooMany && <p className="supporting-text">Для статичного режима оставьте один номер</p>}
    </section>
    {dynamic && missing && <section className="webhook-mapping-setting flow-detail-stack">
      <div className="flow-setup-intro-controls">
        <h4>Номера для звонков</h4>
        <p className="text-muted-foreground">{site ? 'Для подмены номеров нужен работающий JS-сниппет на сайте' : 'Для этого источника доступен только статичный режим'}</p>
      </div>
      {site && onConnectSnippet && <div><Button size="sm" onClick={onConnectSnippet}>Подключить JS-сниппет</Button></div>}
    </section>}
  </>
}

const reservationScenarios = ['Бронь активна', 'Бронь истекла']

function StaticNumberDetails({line, expired = false}: {line: PhoneLine, expired?: boolean}) {
  const method = ownPhoneMethods.find(item => item.value === line.method)
  const title = method ? 'Свой номер' : 'Номер Fixly'
  return (
    <section className="webhook-mapping-panel flow-detail-stack">
      <h4 className="flow-channel-step-title">{title}</h4>
      <div className="rounded-(--radius-card) bg-card px-(--space-16)">
        <KeyValueTable aria-label={title} rows={[
          ['Режим телефонии', 'Статичный'],
          ['Дата подключения', formatDate(line.date)],
          ...(method ? [
            ['Способ подключения', method.label],
            ['Связь', <PhoneConnectionStatus line={line}/>],
          ] as const : []),
          ...(line.expires ? [['Бронь до активации потока', expired ? 'Время вышло' : <Reservation until={line.expires} inline/>] as const] : []),
        ]}/>
      </div>
    </section>
  )
}

export function ConnectedPhone({flow, onSave, onCopy, onConnectSnippet, onEdit}: Props & {
  onEdit: (line?: PhoneLine, wholePool?: boolean) => void
}) {
  const lines = phoneLines(flow)
  const dynamic = dynamicPhone(flow)
  const ready = lines.some(workingLine)
  const outage = lines.some(line => line.outage)
  const missing = dynamic && (!supportsFlowSnippet(flow.source) || !isFlowSnippetConnected(flow.connection))
  const [unlinkTarget, setUnlinkTarget] = useState<PhoneLine>()
  const [demoNumber, setDemoNumber] = useState('')
  const ownLines = lines.filter(item => item.method !== 'system')
  const demoLine = ownLines.find(item => item.number === demoNumber) ?? ownLines[0]

  function removeLine(line: PhoneLine) {
    onSave(withPhoneLines(flow, lines.filter(item => item.number !== line.number), dynamic))
  }

  function unlinkConfirmation(line: PhoneLine) {
    return <DialogContent>
      <DialogHeader>
        <DialogTitle>Отвязать номер из потока?</DialogTitle>
        <DialogDescription>Звонки на {line.number} перестанут поступать операторам</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary"/>}>Отмена</DialogClose>
        <DialogClose render={<Button onClick={() => removeLine(line)}/>}>Отвязать номер</DialogClose>
      </DialogFooter>
    </DialogContent>
  }

  const line = lines[0]
  if (hasStaticPhoneCard(flow, lines)) {
    const title = outage ? 'Проверьте связь с оператором' : 'Телефония подключена'
    return <>
      {line.method === 'system'
        ? <PhoneStepHeading title={title} scenario={line.expires ? 'Бронь активна' : undefined}
            options={reservationScenarios} onSelect={value => {
              if (value === 'Бронь истекла' && line.expires) onSave(releaseExpiredLines(flow, line.expires))
            }}/>
        : <OwnPhoneStatusHeading title={title} flow={flow} line={line} onSave={onSave}/>}
      <div className="flow-detail-stack webhook-connected">
        <FlowCopyAddress value={line.number} connected={ready} copyLabel="Скопировать номер" onCopy={() => onCopy?.(line.number)}/>
        <StaticNumberDetails line={line}/>
        <div className="flow-detail-inline">
          {outage && <Button size="sm" onClick={() => onEdit(line)}>Настроить повторно</Button>}
          <Dialog>
            <DialogTrigger render={<Button size="sm" variant={line.outage ? 'secondary' : 'default'}/>}>Отвязать номер</DialogTrigger>
            {unlinkConfirmation(line)}
          </Dialog>
          {!outage && <Button size="sm" variant="secondary" onClick={() => onEdit(line)}>Изменить</Button>}
        </div>
      </div>
    </>
  }

  const title = missing ? 'Восстановите подмену номеров' : outage ? 'Проверьте связь с оператором' : ready ? 'Телефония подключена' : 'Завершите настройку телефонии'
  const demo = demoLine && <OwnPhoneStatusHeading title={dynamic ? undefined : title} flow={flow} line={demoLine} onSave={onSave}>
    {ownLines.length > 1 && <DropdownMenuSelect label="Номер для сценария демо" value={demoLine.number}
      options={ownLines.map(item => ({value:item.number, label:item.number}))} onValueChange={setDemoNumber}/>}
  </OwnPhoneStatusHeading>
  return <>
    {dynamic ? <header className="flow-webhook-step-heading">
      <h3 className="flow-channel-step-title">{title}</h3>
      <span className="ms-auto text-muted-foreground">Выбрано {lines.length} из {poolLimit}</span>
    </header> : demo || <h3 className="flow-channel-step-title">{title}</h3>}
    <div className="flow-detail-stack grid-cols-1">
      {flow.connection?.reservationExpired && <p role="status">Бронь номера Fixly истекла. Вы можете добавить новый номер</p>}
      {missing && onConnectSnippet && <div><Button size="sm" onClick={onConnectSnippet}>Подключить JS-сниппет</Button></div>}
      <section className="min-w-0 rounded-(--radius-panel) bg-muted p-(--space-12)">
        {!dynamic && <div className="flow-setup-intro-controls mb-(--space-8)">
          <h4 className="flow-channel-step-title">Номера потока</h4>
          <p className="text-muted-foreground">Разместите номер на сайте или в объявлении, чтобы получать звонки</p>
        </div>}
        <Table rowStyle="cards" mobileLayout="cards" className="flow-connection-table [--connection-name-width:40%]" aria-label="Подключённые номера">
          <TableHeader>
            <TableRow>
              <TableHead scope="col" className="flow-connection-name">Номер телефона</TableHead>
              <TableHead scope="col">Статус</TableHead>
              <TableHead scope="col" className="flow-connection-actions"><span className="sr-only">Действия</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody role="rowgroup">
            {lines.map(line => <TableRow key={line.number} role="row">
              <TableRowHeader role="rowheader" className="flow-connection-name">
                <div className="flow-connection-label flex flex-wrap items-center gap-x-(--space-8) gap-y-(--space-4) text-heading">
                  <span>{line.number}</span>
                  {line.outage ? <Badge variant="secondary">{phoneStatusLabel(line)}</Badge>
                    : workingLine(line) && <Badge variant="outline" className="text-(--text-success)">Работает</Badge>}
                </div>
                <p className="supporting-text mt-(--space-4)">{line.method === 'system' ? 'Номер Fixly' : 'Свой номер'} · {formatDate(line.date)}</p>
              </TableRowHeader>
              <TableCell role="cell" mobileLabel="Статус" className="flow-connection-status">
                {line.outage ? <PhoneConnectionStatus line={line} inTable/> : line.waitingForSetup
                  ? 'Завершите настройку у провайдера и проверьте связь и АОН'
                  : !line.expires && '—'}
                {line.expires && <Reservation until={line.expires}/>}
              </TableCell>
              <TableCell role="cell" className="flow-connection-actions">
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm"/>}
                    aria-label={`Действия номера ${line.number}`}>
                    <Ellipsis aria-hidden="true"/>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="menu-surface w-max">
                    {!dynamic && <DropdownMenuItem onClick={() => onEdit(line)}>Настроить номер</DropdownMenuItem>}
                    <DropdownMenuItem onClick={() => setUnlinkTarget(line)}>Отвязать</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>)}
          </TableBody>
        </Table>
      </section>
      <Dialog open={Boolean(unlinkTarget)} onOpenChange={open => {if (!open) setUnlinkTarget(undefined)}}>
        {unlinkTarget && unlinkConfirmation(unlinkTarget)}
      </Dialog>
      {dynamic && <div className="flow-detail-inline">
        {lines.length < poolLimit && <Button size="sm" onClick={() => onEdit()}>Добавить номера</Button>}
        <Button size="sm" variant="secondary" onClick={() => onEdit(undefined, true)}>Изменить</Button>
        {demo && <div className="ms-auto">{demo}</div>}
      </div>}
    </div>
  </>
}

type CallCheckStage = 'ready' | 'waiting' | 'success' | 'timeout'

function SystemNumberCheck({number, demoResult, stage, setStage, confirmError}: {
  number: string
  confirmError: string
  demoResult: 'success' | 'timeout'
  stage: CallCheckStage
  setStage: (stage: CallCheckStage) => void
}) {
  const [caller, setCaller] = useState('')
  const [attempted, setAttempted] = useState(false)
  const valid = /^7\d{10}$/.test(phoneDigits(caller))
  useEffect(() => {
    if (stage !== 'waiting') return
    const timer = window.setTimeout(() => setStage(demoResult), 5000)
    return () => window.clearTimeout(timer)
  }, [stage, demoResult, setStage])

  return <section className="webhook-mapping-setting fields-on-muted flow-detail-stack phone-settings">
    <h4>Проверка звонка</h4>
    <p className="text-muted-foreground">После начала проверки позвоните на {number} в течение 5 минут</p>
    <PhoneField label="С какого номера вы позвоните?" mask="phone" placeholder="+7 (900) 000-00-00"
      value={caller} readOnly={stage === 'waiting'}
      error={confirmError || (attempted && !valid ? 'Введите номер из 11 цифр с кодом страны +7' : undefined)}
      onChange={event => {
        setCaller(event.target.value)
        setStage('ready')
      }}/>
    <div className="flow-detail-inline">
      <Button size="sm" disabled={stage === 'waiting'} onClick={() => {
        setAttempted(true)
        setStage(valid ? 'waiting' : 'ready')
      }}>
        {stage === 'success' || stage === 'timeout' ? 'Проверить ещё раз' : 'Начать проверку звонка'}
      </Button>
      <div role="status">
        {stage === 'waiting' && <div className="flex items-center gap-(--space-8) [font:var(--type-12-long)] text-muted-foreground">
          <Spinner role="presentation" aria-hidden="true" aria-label={undefined} className="size-(--size-16) shrink-0"/>
          <span>Ждём звонок…</span>
        </div>}
        {stage === 'success' && <CheckResult success>Звонок принят, номер работает</CheckResult>}
        {stage === 'timeout' && <CheckResult success={false}>Звонок не поступил за 5 минут. Проверьте номер и повторите звонок</CheckResult>}
      </div>
    </div>
  </section>
}

export function PhoneSetup({flow, flows, step, changeStep, onSave, onCancel, onConnectSnippet, onCopy, edit, editPool = false}: Props & {
  flows: Flow[]
  step: number
  changeStep: (step: number) => void
  onCancel?: () => void
  editPool?: boolean
  edit?: PhoneLine
}) {
  const lines = phoneLines(flow)
  const [dynamic, setDynamic] = useState(dynamicPhone(flow))
  const count = editPool ? 0 : lines.filter(line => line.number !== edit?.number).length
  const expiredLine = flow.connection?.expiredStaticLine
  const [chooseMethod, setChooseMethod] = useState(false)
  const rechecking = edit?.method === 'system'
  const [own, setOwn] = useState(edit ? !rechecking : false)
  const [number, setNumber] = useState(edit?.number ?? '')
  const keepingNumber = rechecking && number === edit.number
  const [copied, setCopied] = useState('')
  const [demoResult, setDemoResult] = useState<'success' | 'timeout'>('success')
  const [callCheckStage, setStage] = useState<CallCheckStage>('ready')
  const [confirmError, setConfirmError] = useState('')
  const setCallCheckStage = useCallback((stage: CallCheckStage) => {
    setStage(stage)
    setConfirmError('')
  }, [])
  const busy = occupiedNumbers(flows, flow.id, edit?.number)
  const availableNumbers = freeFixlyNumbers(busy)
  const nextNumber = availableNumbers[(availableNumbers.indexOf(number) + 1) % (availableNumbers.length || 1)]
  const missing = dynamic && (!supportsFlowSnippet(flow.source) || !isFlowSnippetConnected(flow.connection))
  const conflict = busy.has(phoneDigits(number))
  const unavailable = missing || (!dynamic && !editPool && !edit && lines.length > 0) || (step === 2 && (!number || conflict))

  function commit(line: PhoneLine) {
    const next = editPool ? [line] : edit ? lines.map(item => item.number === edit.number ? line : item) : [...lines, line]
    onSave(withPhoneLines(flow, next, dynamic))
  }

  function reserveNumber(value: string) {
    commit(fixlyLine(flow,value))
  }

  function submit() {
    if (unavailable) return
    if (step === 1) {
      if (!own) setNumber(rechecking ? edit.number : availableNumbers[0] ?? '')
      changeStep(2)
    } else if (callCheckStage === 'success') {
      if (keepingNumber) commit(edit)
      else reserveNumber(number)
    } else {
      setConfirmError({
        ready: 'Сначала пройдите проверку звонка',
        waiting: 'Дождитесь результата проверки звонка',
        timeout: 'Чтобы подтвердить номер, повторите проверку звонка',
      }[callCheckStage])
    }
  }

  const copy = async (value: string) => {
    if (onCopy) return onCopy(value)
    try { await navigator.clipboard.writeText(value); setCopied('Скопировано') }
    catch { setCopied('Скопируйте значение вручную') }
  }
  if (step === 1 && expiredLine && !chooseMethod && !lines.length && availableNumbers.length) {
    const available = availableNumbers.includes(expiredLine.number) ? expiredLine.number : availableNumbers[0]
    return <>
      <PhoneStepHeading title="Бронь истекла" scenario="Бронь истекла" options={reservationScenarios}
        onSelect={value => {
          if (value === 'Бронь активна') reserveNumber(available)
        }}/>
      <p role="status" className="text-muted-foreground">Номер {expiredLine.number} больше не закреплён за потоком. {available === expiredLine.number
        ? 'Чтобы привязать его снова, пройдите проверку звонка'
        : 'Этот номер уже занят. Проверьте другой свободный номер'}</p>
      <StaticNumberDetails line={expiredLine} expired/>
      <div className="flow-detail-inline">
        <Button size="sm" onClick={() => {
          setNumber(available)
          changeStep(2)
        }}>Привязать номер</Button>
        <Button size="sm" variant="secondary" onClick={() => setChooseMethod(true)}>Выбрать способ подключения</Button>
      </div>
    </>
  }
  const mode = <Mode flow={flow} dynamic={dynamic} lineCount={editPool ? 0 : undefined} adding={!edit && !editPool} onConnectSnippet={onConnectSnippet} change={setDynamic}/>
  if (dynamic && (!edit || !dynamicPhone(flow))) return <>
    <template data-phone-single-step/>
    <DynamicPool flow={flow} flows={flows} current={edit} editPool={editPool} mode={mode} missing={missing}
      onSave={onSave} onCancel={onCancel} onCopy={onCopy}/>
  </>
  const ownEdit = rechecking ? undefined : edit
  const editingPoolLine = ownEdit && dynamicPhone(flow)
  // When replacing the pool, its verified personal numbers can stay on this flow.
  const ownNumberFlows = editPool && !dynamic ? flows.map(item => item.id !== flow.id ? item : {
    ...item, connection:{...item.connection, lines:lines.filter(line => line.method === 'system' || !workingLine(line))},
  }) : flows
  if (step === 2 && own) return <>
    <OwnPhoneSetup title="Настройте свой номер" flow={flow} flows={ownNumberFlows} edit={ownEdit} allowExisting={!dynamic} onSave={commit} onCopy={onCopy}
      blocked={missing} onBack={editingPoolLine ? onCancel : () => changeStep(1)} onCancel={editingPoolLine ? undefined : onCancel}/>
  </>
  return <>
    <PhoneStepHeading title={step === 1 ? 'Выберите режим и номер' : keepingNumber ? 'Проверьте номер' : 'Подтвердите номер'}
      scenario={step === 2 && number && !conflict ? (demoResult === 'success' ? 'Звонок поступил' : 'Время истекло') : undefined}
      options={['Звонок поступил', 'Время истекло']}
      onSelect={value => setDemoResult(value === 'Звонок поступил' ? 'success' : 'timeout')}/>
    {step === 1 ? <>
      {flow.connection?.reservationExpired && !expiredLine && <p role="status">Бронь истекла. Получите новый номер или подключите свой</p>}
      {mode}
      <section className="webhook-mapping-setting flow-detail-stack">
        <h4>Номер для звонков</h4>
        <RadioGroup variant="white-cards" aria-label="Номер для звонков" value={own ? 'own' : 'free'} onValueChange={value => setOwn(value === 'own')}>
          <RadioGroupOption value="free" disabled={count >= 1} description="Fixly подберёт свободный номер для потока">Получить бесплатный номер</RadioGroupOption>
          <RadioGroupOption value="own" description="Выберите номер из телефонии или подключите новый через своего оператора">Подключить свой номер</RadioGroupOption>
        </RadioGroup>
      </section>
    </> : number ? <><div className="flow-setup-intro-controls">
      {!keepingNumber && <p>{flow.status === 'draft' ? 'После подтверждения забронируем номер на 3 часа. Активируйте поток за это время, чтобы сохранить номер' : 'После подтверждения разместите номер на сайте или в объявлении'}</p>}
      <FlowCopyAddress value={number} connected={keepingNumber} copyLabel="Скопировать номер" onCopy={() => copy(number)}
        beforeCopy={(!rechecking || flow.status === 'active') && <IconButton aria-label="Другой номер" title="Другой номер"
          disabled={callCheckStage === 'waiting' || !nextNumber || nextNumber === number}
          onClick={() => {
            setNumber(nextNumber)
            setCopied('')
            setCallCheckStage('ready')
          }}><RefreshCw data-icon-size="inline"/></IconButton>}/>
    </div>
      {!conflict && <SystemNumberCheck key={number} number={number} demoResult={demoResult}
        stage={callCheckStage} setStage={setCallCheckStage} confirmError={confirmError}/>}
    </> : <p role="alert">Свободных номеров нет. Вернитесь назад и подключите свой номер</p>}
    {copied && <p role="status">{copied}</p>}
    {step === 2 && conflict && <p role="alert" className="text-destructive">Номер уже занят. Вернитесь назад и получите другой номер</p>}
    <div className="flow-setup-form-footer">
      <Separator/>
      <div className="flow-detail-inline">
        {step === 2 && <Button variant="secondary" onClick={() => {
          setCopied('')
          setNumber('')
          setCallCheckStage('ready')
          changeStep(1)
        }}>Назад</Button>}
        <Button disabled={unavailable} onClick={submit}>
          {step === 1 ? own || rechecking ? 'Далее' : 'Получить номер' : 'Подтвердить номер'}
        </Button>
        {onCancel && <FlowSetupCancelLink onCancel={onCancel}/>}
      </div>
    </div>
  </>
}
