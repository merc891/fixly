import { Drawer, DrawerBody, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'
import { KeyValueTable } from '@/components/ui/table'
import { DetailPanel } from '@/features/offers/offer-detail-panel'

type NewsItem = {
  id: string
  offerId: string
  featured?: boolean
  date: string
  title: string
  paragraphs: readonly string[]
}

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Moscow' })
const news: readonly NewsItem[] = [
  {
    id: 'insect-rates', offerId: 'cockroach', date: '2026-10-05',
    title: 'Ставки по дезинсекции выросли до 2 000 ₽',
    paragraphs: [
      'С 5 октября ставка по офферу «Дезинсекция» в Москве, Санкт-Петербурге и Екатеринбурге — 2 000 ₽. В остальных городах ставки прежние.',
      'Новые ставки действуют для лидов, полученных с 5 октября. Таблица ставок по городам — на вкладке «География» в карточке оффера.',
    ],
  },
  {
    id: 'rodent-terms', offerId: 'rodent-control', featured: true, date: '2026-09-22',
    title: 'Изменились условия по дератизации в Санкт-Петербурге',
    paragraphs: [
      'По офферу «Дератизация» в Санкт-Петербурге не принимаем заявки от управляющих компаний и ТСЖ. Такие лиды уходят в «Отклонено» с причиной «Не по условиям оффера».',
    ],
  },
]

function OfferNewsArticle({ item }: { item: NewsItem }) {
  return (
    <Drawer>
      <DrawerTrigger type="button"
        className="flex min-h-(--size-24) w-fit max-w-full items-center rounded-sm text-start [font:var(--type-14-semibold)] text-heading button-hover:text-primary focus-visible:text-primary focus-visible:outline-2 focus-visible:outline-ring">
        {item.title}
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader><DrawerTitle>{item.title}</DrawerTitle></DrawerHeader>
        <DrawerBody className="flex flex-col gap-(--space-8)">
          <DrawerDescription render={<div />} className="grid gap-(--space-8)">
            {item.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </DrawerDescription>
          <time className="mt-auto [font:var(--type-14)] text-muted-foreground" dateTime={item.date}>
            {dateFormat.format(new Date(item.date))}
          </time>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  )
}

export function getOfferNews(offerId: string) {
  return news.filter(item => item.offerId === offerId || item.featured)
}

export function OfferNews({ items }: { items: readonly NewsItem[] }) {
  return (
    <DetailPanel title="Новости" boxed={false}>
      <KeyValueTable aria-label="Новости" rowStyle="cards" className="[&>colgroup>col:first-child]:w-[calc(var(--size-96)+var(--size-16))] [&_[data-slot=table-row]>*]:align-middle [&_th[scope=row]]:whitespace-nowrap"
        rows={items.map(item => [
          item.date.split('-').reverse().join('.'),
          <OfferNewsArticle item={item} />,
          item.id,
        ])} />
    </DetailPanel>
  )
}
