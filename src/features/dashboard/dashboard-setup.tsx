import { useId, useRef, useState, type RefObject } from 'react'

import accountArt from '../../../assets/onboarding/step-account.webp'
import payoutArt from '../../../assets/onboarding/step-payout.webp'
import offerArt from '../../../assets/onboarding/step-offer.webp'
import flowArt from '../../../assets/onboarding/step-flow.webp'
import leadArt from '../../../assets/onboarding/step-lead.webp'
import { CheckIcon } from '@/components/fixly-icon'
import { ArrowButton } from '@/components/ui/arrow-button'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CarouselPagination } from '@/components/ui/carousel-pagination'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Progress } from '@/components/ui/progress'
import { dashboardOffers } from '@/features/offers/offer-summary'

import { rubles } from './dashboard-data'

export type SetupAction = 'payout' | 'offer' | 'flow'

export type SetupProgress = {
  payoutTail?: string
  offer?: string
  flow?: { offer: string; source: string; name: string }
}

export const setupSteps = [
  { title: 'Аккаунт создан', hint: 'Ваш менеджер свяжется с вами', image: accountArt, action: 'account' },
  { title: 'Реквизиты для выплат', hint: 'Укажите счёт, на который будете получать выплаты', image: payoutArt, action: 'payout' },
  { title: 'Выберите оффер', hint: 'Сравните ставки и города, где принимают заявки', image: offerArt, action: 'offer' },
  { title: 'Создайте поток', hint: 'Выберите источник заявок и настройте подключение', image: flowArt, action: 'flow' },
  { title: 'Первый лид', hint: 'После первой заявки здесь появится статистика', image: leadArt, action: 'lead' },
] as const

const offers = [...dashboardOffers,
  { id: 'washer', title: 'Ремонт стиральных машин', totalCities: 34, rate: 1450 },
  { id: 'fridge', title: 'Ремонт холодильников', totalCities: 34, rate: 1450 },
  { id: 'dishwasher', title: 'Ремонт посудомоек', totalCities: 22, rate: 1450 },
]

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
        <span>{complete ? <><CheckIcon /><span className="sr-only">Выполнено</span></> : number}</span>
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
    <Collapsible render={<section />} aria-labelledby={`${id}-heading`} className="dashboard-setup" open={open} onOpenChange={setOpen}>
      <header className="dashboard-setup-header">
        <h2 id={`${id}-heading`}>Первые шаги</h2>
        <div>
          <Progress className="dashboard-setup-progress" value={done} max={5} aria-label="Выполнено шагов" />
          <span aria-live="polite">{done} из 5</span>
          <CollapsibleTrigger render={<ArrowButton direction={open ? 'up' : 'down'} aria-label={open ? 'Свернуть первые шаги' : 'Развернуть первые шаги'} />} />
        </div>
      </header>
      <CollapsibleContent>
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
      </CollapsibleContent>
    </Collapsible>
  )
}

export function DashboardSetupDialog({ action, progress, onSave, onClose, finalFocus }: {
  action: SetupAction | null
  progress: SetupProgress
  onSave: (value: SetupProgress) => void
  onClose: () => void
  finalFocus: RefObject<HTMLElement | null>
}) {
  const id = useId()
  const [selection, setSelection] = useState(offers[0].id)
  const [saved, setSaved] = useState(false)
  const [recipient, setRecipient] = useState('business')

  function reset() {
    setSaved(false)
    setRecipient('business')
  }

  const showSource = action === 'flow' && Boolean(progress.offer)
  const offerId = showSource ? progress.offer ?? selection : selection
  const offer = offers.find((item) => item.id === offerId) ?? offers[0]
  const title = action === 'payout' ? 'Реквизиты для выплат' : showSource ? 'Создайте поток' : 'Выберите оффер'
  const confirmation = action === 'payout' ? 'Реквизиты сохранены' : action === 'flow' ? 'Поток создан' : 'Оффер выбран'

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
              onSave({ offer: offer.id, flow: { offer: offer.title, name: String(values.get('name')).trim() || offer.title, source: String(values.get('source')) } })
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
                  <p>{offer.title}</p>
                  <Field>
                    <FieldLabel htmlFor={`${id}-source`}>Источник заявок</FieldLabel>
                    <NativeSelect className="w-full" id={`${id}-source`} name="source">
                      {['Яндекс Директ', 'Авито', 'SEO-сайты', 'Таргет', 'Карты', 'Маркетплейсы'].map((source) => <NativeSelectOption key={source} value={source}>{source}</NativeSelectOption>)}
                    </NativeSelect>
                  </Field>
                  <Field><FieldLabel htmlFor={`${id}-name`}>Название потока</FieldLabel><Input id={`${id}-name`} name="name" maxLength={80} defaultValue={offer.title} /></Field>
                </>
              ) : (
                <Field>
                  <FieldLabel htmlFor={`${id}-offer`}>Оффер</FieldLabel>
                  <NativeSelect className="w-full" id={`${id}-offer`} value={offer.id} onChange={(event) => setSelection(event.target.value)}>
                    {offers.map(({ id, title }) => <NativeSelectOption key={id} value={id}>{title}</NativeSelectOption>)}
                  </NativeSelect>
                  <p>{rubles(offer.rate)} за лид · доступные города {offer.totalCities}</p>
                </Field>
              )}
            </FieldGroup>
            <DialogFooter>
              <DialogClose render={<Button variant="secondary" />}>Отмена</DialogClose>
              <Button type="submit">{action === 'payout' ? 'Сохранить реквизиты' : showSource ? 'Создать поток' : action === 'flow' ? 'Продолжить' : 'Выбрать оффер'}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
