import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { formatDate } from '@/lib/date-format'

export function DashboardEventCard({ event, art, unread = false, onRead, showSummary = true }: {
  event: {
    title: string
    summary?: string
    detailTitle?: string
    description: string
    time: string
    date?: string
    image: string
  }
  art?: string
  unread?: boolean
  onRead?: () => void
  showSummary?: boolean
}) {
  return (
    <Dialog onOpenChange={onRead ? (open) => { if (open) onRead() } : undefined}>
      <Card className="dashboard-event-card" size="sm">
        <DialogTrigger className="dashboard-event" aria-label={event.title}>
          <span className="dashboard-event-art" data-art={art}><img src={event.image} alt="" /></span>
          <span className="dashboard-event-copy" data-summary={showSummary ? undefined : 'hidden'}>
            <span className="dashboard-event-heading"><strong>{event.title}</strong>{unread && <i aria-hidden="true" />}</span>
            {showSummary && <small className="supporting-text">{event.summary ?? event.description}</small>}
            <time>{event.date ? `${formatDate(event.date, 'relative')}, ${event.time}` : event.time}</time>
          </span>
        </DialogTrigger>
      </Card>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{event.detailTitle ?? event.title}</DialogTitle>
          <DialogDescription className="whitespace-pre-line [font:var(--type-12-long)]">{event.description}</DialogDescription>
        </DialogHeader>
        <DialogFooter><DialogClose render={<Button variant="secondary" />}>Закрыть</DialogClose></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
