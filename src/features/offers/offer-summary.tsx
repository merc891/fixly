import { useId, useRef, useState } from 'react'

import bedbug from '../../../assets/offers/bedbug-contrast.png'
import cockroach from '../../../assets/offers/cockroach-contrast.png'
import fogger from '../../../assets/offers/fogger-contrast.png'

import { Chevron } from '@/components/fixly-icon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CarouselPagination } from '@/components/ui/carousel-pagination'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { getPeriod, sum, type Period } from '@/features/dashboard/dashboard-data'

export const dashboardOffers = [
  { id: 'bedbug', title: 'Уничтожение клопов', image: bedbug, leads: [12, 15, 14, 18, 16, 19, 20], confirmed: [7, 9, 9, 11, 10, 12, 13], cityActivity: [1, 1, 1, 1, 2, 2, 3], totalCities: 28, flows: 3, rate: 1800 },
  { id: 'cockroach', title: 'Уничтожение тараканов', image: cockroach, leads: [10, 12, 11, 14, 13, 16, 18], confirmed: [4, 5, 4, 6, 6, 7, 8], cityActivity: [1, 1, 1, 2, 2, 3, 4], totalCities: 26, flows: 3, rate: 1800 },
  { id: 'fogger', title: 'Дезинфекция помещений', image: fogger, leads: [7, 9, 8, 11, 10, 12, 14], confirmed: [6, 8, 7, 9, 8, 10, 12], cityActivity: [1, 1, 1, 1, 2, 2, 3], totalCities: 24, flows: 3, rate: 1800 },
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
    <span className="offer-artwork" data-artwork={offer.id}>
      <img src={offer.image} alt="" width={54} height={54} />
    </span>
  )
}

function OfferColumnLabels() {
  return <><span>Название</span>{fields.map(([key, label]) => <span key={key}>{label}</span>)}</>
}

function OfferRow({ offer, selected }: { offer: Offer; selected: ReturnType<typeof getPeriod> }) {
  const figures = offerFigures(offer, selected)

  return (
    <li data-offer={offer.id}>
      <Card className="offer-card" size="sm">
        <Dialog>
          <DialogTrigger className="offer-row" aria-label={`Открыть оффер: ${offer.title}`}>
            <OfferArtwork offer={offer} />
            <span className="offer-name">{offer.title}</span>
            {fields.map(([key, label]) => (
              <span key={key} className={`offer-metric offer-metric--${key}`}>
                <span className="offer-metric-label">{label}</span>
                {key === 'approval' ? (
                  <span className="offer-approval">
                    <span>{figures.approval}</span>
                    <Progress value={figures.confirmed / figures.leads * 100} aria-hidden="true" />
                    <span className="offer-approval-count">{figures.confirmed} из {figures.leads}</span>
                  </span>
                ) : <span>{figures[key]}</span>}
              </span>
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
      </Card>
    </li>
  )
}

function OfferList({ period, offers = dashboardOffers }: { period: Period; offers?: Offer[] }) {
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)
  const id = useId()
  const selected = getPeriod(period)

  return (
    <>
      <ul className="offer-list" id={id} ref={listRef} role="list" aria-label="Статистика офферов за выбранный период" onScroll={(event) => {
        const list = event.currentTarget
        const index = [...list.children].slice(1).findIndex((child) => Math.abs((child as HTMLElement).offsetLeft - list.scrollLeft) < list.clientWidth / 2)
        if (index >= 0) setActive(index)
      }}>
        <li className="offer-column-headings" aria-hidden="true"><OfferColumnLabels /></li>
        {offers.map((offer) => <OfferRow key={offer.id} offer={offer} selected={selected} />)}
      </ul>
      <CarouselPagination
        className="offer-pagination"
        label="Переключение карточек офферов"
        labels={offers.map(({ title }) => `Показать: ${title}`)}
        active={active}
        controls={id}
        onSelect={(index) => {
          const list = listRef.current
          const item = list?.children[index + 1] as HTMLElement | undefined
          if (item) list?.scrollTo({ left: item.offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
        }}
      />
    </>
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
                  <div className={`offer-metric offer-metric--${key}`} key={key}>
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
