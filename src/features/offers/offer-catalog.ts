import seasonalMosquito from '../../../assets/offers/concepts/mosquito-plump-diagonal.webp'
import triggerSpray from '../../../assets/offers/mold-trigger.webp'
import classicTrap from '../../../assets/offers/concepts/mousetrap-classic.webp'
import odorRemoval from '../../../assets/offers/concepts/odor-lavender-sachet.png'
import otherInsects from '../../../assets/offers/other-insects.webp'

import { dashboardOffers } from '@/features/offers/offer-summary'
import { rubles } from '@/features/dashboard/dashboard-data'
import { formatCount } from '@/lib/number-format'
import type { OfferCardState } from '@/features/offers/offer-card'

const washerOffer = { id: 'washer', title: 'Ремонт стиральных машин', totalCities: 34, rate: 1450 }
const fridgeOffer = { id: 'fridge', title: 'Ремонт холодильников', totalCities: 34, rate: 1450 }
const dishwasherOffer = { id: 'dishwasher', title: 'Ремонт посудомоек', totalCities: 22, rate: 1450 }

type OfferCatalogEntry = {
  offer: { id: string; title: string; rate: number; image?: string; businessArt?: boolean; totalCities?: number }
  state: OfferCardState
}

const upcomingOffer = { offer: fridgeOffer, state: { kind: 'upcoming', description: 'Диагностика и ремонт холодильников на дому', availability: '20 ноября 2027' } } as const
const privateOffer = { offer: dashboardOffers[0], state: { kind: 'private', description: 'Обработка квартир и домов от клопов' } } as const

export const offerCardExamples = [
  { offer: washerOffer, state: { kind: 'with-flows', flows: 4, cities: 3, approval: 57 } },
  { offer: dishwasherOffer, state: { kind: 'available', description: 'Диагностика и ремонт посудомоечных машин на дому' } },
  upcomingOffer,
  privateOffer,
] satisfies OfferCatalogEntry[]

const [bedbugOffer, cockroachOffer, foggerOffer] = dashboardOffers

// Sample coverage for the catalog preview.
export const directoryCities = ['Москва', 'Санкт-Петербург', 'Казань', 'Екатеринбург', 'Новосибирск', 'Тюмень', 'Пермь'] as const
type DirectoryCity = (typeof directoryCities)[number]

export const directoryOffers: (OfferCatalogEntry & { cities: readonly DirectoryCity[] })[] = [
  {
    offer: { id: 'business-pest-control', title: 'Дезинсекция для бизнеса', rate: 2400, image: bedbugOffer.image, businessArt: true },
    cities: ['Москва', 'Санкт-Петербург', 'Казань'],
    state: { kind: 'upcoming', availability: '20 января 2027', description: 'Заявки на обработку от тараканов и других насекомых в кафе, магазинах, офисах и на складах' },
  },
  {
    offer: { id: 'business-rodent-control', title: 'Дератизация для бизнеса', rate: 2600, image: classicTrap, businessArt: true },
    cities: ['Москва', 'Екатеринбург', 'Тюмень'],
    state: { kind: 'upcoming', availability: '15 февраля 2027', description: 'Заявки на обработку от крыс и мышей на коммерческих объектах' },
  },
  {
    offer: { id: 'business-disinfection', title: 'Дезинфекция для бизнеса', rate: 2500, image: foggerOffer.image, businessArt: true },
    cities: ['Москва', 'Санкт-Петербург', 'Новосибирск'],
    state: { kind: 'upcoming', availability: '20 марта 2027', description: 'Заявки на обеззараживание офисов, торговых и других коммерческих помещений' },
  },
  {
    offer: { id: 'rodent-control', title: 'Уничтожение крыс и мышей', rate: 2200, image: classicTrap },
    cities: ['Москва', 'Казань', 'Пермь'],
    state: { kind: 'private', description: 'Обработка от грызунов. Крыс и мышей можно продвигать отдельными объявлениями внутри одного оффера' },
  },
  {
    offer: { id: 'odor-removal', title: 'Устранение запахов', rate: 1900, image: odorRemoval },
    cities: ['Москва', 'Санкт-Петербург', 'Екатеринбург'],
    state: { kind: 'with-flows', flows: 2, cities: 3, approval: 57 },
  },
  { offer: cockroachOffer, cities: ['Москва', 'Казань', 'Екатеринбург', 'Новосибирск'], state: { kind: 'with-flows', flows: 3, cities: 4, approval: 44, highlight: 'top-geo' } },
  { offer: bedbugOffer, cities: ['Санкт-Петербург', 'Тюмень', 'Пермь'], state: { kind: 'with-flows', flows: 3, cities: 3, approval: 65 } },
  {
    offer: { id: 'other-insects', title: 'Обработка от других насекомых', rate: 1650, image: otherInsects },
    cities: ['Санкт-Петербург', 'Новосибирск', 'Пермь'],
    state: { kind: 'available', description: 'Блохи, муравьи, сколопендры, мошка, мухи в помещениях, короед', highlight: 'high-demand' },
  },
  {
    offer: foggerOffer,
    cities: ['Москва', 'Казань', 'Тюмень'],
    state: { kind: 'available', description: 'Обеззараживание после болезни, после смерти человека или животного' },
  },
  {
    offer: { id: 'mold-removal', title: 'Удаление плесени и грибка', rate: 2100, image: triggerSpray },
    cities: ['Санкт-Петербург', 'Екатеринбург', 'Новосибирск'],
    state: { kind: 'available', description: 'Обработка поражённых поверхностей с расчётом стоимости за м²' },
  },
  {
    offer: { id: 'seasonal-pest-control', title: 'Сезонная дезинсекция', rate: 1750, image: seasonalMosquito },
    cities: ['Казань', 'Тюмень', 'Пермь'],
    state: { kind: 'available', description: 'Обработка участка от комаров, клещей и мух и уничтожение ос и шершней. Две рекламные связки внутри одной карточки' },
  },
]

export const privateAccessOffers = [
  ...directoryOffers.filter(({ state }) => state.kind === 'private').map(({ offer }) => offer),
  { id: 'disinf', title: 'Дезинфекция' },
  { id: 'cond', title: 'Ремонт кондиционеров' },
]

export const connectableOffers = [
  ...dashboardOffers,
  washerOffer,
  fridgeOffer,
  dishwasherOffer,
  ...directoryOffers.filter(({ offer, state }) => (state.kind === 'available' || state.kind === 'with-flows') && !dashboardOffers.some(({ id }) => id === offer.id)).map(({ offer }) => offer),
]

export const offerProjects = ['ДЕЗ', 'РБТ', 'КП'] as const

export function offerOptionDescription(offer: { id: string; rate: number; totalCities?: number }) {
  const cities = directoryOffers.find(entry => entry.offer.id === offer.id)?.cities.length ?? offer.totalCities
  const payment = 'до ' + rubles(offer.rate)
  return cities === undefined ? payment : payment + ' · ' + formatCount(cities, ['город', 'города', 'городов'])
}
const projectOrder = ['with-flows', 'available', 'private', 'upcoming']
const catalogOrder = projectOrder.flatMap(kind => directoryOffers.filter(entry => entry.state.kind === kind))
const projectsByOffer = new Map(catalogOrder.map(({ offer }, index) => [offer.id, offerProjects[index % offerProjects.length]]))

export function projectForOffer(id: string) {
  return projectsByOffer.get(id) ?? 'РБТ'
}
