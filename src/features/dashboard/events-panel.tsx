import { useContentTransition } from '@/lib/use-content-transition'
import { useEffect, useRef, useState, type MouseEventHandler, type ReactElement, type ReactNode } from 'react'

import criticalArt from '../../../assets/events/notifCrit.png'
import flowArt from '../../../assets/notification-flow-plane.png'
import leadArt from '../../../assets/events/notifLead.png'
import payoutArt from '../../../assets/events/notifPayout.png'
import rateArt from '../../../assets/events/notifRate.png'
import ticketArt from '../../../assets/events/notifTicket.png'
import { BellIcon, Chevron, FixlyIcon } from '@/components/fixly-icon'
import { BackLink } from '@/components/ui/back-link'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { NotificationCount } from '@/components/ui/notification-count'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { sitePath } from '@/lib/site-path'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

import { isFlowSnippetMissing, supportsFlowSnippet, type Flow } from '@/features/flows/flows-data'
import { formatDateTime } from '@/lib/date-format'
import { DashboardEventCard } from './dashboard-event-card'

type DashboardEvent = {
  id: string
  offerId?: string
  title: string
  summary?: string
  detailTitle?: string
  description: string
  time: string
  date?: string
  image: string
  unread: boolean
}

const events: DashboardEvent[] = [
  { id: 'critical-summary', title: '1 критическое событие требует решения', description: 'Проверьте проблемы с номерами, гео и интеграциями.', time: 'сегодня, 15:56', image: criticalArt, unread: true },
  { id: 'visit', title: 'Визит назначен', description: 'Директ · клопы МСК', time: 'сегодня, 15:55', image: leadArt, unread: true },
  { id: 'confirmed', title: 'Подтверждён: +1800 ₽', description: 'Авито · тараканы СПб', time: 'сегодня, 15:52', image: leadArt, unread: true },
  { id: 'new-seo', title: 'Новый лид', description: 'SEO · дезинфекция', time: 'сегодня, 15:49', image: leadArt, unread: true },
  { id: 'new-direct', title: 'Новый лид', description: 'Директ · стиралки', time: 'сегодня, 15:46', image: leadArt, unread: true },
  { id: 'ticket-5821', title: 'Ответ поддержки', summary: 'Лид #44162109 пересчитан', detailTitle: 'Ответ поддержки в тикете #5821', description: 'Спорный лид #44162109 пересчитан: запись звонка подтвердила визит мастера, на баланс доначислено +1450 ₽.', time: 'только что', image: ticketArt, unread: true },
  { id: 'lead-44166533', title: 'Лид подтверждён', summary: 'Начислено 1450 ₽', detailTitle: 'Лид подтверждён: +1450 ₽', description: 'Заявка #44166533 по офферу «Ремонт холодильников» прошла проверку и переведена в оплату.', time: 'сегодня, 12:16', image: leadArt, unread: true },
  { id: 'quiet-flow', title: 'Поток без заявок 8 дней', summary: '«Авито · тараканы СПб»', detailTitle: 'Поток «Авито · тараканы СПб» без заявок 8 дней', description: 'Проверьте баланс объявлений в Авито и статус автоприёма чатов, чтобы не потерять позиции.', time: 'сегодня, 10:05', image: flowArt, unread: true },
  { id: 'ticket-5802', title: 'Тикет ждёт ответа', summary: 'Тикет #5802', detailTitle: 'Тикет #5802 ждёт вашего ответа', description: 'Менеджер запросил скриншот кампании для повышения индивидуальной ставки по ДЕЗ.', time: 'сегодня, 09:18', image: ticketArt, unread: true },
  { id: 'rate', title: 'Ставка выросла до 1800 ₽', summary: 'Оффер «Уничтожение клопов»', detailTitle: 'Ставка на «Уничтожение клопов» выросла до 1800 ₽', description: 'Повышенная выплата уже активна во всех действующих потоках ДЕЗ до 30 ноября.', date: '2026-11-22', time: '12:00', image: rateArt, unread: false },
  { id: 'payout', title: 'Выплата 148 500 ₽ отправлена', summary: 'Платёжное поручение #PP-9042', detailTitle: 'Выплата 148 500 ₽ отправлена на счёт •••• 4417', description: 'Платёжное поручение #PP-9042 исполнено банком, средства зачислены.', date: '2026-11-20', time: '10:00', image: payoutArt, unread: false },
]

const previewEventIds = new Set(['ticket-5821', 'lead-44166533', 'quiet-flow'])
const previewEvents = events.filter((event) => previewEventIds.has(event.id))

const artKinds = new Map([[criticalArt, 'critical'], [ticketArt, 'ticket'], [flowArt, 'flow'], [payoutArt, 'payout'], [rateArt, 'rate']])
const firstDemoTicket = 5822
const ticketStorageKey = 'fixly-demo-tickets'

function readDemoTickets(): DashboardEvent[] {
  try {
    const stored = JSON.parse(sessionStorage.getItem(ticketStorageKey) ?? '[]')
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}

function EventList({ items, seen, markRead }: { items: DashboardEvent[]; seen: Set<string>; markRead: (id: string) => void }) {
  return (
    <ul className="dashboard-event-list" role="list">
      {items.map((event) => (
        <li key={event.id}>
          <DashboardEventCard event={event} art={artKinds.get(event.image)} unread={event.unread && !seen.has(event.id)}
            onRead={() => markRead(event.id)} />
        </li>
      ))}
    </ul>
  )
}

export function useDashboardEvents(persistTickets = false, flows: Flow[] = []) {
  const [seen, setSeen] = useState<Set<string>>(() => new Set())
  const [tickets, setTickets] = useState<DashboardEvent[]>(() => persistTickets ? readDemoTickets() : [])
  const nextTicket = useRef(firstDemoTicket + tickets.length)
  const snippetReminders: DashboardEvent[] = flows.flatMap(flow => {
    const visits = flow.connection?.snippetVisits
    if (!visits || flow.status === 'archive' || !supportsFlowSnippet(flow.source) || !isFlowSnippetMissing(flow.connection)) return []
    return [{id:`snippet-lost-${flow.id}-${visits.last}`, title:'Сниппет пропал с сайта', summary:flow.name,
      description:`Поток «${flow.name}» · #${flow.id}. Последний визит — ${formatDateTime(visits.last)}. Верните код сниппета на сайт, чтобы восстановить защиту от спама.`,
      time:'Нет визитов три дня или дольше', image:criticalArt, unread:true}]
  })
  const allEvents = [...snippetReminders, ...events]
  const unreadEvents = allEvents.filter((event) => event.unread && !seen.has(event.id))
  const markRead = (id: string) => setSeen((previous) => previous.has(id) ? previous : new Set(previous).add(id))

  useEffect(() => {
    if (!persistTickets) return
    try {
      sessionStorage.setItem(ticketStorageKey, JSON.stringify(tickets))
    } catch {
      // Ticket links still work within the running preview when storage is disabled.
    }
  }, [persistTickets, tickets])

  return {
    seen,
    snippetReminders,
    tickets,
    unread: unreadEvents.length,
    unreadTickets: unreadEvents.filter((event) => getCategory(event) === 'tickets').length,
    markRead,
    markAllRead: () => setSeen(new Set(allEvents.map((event) => event.id))),
    addTicket: (title: string, description: string, offerId?: string) => {
      const number = nextTicket.current++
      const ticket = { id: `ticket-${number}`, offerId, title, description, time: 'только что', image: ticketArt, unread: false }
      setTickets((previous) => [ticket, ...previous])
      return number
    },
  }
}

type DashboardEvents = ReturnType<typeof useDashboardEvents>

export function TicketDetails({ number, controller, backHref, onNavigate }: {
  number: string
  controller: DashboardEvents
  backHref: string
  onNavigate: MouseEventHandler<HTMLAnchorElement>
}) {
  const id = `ticket-${number}`
  const ticket = controller.tickets.find((event) => event.id === id) ?? events.find((event) => event.id === id)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [number])

  if (!ticket) return <p className="supporting-text">Тикет не найден.</p>

  return (
    <Card className="justify-self-stretch">
      <header className="back-heading [--back-heading-font:var(--type-16)]">
        <BackLink href={backHref} label="Назад к тикетам" onClick={onNavigate} />
        <h2 ref={heading} tabIndex={-1} className="text-heading">Тикет №{number}</h2>
      </header>
      <strong className="[font:var(--type-14-semibold)] text-heading">{ticket.detailTitle ?? ticket.title}</strong>
      <p className="whitespace-pre-wrap [font:var(--type-14)] text-muted-foreground">{ticket.description}</p>
    </Card>
  )
}
const filters = { all: 'Все', leads: 'Лиды', important: 'Важное', tickets: 'Тикеты', finance: 'Финансы' } as const
type EventFilter = keyof typeof filters

function getCategory(event: DashboardEvent): Exclude<EventFilter, 'all'> {
  if (event.image === ticketArt) return 'tickets'
  if (event.image === criticalArt || event.image === rateArt || event.image === flowArt) return 'important'
  if (event.image === payoutArt || event.id.startsWith('lead-') || event.id === 'confirmed') return 'finance'
  return 'leads'
}

function EventGroups({ items, controller }: { items: DashboardEvent[]; controller: DashboardEvents }) {
  const isEarlier = (event: DashboardEvent) => event.id === 'rate' || event.id === 'payout'
  const groups = [
    { title: 'Сегодня', rows: items.filter((event) => !isEarlier(event)) },
    { title: 'Ранее', rows: items.filter(isEarlier) },
  ]

  return groups.filter(({ rows }) => rows.length > 0).map(({ title, rows }) => (
    <section key={title} className="dashboard-event-group">
      <h3>{title}</h3>
      <EventList items={rows} seen={controller.seen} markRead={controller.markRead} />
    </section>
  ))
}

function eventsPageHref(moderation: boolean) {
  return sitePath(moderation ? '/fixly-events.html?state=moderation' : '/fixly-events.html')
}

export function EventsBellLink({ controller, moderation = false }: { controller: DashboardEvents; moderation?: boolean }) {
  const count = moderation ? 0 : controller.unread

  return (
    <a
      href={eventsPageHref(moderation)}
      className={buttonVariants({ variant: 'secondary', size: 'icon' })}
      data-slot="icon-button"
      data-icon-surface=""
      aria-label={count ? `Уведомления, новых ${count}` : 'Уведомления'}
    >
      <BellIcon />
      <NotificationCount count={count} />
    </a>
  )
}

export function EventsDialog({ trigger, label, children, controller, moderation = false, initialFilter = 'all' }: {
  trigger: ReactElement
  label: string
  children?: ReactNode
  controller: DashboardEvents
  moderation?: boolean
  initialFilter?: EventFilter
}) {
  const [filter, setFilter] = useState(initialFilter)
  const current = moderation ? controller.tickets : [...controller.snippetReminders, ...controller.tickets, ...events]
  const visible = filter === 'all' ? current : current.filter((event) => getCategory(event) === filter)
  const results = useContentTransition<HTMLDivElement>(visible.map(event => event.id).join())

  return (
    <Dialog onOpenChange={(open) => { if (open) setFilter(initialFilter) }}>
      <DialogTrigger render={trigger} aria-label={label}>{children}</DialogTrigger>
      <DialogContent className="dashboard-events-dialog" showCloseButton={false}>
        <DialogHeader><DialogTitle>Все события</DialogTitle><DialogDescription>Уведомления кабинета</DialogDescription></DialogHeader>
        <div className="dashboard-events-controls">
          <ToggleGroup size="sm" className="flex-wrap" spacing={1} value={[filter]} aria-label="Фильтр событий" onValueChange={([next]) => {
            if (next && Object.hasOwn(filters, next)) setFilter(next as EventFilter)
          }}>
            {(Object.keys(filters) as EventFilter[]).map((value) => <ToggleGroupItem key={value} value={value}>{filters[value]}</ToggleGroupItem>)}
          </ToggleGroup>
          {!moderation && controller.unread > 0 && <Button variant="link" size="sm" onClick={controller.markAllRead}>Прочитать все</Button>}
        </div>
        <div ref={results}>
          {visible.length === 0 ? <EventsEmpty /> : (
            <ScrollArea className="dashboard-event-full">
              <EventGroups items={visible} controller={controller} />
            </ScrollArea>
          )}
        </div>
        <DialogFooter>
          <a className="dashboard-events-reference" href={eventsPageHref(moderation)}>Открыть страницу событий</a>
          <DialogClose render={<Button variant="secondary" />}>Закрыть</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function EventsPanel({ id = 'events', moderation = false, controller }: { id?: string; moderation?: boolean; controller?: DashboardEvents }) {
  const local = useDashboardEvents()
  const inbox = controller ?? local
  const { seen, unread, markRead } = inbox

  return (
    <section className="dashboard-panel dashboard-events" id={id} aria-labelledby={`dashboard-${id}-heading`}>
      <header className="dashboard-panel-header">
        <h2 id={`dashboard-${id}-heading`}><a className="dashboard-panel-link" href={eventsPageHref(moderation)} aria-label="Все события">События <Chevron /></a></h2>
        {!moderation && <span className="dashboard-event-count" aria-live="polite">{unread === 0 ? '' : unread === 1 ? '1 новое' : `${unread} новых`}</span>}
      </header>
      <ScrollArea className="dashboard-event-preview">
        {moderation ? (
          <div className="dashboard-event-list dashboard-empty-events">
            {[0, 1].map((index) => (
              <Card className="dashboard-event-card dashboard-event-placeholder" key={index} aria-hidden="true" size="sm">
                <div className="dashboard-event">
                  <Skeleton className="dashboard-event-art rounded-full" />
                  <div className="dashboard-event-copy">
                    <div className="dashboard-event-heading"><Skeleton /></div>
                    <div className="dashboard-event-placeholder-description"><Skeleton /></div>
                    <div className="dashboard-event-placeholder-time"><Skeleton /></div>
                  </div>
                </div>
              </Card>
            ))}
            <p className="empty-state-message">Здесь будут отображаться важные события</p>
          </div>
        ) : <EventList items={[...inbox.snippetReminders, ...previewEvents].slice(0, previewEvents.length)} seen={seen} markRead={markRead} />}
      </ScrollArea>
    </section>
  )
}

function EventsEmpty() {
  return (
    <div className="grid justify-items-center gap-(--space-8) p-(--space-24)">
      <FixlyIcon name="stats" />
      <p className="empty-state-message">Событий пока нет</p>
      <p className="empty-state-message">Новые уведомления появятся здесь</p>
    </div>
  )
}
