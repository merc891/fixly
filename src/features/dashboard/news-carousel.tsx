import { useEffect, useState, type ComponentProps } from 'react'

import backdrops from '../../../assets/banners/backdrops.svg?no-inline'
import cities from '../../../assets/banners/scenes/cities-glass.webp'
import cleaning from '../../../assets/banners/scenes/cleaning-window.png'
import idea from '../../../assets/banners/scenes/idea-coffee.png'
import payout from '../../../assets/banners/scenes/payout-2.webp'
import pest from '../../../assets/banners/scenes/pest-refill.webp'
import { Button, buttonVariants } from '@/components/ui/button'
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from '@/components/ui/carousel'
import { Drawer, DrawerTrigger } from '@/components/ui/drawer'
import { OfferIdeaDrawer } from '@/features/offers/offer-idea-drawer'
import { OfferRequestDrawer } from '@/features/offers/offer-request-drawer'
import { OfferRequestNotice, type RequestNotice, type RequestTicketLink } from '@/features/offers/offer-request-notice'

const cleaningAvailability = 'I квартал 2027'
const cleaningBenefit = 'Первым партнёрам ставка +10% на три месяца'
const slides = {
  payout: { id: 'payout', title: ['Выплата за 30 ноября', 'уйдёт 1 декабря'], description: 'Перенесём платёж на ближайший рабочий день без задержек', image: payout, action: 'Открыть финансы', target: '#finance' },
  pest: { id: 'pest', title: ['Вся дезинсекция', '1800 ₽ за лид'], description: 'Платим за подтверждённый заказ', image: pest, action: 'Смотреть условия', target: '#offers' },
  cities: { id: 'cities', title: ['Подключили', 'Тюмень и Пермь'], description: 'Новые города уже открыты по всем офферам ремонта техники', image: cities, action: 'Смотреть офферы', target: '#offers' },
  cleaning: { id: 'cleaning', title: ['Уборка, химчистка', 'и мойка окон'], description: `Скоро в сети · ${cleaningAvailability}. ${cleaningBenefit}`, image: cleaning, action: 'Хочу быть первым', target: null },
  idea: { id: 'idea', title: ['Есть идея', 'для нового оффера?'], description: 'Предложите нужную клиентам услугу — руководитель сети рассмотрит идею и ответит в тикете', image: idea, action: 'Предложить идею', target: null },
} as const

const dashboardSlides = Object.values(slides)
const offerSlides = [slides.idea, slides.pest, slides.cities, slides.cleaning]

const options = {
  loop: true,
  watchFocus: false,
  breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
}

type CreateRequestTicket = (offerId: string | undefined, title: string, description: string) => RequestTicketLink

function CleaningWaitlist({ onRequest }: { onRequest?: CreateRequestTicket }) {
  const [open, setOpen] = useState(false)
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState<RequestNotice>()

  return (
    <Drawer open={open} onOpenChange={(next) => {
      if (next) {
        setVersion((previous) => previous + 1)
        setNotice(undefined)
      }
      setOpen(next)
    }}>
      <DrawerTrigger render={<Button variant="white" />}>{slides.cleaning.action}</DrawerTrigger>
      <OfferRequestDrawer key={version}
        offer={{ id: slides.cleaning.id, title: slides.cleaning.title.join(' ') }}
        upcoming={{ availability: cleaningAvailability, description: cleaningBenefit }}
        onSubmit={(offerId, title, description, result) => {
          const ticket = onRequest?.(offerId, title, description)
          setOpen(false)
          setNotice({ result, ticket })
        }} />
      {notice && <OfferRequestNotice {...notice} onDismiss={() => setNotice(undefined)} />}
    </Drawer>
  )
}

export function NewsCarousel({ basePath = '', section = 'dashboard', compact = false, onIdeaSubmit, onWaitlistSubmit, onTicketClick }: {
  basePath?: string
  section?: 'dashboard' | 'offers'
  compact?: boolean
  onIdeaSubmit?: ComponentProps<typeof OfferIdeaDrawer>['onSubmit']
  onWaitlistSubmit?: CreateRequestTicket
  onTicketClick?: ComponentProps<typeof OfferIdeaDrawer>['onTicketClick']
}) {
  const [api, setApi] = useState<CarouselApi>()
  const [selected, setSelected] = useState(0)
  const label = 'Новости и предложения'
  const items = section === 'offers' ? offerSlides : dashboardSlides

  useEffect(() => {
    if (!api) return
    const sync = () => setSelected(api.selectedScrollSnap())
    sync()
    api.on('select', sync).on('reInit', sync)
    return () => { api.off('select', sync).off('reInit', sync) }
  }, [api])

  return (
    <Carousel className="dashboard-news" data-compact={compact || undefined} id={compact ? 'news-compact' : 'news'} aria-label={label}
      tabIndex={compact ? 0 : undefined} opts={options} setApi={setApi}>
      {!compact && (
        <header className="dashboard-news-header">
          <h2>{label}</h2>
          <div>
            <CarouselPrevious className="static m-0" />
            <CarouselNext className="static m-0" />
          </div>
        </header>
      )}
      <CarouselContent className="ml-0">
        {items.map((slide, index) => (
          <CarouselItem key={slide.id} className="pl-0" aria-label={`${index + 1} из ${items.length}`} aria-hidden={selected !== index}>
            <article className="dashboard-news-slide" data-slide={slide.id} inert={selected !== index}>
              <svg className="dashboard-news-backdrop" aria-hidden="true"><use href={`${backdrops}#${slide.id}`} /></svg>
              {slide.id === 'pest' && <img className="dashboard-news-counter-extension" src={slide.image} alt="" draggable={false} />}
              <img src={slide.image} alt="" loading={selected === index ? 'eager' : 'lazy'} decoding="async" draggable={false} />
              <h3>{slide.title.map((line) => <span key={line}>{line} </span>)}</h3>
              <p>{slide.description}</p>
              <div className="dashboard-news-action">
                {slide.target
                  ? <a href={`${basePath}${slide.target}`} className={buttonVariants({ variant: 'white' })}>{slide.action}</a>
                  : slide.id === 'idea'
                    ? (
                      <OfferIdeaDrawer onSubmit={onIdeaSubmit} onTicketClick={onTicketClick}>
                        <DrawerTrigger render={<Button variant="white" />}>{slide.action}</DrawerTrigger>
                      </OfferIdeaDrawer>
                    )
                    : <CleaningWaitlist onRequest={onWaitlistSubmit} />}
              </div>
            </article>
          </CarouselItem>
        ))}
      </CarouselContent>
    </Carousel>
  )
}
