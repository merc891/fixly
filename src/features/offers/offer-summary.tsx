import { useId } from 'react'

import respirator from '../../../assets/offers/concepts/bedbug-respirator.webp'
import steamCleaner from '../../../assets/offers/concepts/bedbug-steam.webp'
import electricSprayer from '../../../assets/offers/concepts/electric-sprayer.webp'

import { Chevron } from '@/components/fixly-icon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { getPeriod, sum, type Period } from '@/features/dashboard/dashboard-data'
import { OfferApproval, OfferTable, OfferTableMetric } from '@/features/offers/offer-table'

export const dashboardOffers = [
  { id: 'bedbug', title: 'Уничтожение клопов', image: respirator, leads: [12, 15, 14, 18, 16, 19, 20], confirmed: [7, 9, 9, 11, 10, 12, 13], cityActivity: [1, 1, 1, 1, 2, 2, 3], totalCities: 28, flows: 3, rate: 1800 },
  { id: 'cockroach', title: 'Уничтожение тараканов', image: electricSprayer, leads: [10, 12, 11, 14, 13, 16, 18], confirmed: [4, 5, 4, 6, 6, 7, 8], cityActivity: [1, 1, 1, 2, 2, 3, 4], totalCities: 26, flows: 3, rate: 1800 },
  { id: 'fogger', title: 'Дезинфекция помещений', image: steamCleaner, leads: [7, 9, 8, 11, 10, 12, 14], confirmed: [6, 8, 7, 9, 8, 10, 12], cityActivity: [1, 1, 1, 1, 2, 2, 3], totalCities: 24, flows: 3, rate: 1800 },
]

type Offer = (typeof dashboardOffers)[number]

const fields = [
  ['approval', 'Подтверждено'],
  ['cities', 'Города'],
  ['flows', 'Потоки'],
  ['rate', 'Стоимость за лид'],
] as const

function offerFigures(offer: Offer, selected: ReturnType<typeof getPeriod>) {
  const leads = sum(selected.series(offer.leads))
  const confirmed = sum(selected.series(offer.confirmed))
  return {
    approval: `${Math.round(confirmed / leads * 100)}%`,
    leads,
    confirmed,
    cities: `${Math.min(4, sum(selected.series(offer.cityActivity)))} из ${offer.totalCities}`,
    flows: `${offer.flows} потока`,
    rate: `${offer.rate}\u00a0₽`,
  }
}

function OfferArtwork({ offer }: { offer: Offer }) {
  return (
    <span className="offer-artwork">
      {offer.image && <img src={offer.image} alt="" width={48} height={32} />}
    </span>
  )
}

function OfferColumnLabels() {
  return <><span>Название</span>{fields.map(([key, label]) => <span key={key}>{label}</span>)}</>
}

function OfferRow({ offer, selected }: { offer: Offer; selected: ReturnType<typeof getPeriod> }) {
  const figures = offerFigures(offer, selected)

  return (
    <Dialog>
      <DialogTrigger className="offer-row" aria-label={`Открыть оффер: ${offer.title}`}>
        <OfferArtwork offer={offer} />
        <span className="offer-name">{offer.title}</span>
        {fields.map(([key, label]) => (
          <OfferTableMetric key={key} label={label} className={`offer-metric--${key}`} startsMobileGroup={key === 'cities'}>
            {key === 'approval' ? (
              <OfferApproval confirmed={figures.confirmed} total={figures.leads} />
            ) : <span>{figures[key]}</span>}
          </OfferTableMetric>
        ))}
        <Chevron className="offer-chevron" />
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <div className="flex items-center gap-3">
            <OfferArtwork offer={offer} />
            <Badge variant="secondary">{selected.currentLabel}</Badge>
          </div>
          <DialogTitle>{offer.title}</DialogTitle>
          <DialogDescription>Статистика оффера в предпросмотре главной</DialogDescription>
        </DialogHeader>
        <dl className="offer-details">
          {fields.map(([key, label]) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd>{key === 'approval' ? <><span data-typography="percent">{figures.approval}</span><small>{figures.confirmed} из {figures.leads} лидов</small></> : figures[key]}</dd>
            </div>
          ))}
        </dl>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary" />}>Закрыть</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function OfferList({ period, offers = dashboardOffers }: { period: Period; offers?: Offer[] }) {
  const selected = getPeriod(period)

  return (
    <OfferTable
      label="Статистика офферов за выбранный период"
      paginationLabel="Переключение карточек офферов"
      columns={<OfferColumnLabels />}
      rows={offers}
      renderRow={offer => <OfferRow offer={offer} selected={selected} />}
    />
  )
}

export function OfferTableExample({ showAll = false }: { showAll?: boolean }) {
  return (
    <div className="offer-summary catalog-offer-table">
      <OfferList period="today" offers={showAll ? dashboardOffers : [dashboardOffers[0]]} />
    </div>
  )
}

export function OfferSummary({ moderation = false, period = 'today' }: { moderation?: boolean; period?: Period }) {
  const heading = useId()

  return (
    <section className="offer-summary" id="offers" aria-labelledby={heading}>
      <h2 id={heading}>Офферы</h2>
      {moderation ? (
        <div className="offer-placeholders">
          <p className="sr-only">Статистика офферов появится после модерации аккаунта</p>
          <div className="offer-column-headings" aria-hidden="true"><OfferColumnLabels /></div>
          {[0, 1].map((row) => (
            <Card className="offer-card" aria-hidden="true" key={row} size="sm">
              <div className="offer-row offer-placeholder">
                <Skeleton className="offer-artwork rounded-full" />
                <div className="offer-name"><Skeleton /><Skeleton /></div>
                {fields.map(([key]) => (
                  <div className={`offer-metric offer-metric--${key}`} data-mobile-group-start={key === 'cities' || undefined} key={key}>
                    <div className="offer-metric-label"><Skeleton /></div>
                    <div className="offer-placeholder-value"><Skeleton /></div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      ) : <OfferList period={period} />}
    </section>
  )
}
