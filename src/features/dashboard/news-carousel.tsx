import { useEffect, useState } from 'react'

import backdrops from '../../../assets/banners/backdrops.svg?no-inline'
import cities from '../../../assets/banners/scenes/cities-glass.webp'
import cleaning from '../../../assets/banners/scenes/cleaning-window.png'
import idea from '../../../assets/banners/scenes/idea-coffee.png'
import payout from '../../../assets/banners/scenes/payout-2.webp'
import pest from '../../../assets/banners/scenes/pest-refill.webp'
import { Button, buttonVariants } from '@/components/ui/button'
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from '@/components/ui/carousel'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Field, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'

const slides = [
  { id: 'payout', title: ['Выплата за 30 ноября', 'уйдёт 1 декабря'], description: 'Перенесём платёж на ближайший рабочий день без задержек', image: payout, action: 'Открыть финансы', target: '#finance' },
  { id: 'pest', title: ['Вся дезинсекция', '1800 ₽ за лид'], description: 'Платим за подтверждённый заказ', image: pest, action: 'Смотреть условия', target: '#offers' },
  { id: 'cities', title: ['Подключили', 'Тюмень и Пермь'], description: 'Новые города уже открыты по всем офферам ремонта техники', image: cities, action: 'Смотреть офферы', target: '#offers' },
  { id: 'cleaning', title: ['Уборка, химчистка', 'и мойка окон'], description: 'Скоро в сети · I квартал 2027. Первым партнёрам ставка +10% на три месяца', image: cleaning, action: 'Хочу быть первым', target: null },
  { id: 'idea', title: ['Есть идея', 'для нового оффера?'], description: 'Предложите нужную клиентам услугу — руководитель сети рассмотрит идею и ответит в тикете', image: idea, action: 'Предложить идею', target: null },
] as const

const options = {
  loop: true,
  watchFocus: false,
  breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
}

function BannerResponse({ slide }: { slide: Extract<(typeof slides)[number], { target: null }> }) {
  const [submitted, setSubmitted] = useState(false)
  const isIdea = slide.id === 'idea'

  return (
    <Dialog onOpenChange={(open) => { if (!open) setSubmitted(false) }}>
      <DialogTrigger render={<Button variant="white" />}>{slide.action}</DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{submitted ? 'Ответ сохранён в предпросмотре' : slide.title.join(' ')}</DialogTitle>
          <DialogDescription>{submitted ? 'Это демонстрационный сценарий Fixly.' : slide.description}</DialogDescription>
        </DialogHeader>
        {submitted ? (
          <DialogFooter><DialogClose render={<Button variant="secondary" />}>Закрыть</DialogClose></DialogFooter>
        ) : (
          <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); setSubmitted(true) }}>
            {isIdea && <Field><FieldLabel htmlFor="news-offer-idea">Новый оффер</FieldLabel><Textarea id="news-offer-idea" required /></Field>}
            <DialogFooter>
              <DialogClose render={<Button variant="secondary" />}>Отмена</DialogClose>
              <Button type="submit">{isIdea ? 'Сохранить идею' : 'Записаться'}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function NewsCarousel({ basePath = '' }: { basePath?: string }) {
  const [api, setApi] = useState<CarouselApi>()
  const [selected, setSelected] = useState(0)

  useEffect(() => {
    if (!api) return
    const sync = () => setSelected(api.selectedScrollSnap())
    sync()
    api.on('select', sync).on('reInit', sync)
    return () => { api.off('select', sync).off('reInit', sync) }
  }, [api])

  return (
    <Carousel className="dashboard-news" id="news" aria-label="Новости и предложения" opts={options} setApi={setApi}>
      <header className="dashboard-news-header">
        <h2>Новости и предложения</h2>
        <div>
          <CarouselPrevious className="static m-0" />
          <CarouselNext className="static m-0" />
        </div>
      </header>
      <CarouselContent className="ml-0">
        {slides.map((slide, index) => (
          <CarouselItem key={slide.id} className="pl-0" aria-label={`${index + 1} из ${slides.length}`} aria-hidden={selected !== index}>
            <article className="dashboard-news-slide" data-slide={slide.id} inert={selected !== index}>
              <svg className="dashboard-news-backdrop" aria-hidden="true"><use href={`${backdrops}#${slide.id}`} /></svg>
              {slide.id === 'pest' && <img className="dashboard-news-counter-extension" src={slide.image} alt="" draggable={false} />}
              <img src={slide.image} alt="" loading={selected === index ? 'eager' : 'lazy'} decoding="async" draggable={false} />
              <h3>{slide.title.map((line) => <span key={line}>{line} </span>)}</h3>
              <p>{slide.description}</p>
              <div className="dashboard-news-action">
                {slide.target
                  ? <a href={`${basePath}${slide.target}`} className={buttonVariants({ variant: 'white' })}>{slide.action}</a>
                  : <BannerResponse slide={slide} />}
              </div>
            </article>
          </CarouselItem>
        ))}
      </CarouselContent>
    </Carousel>
  )
}
