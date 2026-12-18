import { useCallback, useEffect, useRef, useState, type MouseEventHandler } from 'react'
import { createPortal } from 'react-dom'

import { FixlyIcon } from '@/components/fixly-icon'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Link } from '@/components/ui/link'
import { cn } from '@/lib/utils'

const requestMessages = {
  access: 'Тикет с запросом доступа создан',
  waitlist: 'Вы в листе ожидания',
  ticket: 'Тикет создан',
  idea: 'Спасибо за идею!',
}

export type RequestResult = keyof typeof requestMessages
export type RequestTicketLink = { number: number; href: string }
export type RequestNotice = { result: RequestResult; ticket?: RequestTicketLink }

type RequestAlertProps = RequestNotice & {
  className?: string
  onDismiss?: () => void
  onTicketClick?: MouseEventHandler<HTMLAnchorElement>
}

export function OfferRequestAlert({ result, ticket, className, onDismiss, onTicketClick }: RequestAlertProps) {
  const alertRef = useRef<HTMLDivElement>(null)
  const isAccessRequest = result === 'access'

  useEffect(() => {
    if (!onDismiss) return

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !alertRef.current?.contains(event.target)) onDismiss?.()
    }

    document.addEventListener('pointerdown', dismissOutside)
    return () => document.removeEventListener('pointerdown', dismissOutside)
  }, [onDismiss])

  return (
    <Alert ref={alertRef} variant="success" className={cn('w-[400px] max-w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-x-(--space-8) gap-y-0', className)}>
      <span className="inline-flex"><FixlyIcon name="check" /></span>
      <AlertTitle className="col-start-2">{isAccessRequest && ticket ? `Тикет №${ticket.number}` : requestMessages[result]}</AlertTitle>
      {isAccessRequest && (
        <AlertDescription className="col-start-2 mt-(--space-4)">
          Отвечаем в будни 9:00–19:00, обычно в течение часа
        </AlertDescription>
      )}
      {result === 'waitlist' && (
        <AlertDescription className="col-start-2 mt-(--space-4)">
          Заявка принята. Когда оффер откроется, сообщим в кабинете и в Telegram.
        </AlertDescription>
      )}
      {result === 'idea' && (
        <AlertDescription className="col-start-2 mt-(--space-4)">
          {ticket ? `Ответ придёт в тикет №${ticket.number}.` : 'Идея сохранена в предпросмотре.'}
        </AlertDescription>
      )}
      {(isAccessRequest || result === 'idea') && ticket && (
        <Link className="relative z-10 col-start-2 mt-(--space-16) justify-self-start"
          href={ticket.href}
          onClick={(event) => {
            onDismiss?.()
            onTicketClick?.(event)
          }}>
          Перейти в тикет
        </Link>
      )}
      {onDismiss && (
        <button type="button" aria-label="Закрыть уведомление" onClick={onDismiss}
          className="absolute inset-0 cursor-pointer rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        />
      )}
    </Alert>
  )
}

type FloatingNoticeProps = Omit<RequestAlertProps, 'className' | 'onDismiss'> & { onDismiss: () => void }

function FloatingNotice({ onDismiss, ...props }: FloatingNoticeProps) {
  const [closing, setClosing] = useState(false)
  const notice = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setClosing(true), [])

  useEffect(() => {
    const timer = window.setTimeout(close, 10_000)
    return () => window.clearTimeout(timer)
  }, [close])

  useEffect(() => {
    if (!closing || !notice.current) return
    let active = true
    Promise.allSettled(notice.current.getAnimations().map(animation => animation.finished)).then(() => {
      if (active) onDismiss()
    })
    return () => { active = false }
  }, [closing, onDismiss])

  return (
    <div ref={notice} className="offer-request-notice floating-alert-motion" data-closing={closing || undefined}>
      <OfferRequestAlert {...props} onDismiss={close} />
    </div>
  )
}

export function OfferRequestNotice(props: FloatingNoticeProps) {
  return createPortal(
    <FloatingNotice key={`${props.result}-${props.ticket?.number ?? ''}`} {...props} />,
    document.body,
  )
}
