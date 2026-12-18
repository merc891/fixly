import { useId, useRef, useState, type FormEvent, type MouseEventHandler, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { FilterButton } from '@/components/ui/filter-button'
import { Drawer, DrawerBody, DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupOption } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { directoryCities } from '@/features/offers/offer-catalog'
import { OfferRequestNotice, type RequestNotice, type RequestTicketLink } from '@/features/offers/offer-request-notice'

const ideaTypes = [
  { id: 'offer', label: 'Новый оффер в направлении сети' },
  { id: 'direction', label: 'Новое направление' },
  { id: 'other', label: 'Другое' },
]
const trafficSources = ['Директ', 'SEO', 'Таргет', 'Авито', 'Карты', 'Маркетплейсы']
const volumes = ['до 10 лидов в день', '10–50 в день', '50+ в день', 'пока не знаю']
const nationwide = 'Вся Россия'
const geographyOptions = [nationwide, ...directoryCities]

export function OfferIdeaDrawer({ children, onSubmit, onResult, onTicketClick }: {
  children: ReactNode
  onSubmit?: (title: string, description: string) => RequestTicketLink
  onResult?: (notice: RequestNotice) => void
  onTicketClick?: MouseEventHandler<HTMLAnchorElement>
}) {
  const [open, setOpen] = useState(false)
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState<RequestNotice>()

  return (
    <Drawer open={open} onOpenChange={(next) => {
      if (next) setVersion((previous) => previous + 1)
      setOpen(next)
    }}>
      {notice && <OfferRequestNotice {...notice} onDismiss={() => setNotice(undefined)} onTicketClick={onTicketClick} />}
      {children}
      <DrawerContent>
        <OfferIdeaForm key={version} onSubmit={(title, description) => {
          const ticket = onSubmit?.(title, description)
          setOpen(false)
          const showResult = onResult ?? setNotice
          showResult({ result: 'idea', ticket })
        }} />
      </DrawerContent>
    </Drawer>
  )
}

function OfferIdeaForm({ onSubmit }: {
  onSubmit: (title: string, description: string) => void
}) {
  const id = useId()
  const submitted = useRef(false)
  const [kind, setKind] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [sources, setSources] = useState<string[]>([])
  const [geography, setGeography] = useState<string[]>([])
  const [volume, setVolume] = useState('')
  const [tried, setTried] = useState(false)
  const errors = {
    kind: tried && !kind,
    title: tried && !title.trim(),
    description: tried && !description.trim(),
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitted.current) return
    const type = ideaTypes.find(({ id: typeId }) => kind === typeId)
    if (!type || !title.trim() || !description.trim()) {
      setTried(true)
      event.currentTarget.querySelector<HTMLElement>(
        !type ? '[role="radio"]' : !title.trim() ? '[name="title"]' : '[name="description"]'
      )?.focus()
      return
    }
    const details = [
      `Что предлагаете: ${type.label}`,
      description.trim(),
      sources.length > 0 && `Трафик: ${sources.join(', ')}`,
      geography.length > 0 && `География: ${geography.join(', ')}`,
      volume && `Ожидаемый объём: ${volume}`,
    ].filter(Boolean).join('\n')
    submitted.current = true
    onSubmit(`Идея: ${title.trim()}`, details)
  }

  return (
    <>
      <DrawerHeader>
        <DrawerTitle>Предложить идею</DrawerTitle>
      </DrawerHeader>
      <DrawerBody>
        <form id={id} noValidate onSubmit={submit} className="grid gap-(--space-24)">
          <FieldSet className="gap-(--space-4)">
            <FieldLegend variant="label" className="mb-(--space-4)" id={`${id}-kind`}>Что предлагаете *</FieldLegend>
            <RadioGroup variant="filled-cards" value={kind} onValueChange={setKind} aria-labelledby={`${id}-kind`} aria-required
              aria-invalid={errors.kind || undefined} aria-describedby={errors.kind ? `${id}-kind-error` : undefined}>
              {ideaTypes.map(({ id: value, label }) => (
                <RadioGroupOption key={value} value={value}>
                  {label}
                </RadioGroupOption>
              ))}
            </RadioGroup>
            {errors.kind && <FieldError id={`${id}-kind-error`}>Выберите, что предлагаете</FieldError>}
          </FieldSet>
          <Field className="gap-(--space-4)" data-invalid={errors.title || undefined}>
            <FieldLabel htmlFor={`${id}-title`}>Коротко об идее *</FieldLabel>
            <Input id={`${id}-title`} name="title" required value={title}
              placeholder={kind === 'direction' ? 'Например: вывоз мусора и демонтаж' : 'Например: ремонт кофемашин'}
              onChange={(event) => setTitle(event.currentTarget.value)}
              aria-invalid={errors.title || undefined} aria-describedby={errors.title ? `${id}-title-error` : undefined} />
            {errors.title && <FieldError id={`${id}-title-error`}>Назовите идею</FieldError>}
          </Field>
          <Field className="gap-(--space-4)" data-invalid={errors.description || undefined}>
            <FieldLabel htmlFor={`${id}-description`}>Подробнее *</FieldLabel>
            <Textarea id={`${id}-description`} name="description" required value={description}
              placeholder="Что за услуга, кто клиенты, почему будет спрос"
              onChange={(event) => setDescription(event.currentTarget.value)}
              aria-invalid={errors.description || undefined} aria-describedby={errors.description ? `${id}-description-error` : undefined} />
            {errors.description && <FieldError id={`${id}-description-error`}>Опишите идею</FieldError>}
          </Field>
          <FieldSet className="gap-(--space-4)">
            <FieldLegend variant="label" className="mb-(--space-4)">С каким трафиком готовы работать</FieldLegend>
            <div className="flex flex-wrap gap-(--space-4)">
              {trafficSources.map((source) => (
                <FilterButton key={source} size="sm" pressed={sources.includes(source)}
                  onClick={() => setSources((previous) => previous.includes(source)
                    ? previous.filter((item) => item !== source)
                    : [...previous, source])}>
                  {source}
                </FilterButton>
              ))}
            </div>
          </FieldSet>
          <div className="grid gap-(--space-24) min-[480px]:grid-cols-2 min-[480px]:gap-(--space-12)">
            <DropdownMenuSelect label="География" placeholder="Выберите города" options={geographyOptions}
              multiple countForms={['город', 'города', 'городов']} fullWidth value={geography} onValueChange={(next) => {
                if (next.includes(nationwide) && !geography.includes(nationwide)) setGeography([nationwide])
                else setGeography(next.length > 1 ? next.filter((item) => item !== nationwide) : next)
              }} />
            <DropdownMenuSelect label="Ожидаемый объём" placeholder="Выберите" options={volumes}
              value={volume} onValueChange={setVolume} fullWidth />
          </div>
        </form>
      </DrawerBody>
      <DrawerFooter>
        <DrawerClose render={<Button variant="secondary" />}>Отмена</DrawerClose>
        <Button type="submit" form={id}>Отправить идею</Button>
      </DrawerFooter>
    </>
  )
}
