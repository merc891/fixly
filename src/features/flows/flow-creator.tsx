import { Copy } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { IconButton } from '@/components/ui/icon-button'
import { Card, CardContent } from '@/components/ui/card'
import { Toaster, useToast } from '@/components/ui/toast'
import { Field, FieldError } from '@/components/ui/field'
import { Badge } from '@/components/ui/badge'
import { FieldHint } from '@/components/ui/field-hint'
import { ScrollArea } from '@/components/ui/scroll-area'
import { DrawerBody, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Link } from '@/components/ui/link'
import { Button } from '@/components/ui/button'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupOption } from '@/components/ui/radio-group'
import { KeyValueTable } from '@/components/ui/table'
import { StepIndicator } from '@/components/ui/step-indicator'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { connectableOffers, directoryOffers, offerOptionDescription } from '@/features/offers/offer-catalog'
import { today } from '@/lib/date-format'
import { occupiedNumbers, phoneDigits, ownNumbers, flowLink, flowSources, flowTools, nextFlowId, type Flow, type FlowConnection } from './flows-data'
import '@/styles/flow-creator.css'

const offers = connectableOffers.filter(({ id }) => !directoryOffers.some((entry) =>
  entry.offer.id === id && (entry.state.kind === 'private' || entry.state.kind === 'upcoming')))
const systemNumbers = ['+7 (495) 790-15-62', '+7 (495) 640-22-18', '+7 (499) 350-71-40']
const noPhone = 'Без номера'
const phoneKinds = ['Свой номер', 'Номер системы', 'Коллтрекинг Яндекса'] as const
const sampleLead = { name: 'Иван', phone: '+7 (900) 000-00-00', city: 'Москва' }

type ValidationField = 'name' | 'offer' | 'scenario' | 'source' | 'avito' | 'phone' | 'counter' | 'postback' | 'lead'
type ValidationErrors = Partial<Record<ValidationField, string>>

type Props = {
  draftId: string | null
  offerId: string | null
  flows: Flow[]
  moderation: boolean
  onSave: (flow: Flow) => void
  onExit: (draft: boolean) => void
  onLaunch: (flow: Flow) => void
}

export function FlowCreator(props: Props) {
  return <Toaster timeout={3000} position="center" className="creator-toast-viewport"><FlowCreatorForm {...props} /></Toaster>
}

function FlowCreatorForm({ draftId, offerId, flows, moderation, onSave, onExit, onLaunch }: Props) {
  const toast = useToast()
  const [flow, setFlow] = useState<Flow>(() => {
    const existing = flows.find((item) => item.id === draftId)
    if (existing) return { ...existing, connection: { avitoConnected: existing.source === 'Авито', counter: existing.phoneTool === 'Коллтрекинг Яндекса' ? 'Сайт услуг · 84210650' : undefined, ...existing.connection, review: existing.status === 'draft' ? existing.connection?.review : false } }
    const id = nextFlowId(flows)
    const offer = offers.find((item) => item.id === offerId)?.title ?? ''
    return { id, offer, source: '', name: offer ? offer + ' ' + id : '', date: today(), status: 'draft' }
  })
  const [editing] = useState(flow.status !== 'draft')
  const c = flow.connection ?? {}
  const [isExistingDraft] = useState(() => flows.some((item) => item.id === draftId && item.status === 'draft'))
  const offerList = useRef<HTMLDivElement>(null)
  const [offerListHeight, setOfferListHeight] = useState(320)
  const [errors, setErrors] = useState<ValidationErrors>({})
  const [validationAttempt, setValidationAttempt] = useState(0)
  const [now, setNow] = useState(Date.now)
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { body.current?.scrollTo(0, 0) }, [c.review])
  useLayoutEffect(() => {
    if (!validationAttempt) return
    const target = body.current?.querySelector<HTMLElement>('[data-validation-error="true"]')
    if (!target) return
    target.scrollIntoView({ block: 'start', behavior: 'smooth' })
    target.querySelector<HTMLElement>('[aria-invalid="true"], input, button, [role="radio"]')?.focus({ preventScroll: true })
  }, [validationAttempt])
  useEffect(() => {
    if (!c.reservedUntil) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [c.reservedUntil])
  useLayoutEffect(() => {
    const list = offerList.current
    if (!list) return
    const options = [...list.querySelectorAll<HTMLElement>('[data-slot="radio-group-option"]')].slice(0, 5)
    const measure = () => {
      if (options.length) setOfferListHeight(Math.ceil(options[options.length - 1].getBoundingClientRect().bottom - options[0].getBoundingClientRect().top))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    options.forEach((option) => observer.observe(option))
    return () => observer.disconnect()
  }, [c.review])
  const avito = flow.source === 'Авито'
  const systemPhone = flow.phoneTool === 'Номер системы'
  const tracking = flow.phoneTool === 'Коллтрекинг Яндекса'
  const expired = systemPhone && Boolean(c.reservedUntil && now >= c.reservedUntil)
  const number = flow.phones?.[0]
  const busy = occupiedNumbers(flows, flow.id, flows.find(item => item.id === flow.id)?.phones?.[0])
  const availableNumber = systemNumbers.find(candidate => !busy.has(phoneDigits(candidate)))
  const availableOffers = [...new Map(offers.map((offer) => [offer.id, offer])).values()]

  function updateDraft(changes: Partial<Flow>, connection: Partial<FlowConnection> = {}) {
    const settings = { ...c, ...connection }
    const next = { ...flow, ...changes, connection: settings }
    setFlow(next)
    setErrors((previous) => Object.values(previous).some(Boolean) ? validation(next) : previous)
  }

  function validation(value = flow): ValidationErrors {
    const settings = value.connection ?? {}
    const phone = value.phones?.[0]
    return {
      name: value.name.trim().length < 3 ? 'Введите название длиной от трёх символов' : undefined,
      offer: !value.offer ? 'Выберите оффер' : undefined,
      scenario: !value.scenario ? 'Выберите сценарий' : undefined,
      source: !value.source ? 'Выберите источник трафика' : undefined,
      avito: value.source === 'Авито' && !settings.avitoConnected ? 'Подключите демо-аккаунт' : undefined,
      phone: phone && busy.has(phoneDigits(phone)) ? 'Этот номер уже привязан к другому потоку' : value.phoneTool === 'Номер системы' && (moderation || !phone || (settings.reservedUntil !== undefined && Date.now() >= settings.reservedUntil))
        ? 'Закрепите доступный номер системы или выберите другой вариант телефонии'
        : value.phoneTool === 'Свой номер' && !phone ? 'Выберите свой номер' : undefined,
      counter: value.phoneTool === 'Коллтрекинг Яндекса' && !settings.counter ? 'Выберите счётчик Метрики' : undefined,
      postback: settings.postbacks && !/^https?:\/\/[^\s/]+(?:\/[^\s]*)?$/i.test(settings.postbackUrl ?? '') ? 'Введите полный URL для постбэков' : undefined,
    }
  }

  function showErrors(next: ValidationErrors) {
    setErrors(next)
    setValidationAttempt((attempt) => attempt + 1)
  }

  function review() {
    const next = validation()
    if (Object.values(next).some(Boolean)) return showErrors(next)
    updateDraft({}, { review: true })
  }

  function commitEdit() {
    const next = validation()
    if (Object.values(next).some(Boolean)) return showErrors(next)
    onSave({ ...flow, name: flow.name.trim(), connection: { ...c, review: false } })
    onExit(false)
  }

  function launch() {
    const next = validation()
    if (Object.values(next).some(Boolean)) {
      updateDraft({}, { review: false })
      showErrors(next)
      return
    }
    if (!c.channelChecked && !c.phoneChecked) return
    const active: Flow = { ...flow, status: 'active', demoStatistics: false, name: flow.name.trim(), draftProgress: undefined,
      connection: { ...c, reservedUntil: undefined } }
    onSave(active)
    onLaunch(active)
    onExit(false)
  }

  return <>
    <DrawerHeader>
      <DrawerTitle>{editing ? 'Редактирование потока' : 'Создание потока'}</DrawerTitle>
      {isExistingDraft && <Badge variant="secondary">Незавершённый</Badge>}
    </DrawerHeader>
    <DrawerBody ref={body} className="flow-creator">
    {!c.review ? <>
      <Field className="creator-name-field" data-invalid={Boolean(errors.name)} data-validation-error={Boolean(errors.name)}><Label htmlFor="flow-title">Название потока</Label>
        <Input id="flow-title" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'flow-name-error' : undefined} placeholder="Заполнится при выборе оффера" value={flow.name} onChange={(e) => updateDraft({ name: e.target.value }, { customName: Boolean(e.target.value.trim()) })} />
        {errors.name && <FieldError id="flow-name-error">{errors.name}</FieldError>}
      </Field>
      <section className="creator-panel" data-validation-error={Boolean(errors.offer)}><div className="creator-group-heading"><h2 id="creator-offer-heading">Оффер</h2>{errors.offer && <FieldError id="flow-offer-error">{errors.offer}</FieldError>}</div>
        <ScrollArea ref={offerList} className="creator-offer-scroll" style={{ height: offerListHeight }}>
        <RadioGroup className="creator-offers" aria-invalid={Boolean(errors.offer)} aria-describedby={errors.offer ? 'flow-offer-error' : undefined} variant="filled-cards" aria-labelledby="creator-offer-heading" value={flow.offer} onValueChange={(offer: string) => {
          updateDraft({ offer, name: c.customName && flow.name.trim() ? flow.name : offer + ' ' + flow.id })
        }}>
          {flow.offer && flow.offer !== 'Все офферы' && !availableOffers.some((offer) => offer.title === flow.offer) && <RadioGroupOption value={flow.offer}>{flow.offer}</RadioGroupOption>}
          <RadioGroupOption value="Все офферы" description="Контакт-центр определит услугу по заявке">Все офферы</RadioGroupOption>
          {availableOffers.map(offer => <RadioGroupOption key={offer.id} value={offer.title}
            description={offerOptionDescription(offer)}>{offer.title}</RadioGroupOption>)}
        </RadioGroup>
        </ScrollArea>
      </section>


      <section className="creator-panel" data-validation-error={Boolean(errors.scenario)}><div className="creator-group-heading"><h2>Сценарий</h2>{errors.scenario && <FieldError id="flow-scenario-error">{errors.scenario}</FieldError>}</div>
        <RadioGroup aria-label="Сценарий разговора" aria-invalid={Boolean(errors.scenario)} aria-describedby={errors.scenario ? 'flow-scenario-error' : undefined} variant="filled-cards" value={flow.scenario ?? ''} onValueChange={(scenario: NonNullable<Flow['scenario']> | '') => updateDraft({ scenario: scenario || undefined })} className="creator-scenarios">
          <RadioGroupOption value="Компания" description="Оператор представится сервисной компанией">Компания</RadioGroupOption>
          <RadioGroupOption value="Частный мастер" description="Оператор ответит от имени мастера">Частный мастер</RadioGroupOption>
        </RadioGroup>
        <div><Label htmlFor="flow-comment">Комментарий оператору · Необязательно</Label><Textarea id="flow-comment" value={c.comment ?? ''} onChange={(e) => updateDraft({}, { comment: e.target.value })} /></div>
      </section>
      <section className="creator-panel" data-validation-error={Boolean(errors.source || errors.avito || errors.phone || errors.counter)}><div className="creator-group-heading"><h2>Источник и подключение</h2>{(errors.source || errors.avito || errors.phone || errors.counter) && <FieldError id="flow-connection-error">{errors.source || errors.avito || errors.phone || errors.counter}</FieldError>}</div>
        <DropdownMenuSelect fullWidth label="Источник трафика" aria-invalid={Boolean(errors.source)} aria-describedby={errors.source ? 'flow-connection-error' : undefined} placeholder="Выберите источник" options={flowSources} value={flow.source} onValueChange={(source) => {
          if (flow.source === source) return
          updateDraft({ source, ...(tracking && source !== flowSources[0] ? { phoneTool: undefined, phones: [] } : {}) },
            { channelChecked: false, received: false, phoneField: '', phoneChecked: false, avitoConnected: false, counter: '' })
        }} />
        {flow.source && <>
          {avito ? <Button variant="secondary" disabled={c.avitoConnected} onClick={() => updateDraft({}, { avitoConnected: true })}>{c.avitoConnected ? 'Демо-аккаунт подключён' : 'Подключить демо-аккаунт'}</Button>
            : <Field className="gap-(--space-4)"><Label htmlFor="flow-hook" hint={<FieldHint label="Как подключить вебхук">Укажите ссылку в настройках формы или CRM. В предпросмотре используется демоадрес</FieldHint>}>Вебхук для заявок</Label>
              <div className="creator-webhook"><Input id="flow-hook" readOnly value={flowLink(flow)} /><IconButton aria-label="Скопировать вебхук" onClick={async () => {
                try { await navigator.clipboard.writeText(flowLink(flow)); toast.add({ id: 'flow-copy', type: 'success', title: 'Ссылка скопирована', timeout: 5000 }) }
                catch { toast.add({ id: 'flow-copy', type: 'error', title: 'Выделите ссылку и скопируйте вручную' }) }
              }}><Copy aria-hidden="true" data-fixly-icon="copy" data-icon-size="large" /></IconButton></div>
            </Field>}
          <DropdownMenuSelect label="Телефония" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'flow-connection-error' : undefined} fullWidth value={flow.phoneTool ?? noPhone}
            labelAction={<FieldHint label="Как работает телефония">Выберите свой номер, закрепите номер системы на три часа или принимайте только заявки без номера</FieldHint>}
            options={[{ value: noPhone, label: noPhone }, ...phoneKinds.filter((kind) => (kind !== 'Коллтрекинг Яндекса' || tracking) && (kind !== 'Номер системы' || !moderation))
              .map((kind) => ({ value: kind, label: kind === 'Номер системы' ? kind + ' · ' + (systemPhone && number && !expired ? number : availableNumber ?? 'Нет свободных номеров') : kind }))]}
            onValueChange={(value) => updateDraft({ phoneTool: phoneKinds.find((kind) => kind === value), phones: [] }, { phoneChecked: false, counter: '', reservedUntil: undefined })} />
          {flow.phoneTool === 'Свой номер' && <DropdownMenuSelect fullWidth label="Ваш номер" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'flow-connection-error' : undefined} options={[...new Set([...ownNumbers, ...(flow.phones ?? [])])].filter(item => !busy.has(phoneDigits(item)))} value={number ?? ''} onValueChange={(phone) => updateDraft({ phones: [phone] }, { phoneChecked: false })} />}
          {systemPhone && <div className="creator-inset">
            {expired && <p role="alert">Бронь истекла. Закрепите свободный номер</p>}
            {!availableNumber && (!number || expired) && <p>Свободных номеров сейчас нет</p>}
            <Button variant={number && !expired ? 'secondary' : 'default'} disabled={!availableNumber && (!number || expired)} onClick={() => number && !expired ? updateDraft({ phones: [] }, { reservedUntil: undefined, phoneChecked: false }) :
              availableNumber && updateDraft({ phones: [availableNumber] }, { reservedUntil: Date.now() + 3 * 3600000, phoneChecked: false })}>{number && !expired ? 'Освободить номер' : 'Закрепить на 3 часа'}</Button></div>}
          {tracking && <DropdownMenuSelect fullWidth label="Счётчик Яндекс Метрики" aria-invalid={Boolean(errors.counter)} aria-describedby={errors.counter ? 'flow-connection-error' : undefined} placeholder="Выберите демосчётчик" options={['Сайт услуг · 84210650', 'Лендинг · 84210651']} value={c.counter ?? ''} onValueChange={(counter) => updateDraft({}, { counter, phoneChecked: false })} />}
          <div className="creator-inline"><Switch id="flow-pb" checked={Boolean(c.postbacks)} onCheckedChange={(postbacks) => updateDraft({}, { postbacks })} /><Label htmlFor="flow-pb">Отправлять постбэки</Label></div>
          {c.postbacks && <Field className="gap-(--space-4)" data-invalid={Boolean(errors.postback)} data-validation-error={Boolean(errors.postback)}><Label htmlFor="flow-url">URL для постбэков</Label><Input id="flow-url" aria-invalid={Boolean(errors.postback)} aria-describedby={errors.postback ? 'flow-postback-error' : undefined} type="url" placeholder="https://" value={c.postbackUrl ?? ''} onChange={(e) => updateDraft({}, { postbackUrl: e.target.value })} />{errors.postback && <FieldError id="flow-postback-error">{errors.postback}</FieldError>}</Field>}
        </>}
      </section>

    </> : <section className="creator-panel" aria-labelledby="flow-finish-title">
      <div className="creator-summary-heading"><h2 id="flow-finish-title">Параметры потока</h2>
          <Link className="creator-link" href="#creator-offer-heading" onClick={(event) => { event.preventDefault(); updateDraft({}, { review: false }) }}>Изменить</Link>
      </div>
      <KeyValueTable aria-label="Параметры потока" rows={[
        ['Название потока', flow.name],
        ['Оффер', flow.offer],
        ...(c.comment?.trim() ? [['Комментарий оператору', c.comment] as const] : []),
        ['Сценарий', flow.scenario ?? 'Не задан'],
        ['Источник', flow.source],
        ['Инструменты', flowTools(flow)],
        ['Телефоны', flow.phones?.join(', ') || 'Без номера'],
      ]} />
      <h2>Завершите настройку</h2>
        <ol className="creator-checks" role="list">
        <li className="creator-check" data-complete={Boolean(c.channelChecked)}><Card size="sm" className="bg-muted"><CardContent className="creator-inset fields-on-muted">
          <h3><StepIndicator number={1} complete={Boolean(c.channelChecked)} />{avito ? 'Проверьте синхронизацию Авито' : 'Получите тестовую заявку'}</h3>
          <p>{avito ? 'Убедитесь, что заявки из объявлений поступают в поток. В предпросмотре проверка использует демонстрационные данные' : 'Получите заявку и укажите, в каком поле передаётся телефон клиента. В предпросмотре используется демонстрационная заявка'}</p>
          {c.channelChecked ? <Button className="creator-check-action" disabled>Проверено</Button>
            : avito ? <Button className="creator-check-action" onClick={() => updateDraft({}, { channelChecked: true })}>Проверить синхронизацию</Button>
            : !c.received ? <Button className="creator-check-action" onClick={() => updateDraft({}, { received: true })}>Получить тестовую заявку</Button>
            : <div className="creator-inset" data-validation-error={Boolean(errors.lead)}><DropdownMenuSelect fullWidth hideLabel label="Поле телефона в заявке" placeholder="Выберите поле телефона" aria-invalid={Boolean(errors.lead)} aria-describedby={errors.lead ? 'flow-lead-error' : undefined} value={c.phoneField ?? ''} options={Object.entries(sampleLead).map(([key, value]) => ({ value: key, label: key + ' · ' + value }))} onValueChange={(phoneField) => updateDraft({}, { phoneField })} />
              <Button className="creator-check-action" disabled={!c.phoneField} onClick={() => {
                if (!c.phoneField) return
                if (c.phoneField === 'phone') updateDraft({}, { channelChecked: true })
                else showErrors({ lead: 'Выберите поле, содержащее номер телефона' })
              }}>Проверить заявку</Button>{errors.lead && <FieldError id="flow-lead-error">{errors.lead}</FieldError>}</div>}
        </CardContent></Card></li>
        {flow.phoneTool && <li className="creator-check" data-complete={Boolean(c.phoneChecked)}><Card size="sm" className="bg-muted"><CardContent className="creator-inset fields-on-muted"><h3><StepIndicator number={2} complete={Boolean(c.phoneChecked)} />{tracking ? 'Проверьте подмену номера' : 'Совершите тестовый звонок'}</h3>
          <p>{tracking ? 'Убедитесь, что на сайте подменяется номер. Счётчик ' + c.counter : <>Примите звонок на номере <span className="creator-check-phone">{number}</span></>}.<br />В предпросмотре проверка использует демонстрационные данные</p>
          <Button className="creator-check-action" disabled={Boolean(c.phoneChecked)} onClick={() => updateDraft({}, { phoneChecked: true })}>{c.phoneChecked ? 'Проверено' : tracking ? 'Проверить подмену номера' : 'Проверить звонок'}</Button></CardContent></Card></li>}
        </ol>
    </section>}
    </DrawerBody>
    <DrawerFooter><Button variant="secondary" onClick={() => {
      if (!editing) onSave({ ...flow, name: flow.name.trim() || 'Новый поток ' + flow.id,
        draftProgress: c.review ? 'Проверка и запуск' : 'Настройка' })
      onExit(!editing)
    }}>{editing ? 'Отмена' : 'Сохранить и выйти'}</Button>
      <Button disabled={Boolean(c.review && (!c.channelChecked && !c.phoneChecked))} onClick={editing ? commitEdit : c.review ? launch : review}>{editing ? 'Сохранить изменения' : c.review ? 'Активировать поток' : 'Перейти к проверке'}</Button></DrawerFooter>
  </>
}
