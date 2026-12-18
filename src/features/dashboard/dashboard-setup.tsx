import { useId, useRef, useState, type RefObject } from 'react'

import accountArt from '../../../assets/onboarding/step-account.webp'
import payoutArt from '../../../assets/onboarding/step-payout.webp'
import offerArt from '../../../assets/onboarding/step-offer.webp'
import flowArt from '../../../assets/onboarding/step-flow.webp'
import leadArt from '../../../assets/onboarding/step-lead.webp'
import { Button } from '@/components/ui/button'
import { StepIndicator } from '@/components/ui/step-indicator'
import { Card } from '@/components/ui/card'
import { CarouselPagination } from '@/components/ui/carousel-pagination'
import { Accordion, AccordionContent, AccordionHeader, AccordionTrigger } from '@/components/ui/accordion'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Progress } from '@/components/ui/progress'
import { flowSources, type Flow, type FlowSettings } from '@/features/flows/flows-data'
import { connectableOffers as offers } from '@/features/offers/offer-catalog'

import { rubles } from './dashboard-data'

export type SetupAction = 'payout' | 'offer' | 'flow'

export type SetupProgress = {
  payoutTail?: string
  offer?: string
  flow?: FlowSettings
}

export const setupSteps = [
  { title: 'Аккаунт создан', hint: 'Ваш менеджер свяжется с вами', image: accountArt, action: 'account' },
  { title: 'Реквизиты для выплат', hint: 'Укажите счёт, на который будете получать выплаты', image: payoutArt, action: 'payout' },
  { title: 'Выберите оффер', hint: 'Сравните ставки и города, где принимают заявки', image: offerArt, action: 'offer' },
  { title: 'Создайте поток', hint: 'Выберите источник заявок и настройте подключение', image: flowArt, action: 'flow' },
  { title: 'Первый лид', hint: 'После первой заявки здесь появится статистика', image: leadArt, action: 'lead' },
] as const

export function SetupStepCard({ step, number, complete, onActivate }: {
  step: (typeof setupSteps)[number]
  number: number
  complete: boolean
  onActivate?: (trigger: HTMLElement) => void
}) {
  const { title, hint, image, action } = step
  const titleText = <span className="dashboard-setup-card-title">{title}</span>

  return (
    <Card className="dashboard-setup-card" data-complete={complete} data-step={action}>
      <div className="dashboard-setup-art">
        <img src={image} alt="" width={120} height={120} />
        <StepIndicator number={number} complete={complete} />
      </div>
      <h3>
        {complete ? titleText : action === 'lead' ? <a href="#analytics">{titleText}</a> : onActivate ? (
          <button type="button" onClick={(event) => onActivate(event.currentTarget)}>{titleText}</button>
        ) : titleText}
      </h3>
      <p className="supporting-text">{hint}</p>
    </Card>
  )
}

export function DashboardSetupSteps({ progress, onAction }: { progress: SetupProgress; onAction: (action: SetupAction, trigger: HTMLElement) => void }) {
  const [open, setOpen] = useState(true)
  const [active, setActive] = useState(0)
  const track = useRef<HTMLOListElement>(null)
  const id = useId()
  const complete = { account: true, payout: Boolean(progress.payoutTail), offer: Boolean(progress.offer), flow: Boolean(progress.flow), lead: false }
  const done = Object.values(complete).filter(Boolean).length

  return (
    <Accordion render={<section />} aria-labelledby={`${id}-heading`} className="dashboard-setup" open={open} onOpenChange={setOpen}>
      <AccordionHeader className="dashboard-setup-header">
        <h2 id={`${id}-heading`}>Первые шаги</h2>
        <div>
          <Progress className="dashboard-setup-progress" value={done} max={5} aria-label="Выполнено шагов" />
          <span aria-live="polite">{done} из 5</span>
          <AccordionTrigger open={open} label={open ? "Свернуть первые шаги" : "Развернуть первые шаги"} />
        </div>
      </AccordionHeader>
      <AccordionContent>
        <ol className="dashboard-setup-track" id={id} ref={track} onScroll={(event) => {
          const list = event.currentTarget
          const max = list.scrollWidth - list.clientWidth
          const offsets = Array.from(list.children, (node) => Math.min((node as HTMLElement).offsetLeft, max))
          setActive(offsets.reduce((best, offset, index) => Math.abs(offset - list.scrollLeft) <= Math.abs(offsets[best] - list.scrollLeft) ? index : best, 0))
        }}>
          {setupSteps.map((step, index) => {
            const { action } = step
            return (
              <li key={action}>
                <SetupStepCard
                  step={step}
                  number={index + 1}
                  complete={complete[action]}
                  onActivate={action === 'account' || action === 'lead' ? undefined : (trigger) => onAction(action, trigger)}
                />
              </li>
            )
          })}
        </ol>
        <CarouselPagination
          className="mobile-carousel-pagination"
          label="Переключение первых шагов"
          labels={setupSteps.map(({ title }) => title)}
          active={active}
          controls={id}
          onSelect={(index) => {
            const list = track.current
            const item = list?.children[index] as HTMLElement | undefined
            if (item) list?.scrollTo({ left: item.offsetLeft, behavior: 'instant' })
          }}
        />
      </AccordionContent>
    </Accordion>
  )
}

export function DashboardSetupDialog({ action, requestedOffer, chooseOffer, flowEntry, progress, onSave, onClose, finalFocus }: {
  action: SetupAction | null
  requestedOffer?: string
  chooseOffer?: boolean
  flowEntry?: Flow
  progress: SetupProgress
  onSave: (value: SetupProgress) => void
  onClose: () => void
  finalFocus: RefObject<HTMLElement | null>
}) {
  const id = useId()
  const [selection, setSelection] = useState(offers[0].id)
  const [chosenFlowOffer, setChosenFlowOffer] = useState<string>()
  const [saved, setSaved] = useState(false)
  const [recipient, setRecipient] = useState('business')

  function reset() {
    setSaved(false)
    setChosenFlowOffer(undefined)
    setRecipient('business')
  }

  const flowOffer = requestedOffer ?? (chooseOffer ? chosenFlowOffer : progress.offer)
  const showSource = action === 'flow' && Boolean(flowOffer || flowEntry)
  const offerId = showSource ? flowOffer : requestedOffer ?? selection
  const offer = offers.find((item) => item.id === offerId) ?? offers[0]
  const flowTitle = flowEntry?.offer ?? offer.title
  const title = action === 'payout' ? 'Реквизиты для выплат' : flowEntry
    ? (flowEntry.status === 'draft' ? 'Настройка потока' : 'Редактирование потока')
    : showSource ? 'Создайте поток' : 'Выберите оффер'
  const confirmation = action === 'payout' ? 'Реквизиты сохранены' : flowEntry ? 'Изменения сохранены'
    : action === 'flow' ? 'Поток создан' : 'Оффер выбран'

  return (
    <Dialog open={action !== null} onOpenChange={(open) => {
      if (!open) {
        onClose()
        reset()
      }
    }}>
      <DialogContent showCloseButton={false} finalFocus={() => {
        if (finalFocus.current?.isConnected) return finalFocus.current
        const fallback = matchMedia('(width >= 1280px)').matches
          ? '.dashboard-setup-header button, .preview-sidebar [aria-label="Потоки"]'
          : '.preview-menu-trigger'
        return document.querySelector<HTMLElement>(fallback)
      }}>
        <DialogHeader>
          <DialogTitle>{saved ? confirmation : title}</DialogTitle>
          <DialogDescription>{saved ? 'Шаг отмечен в предпросмотре.' : 'Демонстрационные данные кабинета'}</DialogDescription>
        </DialogHeader>
        {saved ? (
          <DialogFooter><DialogClose render={<Button autoFocus />}>Готово</DialogClose></DialogFooter>
        ) : (
          <form className="grid gap-4" onSubmit={(event) => {
            event.preventDefault()
            const values = new FormData(event.currentTarget)
            if (action === 'payout') {
              onSave({ payoutTail: String(values.get('account')).slice(-4) })
            } else if (showSource) {
              const flow = { offer: flowTitle, name: String(values.get('name')).trim() || flowTitle, source: String(values.get('source')) }
              onSave(flowEntry ? { flow } : { offer: offer.id, flow })
            } else if (action === 'flow' && chooseOffer) {
              setChosenFlowOffer(offer.id)
              return
            } else {
              onSave({ offer: offer.id })
              if (action === 'flow') return
            }
            setSaved(true)
          }}>
            <FieldGroup className="gap-4">
              {action === 'payout' ? (
                <>
                  <Field>
                    <FieldLabel htmlFor={`${id}-recipient`}>Получатель</FieldLabel>
                    <NativeSelect className="w-full" id={`${id}-recipient`} value={recipient} onChange={(event) => setRecipient(event.target.value)}>
                      <NativeSelectOption value="business">ИП или компания</NativeSelectOption>
                      <NativeSelectOption value="self-employed">Самозанятый</NativeSelectOption>
                      <NativeSelectOption value="person">Физическое лицо</NativeSelectOption>
                    </NativeSelect>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`${id}-account`}>{recipient === 'business' ? 'Расчётный счёт' : 'Номер карты'}</FieldLabel>
                    <Input id={`${id}-account`} name="account" key={recipient} inputMode="numeric" pattern={recipient === 'business' ? '[0-9]{20}' : '[0-9]{16,19}'} title={recipient === 'business' ? '20 цифр без пробелов' : 'От 16 до 19 цифр без пробелов'} maxLength={recipient === 'business' ? 20 : 19} placeholder={recipient === 'business' ? '40702810000000004417' : '0000000000004417'} required />
                  </Field>
                </>
              ) : showSource ? (
                <>
                  <p>{flowTitle}</p>
                  <Field>
                    <FieldLabel htmlFor={`${id}-source`}>Источник заявок</FieldLabel>
                    <NativeSelect className="w-full" id={`${id}-source`} name="source" defaultValue={flowEntry?.source}>
                      {flowSources.map((source) => <NativeSelectOption key={source} value={source}>{source}</NativeSelectOption>)}
                    </NativeSelect>
                  </Field>
                  <Field><FieldLabel htmlFor={`${id}-name`}>Название потока</FieldLabel><Input id={`${id}-name`} name="name" maxLength={80} defaultValue={flowEntry?.name ?? flowTitle} /></Field>
                </>
              ) : requestedOffer ? (
                <p>{offer.title} · {rubles(offer.rate)} за лид</p>
              ) : (
                <Field>
                  <FieldLabel htmlFor={`${id}-offer`}>Оффер</FieldLabel>
                  <NativeSelect className="w-full" id={`${id}-offer`} value={offer.id} onChange={(event) => setSelection(event.target.value)}>
                    {offers.map(({ id, title }) => <NativeSelectOption key={id} value={id}>{title}</NativeSelectOption>)}
                  </NativeSelect>
                  <p>{rubles(offer.rate)} за лид{offer.totalCities !== undefined && ` · доступные города ${offer.totalCities}`}</p>
                </Field>
              )}
            </FieldGroup>
            <DialogFooter>
              <DialogClose render={<Button variant="secondary" />}>Отмена</DialogClose>
              <Button type="submit">{action === 'payout' ? 'Сохранить реквизиты' : flowEntry ? 'Сохранить изменения'
                : showSource ? 'Создать поток' : action === 'flow' ? 'Продолжить' : 'Выбрать оффер'}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
