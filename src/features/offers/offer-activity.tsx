import type { MouseEventHandler } from 'react'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Link } from '@/components/ui/link'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatNumber, rubles, type Preset } from '@/features/dashboard/dashboard-data'

import { getOfferStatistics, isConvertedLead, leadStatuses, type StatisticsOffer } from './offer-statistics-data'
import type { OfferActivityHref } from './offer-statistics'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'Europe/Moscow' })

export function OfferActivity({ entry, section, search, activityHref, onNavigate }: {
  entry: StatisticsOffer
  section: 'leads' | 'flows'
  search: URLSearchParams
  activityHref: OfferActivityHref
  onNavigate: MouseEventHandler<HTMLAnchorElement>
}) {
  const requestedPeriod = search.get('period')
  const period: Preset = requestedPeriod === 'today' || requestedPeriod === 'month' ? requestedPeriod : 'week'
  const statistics = getOfferStatistics(entry, period)
  const offerId = entry.offer.id

  if (!statistics) return <p className="supporting-text">По этому офферу пока нет данных</p>

  const { leads, flows, periodLabel } = statistics
  const flow = flows.find(item => item.id === search.get('flow'))
  const status = search.get('status')
  const statusLabel = status === 'converted' ? 'Конверсии' : status === 'confirmed' ? 'Подтверждено' : undefined
  const allLeadsHref = activityHref('leads', { offer: offerId, period, flow: flow?.id })
  const matchingLeads = leads.filter(lead => {
    if (flow && lead.flowId !== flow.id) return false
    if (status === 'converted') return isConvertedLead(lead)
    return status !== 'confirmed' || lead.status === 'confirmed'
  })
  const flowNames = new Map(flows.map(item => [item.id, item.title]))

  return (
    <div className="grid min-w-0 gap-(--space-16)">
      <div className="flex flex-wrap items-center gap-(--space-8)">
        <span className="[font:var(--type-14-semibold)]">{entry.offer.title}</span>
        <Badge variant="secondary">{periodLabel}</Badge>
        {section === 'leads' && flow && <Badge variant="secondary">{flow.title}</Badge>}
        {section === 'leads' && statusLabel && (
          <>
            <Badge variant="secondary">{statusLabel}</Badge>
            <Link href={allLeadsHref} onClick={onNavigate}>Показать все лиды</Link>
          </>
        )}
      </div>
      {section === 'flows' ? flow ? (
        <Card className="min-w-0 bg-muted" size="sm">
          <CardHeader>
            <h2 className="[font:var(--type-16)] text-heading">{flow.title}</h2>
            <p className="text-muted-foreground">#{flow.id} · {flow.source}</p>
          </CardHeader>
          <CardContent className="grid gap-(--space-16)">
            <dl className="flex flex-wrap gap-(--space-24)">
              {([
                ['Лиды', formatNumber(flow.leads)], ['Конверсии', formatNumber(flow.conversions)],
                ['Начислено', rubles(flow.earned)], ['В холде', rubles(flow.hold)],
              ] as const).map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="[font:var(--type-14-semibold)]">{value}</dd>
                </div>
              ))}
            </dl>
            <Link href={allLeadsHref} onClick={onNavigate}>Открыть лиды потока</Link>
          </CardContent>
        </Card>
      ) : <p className="supporting-text">Поток не найден</p> : (
        <Table aria-label="Лиды по офферу">
          <TableHeader>
            <TableRow>{['Лид', 'Дата', 'Город', 'Поток', 'Канал', 'Статус', 'Сумма'].map(label => (
              <TableHead key={label} scope="col">{label}</TableHead>
            ))}</TableRow>
          </TableHeader>
          <TableBody>
            {matchingLeads.map(lead => (
              <TableRow key={lead.id}>
                <TableCell>#{lead.id}</TableCell>
                <TableCell><time dateTime={lead.date}>{dateFormat.format(new Date(lead.date))}</time></TableCell>
                <TableCell>{lead.city}</TableCell>
                <TableCell>
                  <Link href={activityHref('flows', { offer: offerId, period, flow: lead.flowId })} onClick={onNavigate}>{flowNames.get(lead.flowId)}</Link>
                </TableCell>
                <TableCell>{lead.channel}</TableCell>
                <TableCell>{leadStatuses[lead.status]}</TableCell>
                <TableCell>{lead.status === 'confirmed' || lead.status === 'held' ? rubles(entry.offer.rate) : '—'}</TableCell>
              </TableRow>
            ))}
            {!matchingLeads.length && <TableRow><TableCell colSpan={7}>Лидов за период нет</TableCell></TableRow>}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
