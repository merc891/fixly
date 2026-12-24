import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { CheckResult } from './check-result'
import { Chevron, InfoIcon } from '@/components/fixly-icon'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { RadioGroup, RadioGroupOption } from '@/components/ui/radio-group'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FlowCopyAddress } from './webhook-field-mapping'
import { exampleRequest, type Postback, type PostbackExample, type Source } from './postback-data'

export const postbackPanel = 'webhook-mapping-panel fields-on-muted flow-detail-stack grid-cols-1'
const demoReplies = {
  '200 OK': 'Трекер принял запрос (ответ 200)',
  '400 Bad Request': 'Трекер отклонил запрос (ответ 400). Проверьте имена параметров и значения статусов',
  '500 Server Error': 'Ошибка на стороне трекера (ответ 500). Повторите проверку позже',
  'Таймаут': 'Трекер не ответил за 5 секунд. Попробуйте ещё раз',
  'Нет соединения': 'Не удалось открыть адрес. Проверьте ссылку из трекера',
}

type Reply = keyof typeof demoReplies

function TestButton({disabled, reply}: {disabled: boolean; reply: Reply}) {
  const [state, setState] = useState<'idle' | 'pending' | 'done'>('idle')
  useEffect(() => {
    if (state !== 'pending') return
    const timer = window.setTimeout(() => setState('done'), reply === 'Таймаут' ? 5000 : 650)
    return () => window.clearTimeout(timer)
  }, [reply, state])

  const busy = state === 'pending'
  const success = reply === '200 OK'
  return <div className="flow-detail-inline">
    <Button size="sm" disabled={busy || disabled} onClick={() => setState('pending')}>
      {busy && <Spinner className="size-(--size-16)" />}
      {busy ? 'Отправляем…' : 'Отправить тестовый постбэк'}
    </Button>
    <div role="status" className="min-w-0 max-w-full">
      {disabled ? <p className="supporting-text">В этом примере нет данных для отправки</p>
        : state === 'done' ? <CheckResult success={success}>{demoReplies[reply]}</CheckResult> : null}
    </div>
  </div>
}

export function PostbackRequest({method, request, onCopy}: {
  method: Postback['method']
  request: ReturnType<typeof exampleRequest>
  onCopy?: (value: string) => Promise<void>
}) {
  return <div className="postback-request">
    {method === 'GET' ? <FlowCopyAddress value={request.text} copyVariant="white" copyLabel="Скопировать запрос"
      onCopy={() => onCopy ? onCopy(request.url) : navigator.clipboard.writeText(request.url)}/>
      : <div className="flow-detail-code postback-body">
        <code>POST {request.url}</code>
        {request.params.size > 0 && <dl className="postback-body-params" aria-label="Параметры тела запроса">
          {[...request.params].map(([name,value]) => <Fragment key={name}>
            <dt>{name}</dt>
            <dd><span aria-hidden="true">=</span><span>{value}</span></dd>
          </Fragment>)}
        </dl>}
      </div>}
  </div>
}

export function PostbackMethod({value, onChange}: {value: Postback['method']; onChange: (method: Postback['method']) => void}) {
  return <RadioGroup<Postback['method']> variant="white-cards" aria-label="Способ отправки"
    value={value} onValueChange={onChange}>
    <RadioGroupOption value="GET" description="Данные в ссылке">GET</RadioGroupOption>
    <RadioGroupOption value="POST" description="Данные в теле запроса">POST</RadioGroupOption>
  </RadioGroup>
}

type PreviewProps = {
  avito?: boolean
  showMethod?: boolean
  config: Postback
  events: string[]
  sources: Source[]
  update: (patch: Partial<Postback>) => void
  heading: ReactNode
  note: ReactNode
  example: PostbackExample
  onExampleChange: (example: PostbackExample) => void
  onCopy?: (value: string) => Promise<void>
}

export function PostbackReview({avito, config, events, sources, update, heading, note, example, onExampleChange, onCopy, showMethod = true}: PreviewProps) {
  const {kind, event} = example
  const [reply, setReply] = useState<Reply>('200 OK')
  const request = exampleRequest(config, sources, event, kind)
  const lengthExamples = showMethod ? events : [event]
  const longest = config.method === 'GET' ? Math.max(...lengthExamples.flatMap(status =>
    (['form', 'call'] as const).map(type => exampleRequest(config, sources, status, type).url.length))) : 0
  const omitted = config.rows.filter(row => !request.params.has(row.name)).map(row => row.name)
  const needsSnippet = config.rows.some(row => sources.find(field => field.key === row.source)?.needsSnippet)

  return <div className="flow-setup-split">
    <div className="flow-detail-stack grid-cols-1">
      {heading && <header className="flow-webhook-step-heading">{heading}</header>}
      {note}
      {(showMethod || longest > 2000) && <section className={postbackPanel}>
        {showMethod && <h4 className="flow-channel-step-title">Способ отправки</h4>}
        {showMethod && <PostbackMethod value={config.method} onChange={method => update({method})}/>}
        {longest > 2000 && <Alert className="postback-warning border-0 bg-card">
          <InfoIcon />
          <AlertTitle className="[font:var(--type-14-semibold)]">Ссылка длиннее 2 000 символов</AlertTitle>
          <AlertDescription className="grid justify-items-start gap-(--space-8)">
            В примерах длина ссылки достигает {longest.toLocaleString('ru-RU')} символов. Трекер может отклонить запрос
            {showMethod ? <Button size="sm" variant="link" className="px-0" onClick={() => update({method:'POST'})}>Переключить на POST</Button>
              : <span>Выберите POST в настройках способа отправки этого запроса</span>}
          </AlertDescription>
        </Alert>}
      </section>}
      <section className={postbackPanel}>
        <div className="grid gap-(--space-8)">
          <h4 className="flow-channel-step-title">Проверка</h4>
          <p className="text-muted-foreground">{events.length > 1
            ? 'Выберите тип лида и статус, чтобы увидеть запрос на примере'
            : 'Переключайтесь между заявкой и звонком, чтобы сравнить запросы'}</p>
        </div>
        <Tabs value={kind} onValueChange={value => onExampleChange({event, kind:value === 'form' ? 'form' : 'call'})}>
          <TabsList variant="line" aria-label="Тип лида">
            <TabsTrigger value="form">{avito ? 'Чат Авито' : 'Заявка'}</TabsTrigger>
            <TabsTrigger value="call">Звонок</TabsTrigger>
          </TabsList>
        </Tabs>
        {events.length > 1 ? <div className="w-(--dropdown-menu-width) max-w-full justify-self-start">
          <DropdownMenuSelect label="Статус" fullWidth
            value={event} options={events} onValueChange={event => onExampleChange({event, kind})}/>
        </div> : <span>{event}</span>}
        <PostbackRequest method={config.method} request={request} onCopy={onCopy}/>
        <TestButton key={JSON.stringify([event,kind,request.text,reply])} disabled={!request.params.size} reply={reply}/>
      </section>
    </div>
    <aside className="grid min-w-0 gap-(--space-12)" aria-label="Параметры запроса">
      <header className="flow-webhook-step-heading">
        <h4 className="flow-channel-step-title">Что получит трекер</h4>
      </header>
      <dl className="webhook-lead-preview-values divide-y divide-dashed divide-input">
        {[...request.params].map(([name,value]) =>
          <div key={name} className="grid gap-(--space-4) py-(--space-12) first:pt-0 last:pb-0">
            <dt className="supporting-text">{name}</dt>
            <dd className="postback-param-value [font:var(--type-14-semibold)] text-muted-foreground">{value}</dd>
          </div>)}
        {omitted.map(name => <div key={name} className="grid gap-(--space-4) py-(--space-12) first:pt-0 last:pb-0">
          <dt className="supporting-text">{name}</dt>
          <dd className="text-muted-foreground">Пропустим · нет значения</dd>
        </div>)}
      </dl>
      <p className="supporting-text">Пример для {kind === 'call' ? 'звонка' : avito ? 'чата Авито' : 'заявки с формы'} со статусом «{event}»</p>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button size="sm-regular" variant="link" className="justify-self-start px-0" />}>
          Сценарий демо · {reply.replace(/^(\d+) .+$/, '$1')}<Chevron direction="down"/>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="menu-surface w-fit">
          {Object.keys(demoReplies).map(result => <DropdownMenuItem key={result} onClick={() => setReply(result as Reply)}>
            {result}
          </DropdownMenuItem>)}
        </DropdownMenuContent>
      </DropdownMenu>
      {needsSnippet && <p className="supporting-text">Для передачи меток подключите JS-сниппет</p>}
    </aside>
  </div>
}
