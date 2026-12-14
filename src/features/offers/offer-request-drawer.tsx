import { useId, useRef, useState, type ComponentProps, type FormEvent } from 'react'

import { FixlyIcon } from '@/components/fixly-icon'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DrawerBody, DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { FileUpload, type FileAttachment } from '@/components/ui/file-upload'
import { Textarea } from '@/components/ui/textarea'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { RequestResult } from '@/features/offers/offer-request-notice'

const accessType = 'Запрос доступа к офферу'
const ticketTypes = [
  'Комиссии и выплаты',
  'Негативный отзыв',
  'Претензия по статусу лида',
  'Отмена подтверждения лида',
  'Проблема с менеджером',
  accessType,
  'Настройка потока',
  'Телефония',
  'Иное',
]
const volumes = ['до 10 лидов в день', '10–50 в день', '50+ в день', 'пока не знаю']

function FieldHint({ label, children }: { label: string; children: string }) {
  return (
    <Tooltip>
      <TooltipTrigger delay={0} type="button" className="inline-grid size-(--size-24) place-items-center rounded-full text-muted-foreground focus-visible:outline-ring"
        aria-label={label}>
        <FixlyIcon name="help" size="inline" />
      </TooltipTrigger>
      <TooltipContent className="max-w-64">{children}</TooltipContent>
    </Tooltip>
  )
}

export type RequestOffer = { id: string; title: string }

type DrawerFocusProps = Pick<ComponentProps<typeof DrawerContent>, 'initialFocus' | 'finalFocus'>

type OfferRequestFormProps = {
  offer: RequestOffer
  accessOffers?: readonly RequestOffer[]
  upcoming?: { description: string; availability?: string }
  onSubmit: (offerId: string | undefined, title: string, description: string, result: RequestResult) => void
}

export function OfferRequestDrawer({ initialFocus, finalFocus, ...props }: OfferRequestFormProps & DrawerFocusProps) {
  return (
    <DrawerContent initialFocus={initialFocus} finalFocus={finalFocus}>
      <OfferRequestForm {...props} />
    </DrawerContent>
  )
}

function OfferRequestForm({ offer, accessOffers = [], upcoming, onSubmit }: OfferRequestFormProps) {
  const id = useId()
  const textarea = useRef<HTMLTextAreaElement>(null)
  const submitted = useRef(false)
  const [files, setFiles] = useState<FileAttachment[]>([])
  const filesUploading = files.some(({ progress }) => progress !== undefined)
  const [reason, setReason] = useState('')
  const [reasonInvalid, setReasonInvalid] = useState(false)
  const [ticketType, setTicketType] = useState(accessType)
  const [offerTitle, setOfferTitle] = useState(offer.title)
  const [volume, setVolume] = useState('')
  const offerOptions = [offer, ...accessOffers.filter(({ id }) => id !== offer.id)]
  const selectedOffer = offerOptions.find(({ title }) => title === offerTitle) ?? offer
  const isAccessRequest = !upcoming && ticketType === accessType

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitted.current || filesUploading) return
    const text = reason.trim()
    if (!text) {
      setReasonInvalid(true)
      textarea.current?.focus()
      return
    }
    const description = [
      text,
      volume && `Объём: ${volume}`,
      files.length > 0 && `Файлы: ${files.map(({ file }) => file.name).join(', ')}`,
    ].filter(Boolean).join('\n')
    submitted.current = true
    if (upcoming) {
      onSubmit(offer.id, `Хочу быть первым: «${offer.title}»`, description, 'waitlist')
    } else if (isAccessRequest) {
      onSubmit(selectedOffer.id, `${accessType} «${selectedOffer.title}»`, description, 'access')
    } else {
      onSubmit(undefined, ticketType, description, 'ticket')
    }
  }

  return (
    <>
      <DrawerHeader>
        <DrawerTitle>{upcoming ? 'Хочу быть первым' : 'Новый тикет'}</DrawerTitle>
      </DrawerHeader>
      <DrawerBody>
        <form id={`${id}-form`} className="grid gap-(--space-24)" onSubmit={submit} noValidate>
          {upcoming ? (
            <div className="grid gap-(--space-4) rounded-lg bg-muted p-(--space-16)">
              {upcoming.availability && (
                <Badge variant="white" className="mb-(--space-8) [font:var(--type-12)]">
                  <FixlyIcon name="clock" size="badge" />
                  <span className="sr-only">Дата запуска </span>{upcoming.availability}
                </Badge>
              )}
              <strong className="[font:var(--type-14-semibold)] text-heading">{offer.title}</strong>
              <p className="text-muted-foreground">{upcoming.description}</p>
            </div>
          ) : (
            <>
              <DropdownMenuSelect fullWidth label="Тип обращения" options={ticketTypes} value={ticketType}
                onValueChange={(value) => {
                  setTicketType(value)
                  setReasonInvalid(false)
                }}
              />
              {isAccessRequest && (
                <DropdownMenuSelect fullWidth label="Оффер" options={offerOptions.map(({ title }) => title)} value={selectedOffer.title}
                  onValueChange={setOfferTitle}
                />
              )}
            </>
          )}
          <Field className="gap-(--space-4)" data-invalid={reasonInvalid}>
            <div className="flex items-center gap-(--space-4)">
              <FieldLabel htmlFor={`${id}-reason`}>{upcoming ? 'Почему хотите быть первым' : isAccessRequest ? 'Почему хотите работать с оффером' : 'Описание'} *</FieldLabel>
              {upcoming && (
                <FieldHint label="Кто увидит обоснование">Обоснование увидит руководитель сети</FieldHint>
              )}
            </div>
            <Textarea
              ref={textarea}
              id={`${id}-reason`}
              required
              value={reason}
              aria-invalid={reasonInvalid || undefined}
              aria-describedby={reasonInvalid ? `${id}-reason-error` : undefined}
              placeholder={upcoming
                ? 'Например: какой трафик и в каких городах запустите, сколько обращений в день ожидаете, есть ли опыт с похожими услугами'
                : isAccessRequest ? undefined : 'Опишите ситуацию'}
              onChange={(event) => {
                setReason(event.target.value)
                if (event.target.value.trim()) setReasonInvalid(false)
              }}
            />
            {reasonInvalid && <FieldError id={`${id}-reason-error`}>{upcoming ? 'Расскажите, почему хотите быть первым' : 'Опишите обращение'}</FieldError>}
          </Field>
          {upcoming ? (
            <>
              <DropdownMenuSelect fullWidth label="Ожидаемый объём" options={volumes} value={volume} onValueChange={setVolume}
                labelAction={
                  <FieldHint label="Что указать в ожидаемом объёме">
                    Укажите, сколько обращений в день готовы привести на старте. Это поможет руководителю сети спланировать запуск
                  </FieldHint>
                }
              />
              <Alert role="note"><AlertDescription>Когда оффер откроется, пришлём уведомление в кабинет и в Telegram — можно будет сразу запускать поток.</AlertDescription></Alert>
            </>
          ) : <FileUpload files={files} onChange={setFiles} />}
        </form>
      </DrawerBody>
      <DrawerFooter>
        <DrawerClose render={<Button variant="secondary" />}>Отмена</DrawerClose>
        <Button type="submit" form={`${id}-form`} disabled={filesUploading}>{upcoming ? 'Отправить заявку' : 'Отправить'}</Button>
      </DrawerFooter>
    </>
  )
}
