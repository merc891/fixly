import { useState, type MouseEventHandler } from 'react'

import { Chevron, InfoIcon } from '@/components/fixly-icon'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { BackLink } from '@/components/ui/back-link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeyValueTable, SimpleTable } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatCount, rubles } from '@/features/dashboard/dashboard-data'
import { ManagerContactDialog } from '@/features/dashboard/dashboard-header-controls'
import { OfferCardArtwork, OfferCardHighlights } from '@/features/offers/offer-card'
import { offerDetailArtwork } from '@/features/offers/offer-detail-artwork'
import { DetailPanel } from '@/features/offers/offer-detail-panel'
import { getOfferNews, OfferNews } from '@/features/offers/offer-news'
import { OfferGeography } from '@/features/offers/offer-geography'
import { geographyFor } from '@/features/offers/offer-geography-data'
import { OfferStatistics, OfferStatisticsEmpty, type OfferActivityHref } from '@/features/offers/offer-statistics'
import { getOfferStatisticsState, type StatisticsOffer } from '@/features/offers/offer-statistics-data'
import { formatDate } from '@/lib/date-format'

const descriptions: Record<string, string> = {
  'odor-removal': 'Устранение стойких запахов в квартирах и коммерческих помещениях',
  cockroach: 'Обработка квартир, домов, офисов и складов от тараканов',
  bedbug: 'Обработка квартир и частных домов от постельных клопов',
}

const insectPrices = [
  ['Обработка однокомнатной квартиры', 2900, 2400],
  ['Обработка двухкомнатной квартиры', 3500, 2900],
  ['Обработка частного дома до 100 м²', 6500, 5600],
  ['Обработка офиса за м²', 45, 38],
  ['Повторная обработка', 1900, 1500],
] as const
const prices = {
  bedbug: insectPrices,
  cockroach: insectPrices,
  'other-insects': insectPrices,
  fogger: [
    ['Дезинфекция квартиры', 3400, 2900],
    ['Дезинфекция офиса за м²', 40, 34],
    ['Обработка после болезни', 4200, 3600],
  ],
} satisfies Record<string, readonly (readonly [string, number, number])[]>

const insectClientDetails = [
  'Квартиры, частные дома, офисы и склады',
  'Тараканы, клопы, муравьи, блохи',
  'Обработка холодным или горячим туманом с гарантией до 6 месяцев',
]
const trafficRules = [
  ['Источники', 'Яндекс Директ, SEO, Таргет, Авито, Карты, Маркетплейсы'],
  ['Разрешено', 'Контекстная реклама, SEO-сайты, карточки на картах, объявления от имени компании или частного мастера'],
  ['Запрещено', 'Брендовый трафик сети, мотивированный трафик, спам-рассылки, кликандер'],
  ['Обработка обращений', 'Контакт-центр сети, сценарий «Компания» или «Частный мастер» — по настройке потока'],
  ['Время работы', 'Ежедневно с 8:00 до 22:00 по местному времени. Заявки ночью обрабатываются утром.'],
] as const
const excludedServices = ['Обработку сельхозугодий', 'Работы по госконтрактам', 'Обработку транспорта']
const insectChanges = [
  ['2026-10-05', 'Обновили таблицу ставок по городам'],
  ['2026-09-22', 'Добавили сценарий «Частный мастер» для всех городов'],
  ['2026-09-01', 'Запуск оффера'],
] as const

type Entry = StatisticsOffer

function InfoList({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <div className="grid content-start gap-(--space-8)">
      <h3 className="[font:var(--type-14-semibold)] text-heading">{title}</h3>
      <ul className="grid list-disc gap-(--space-4) ps-(--space-16)">
        {items.map(item => <li key={item}>{item}</li>)}
      </ul>
    </div>
  )
}

function OfferInformation({ offer, description, services, onContact }: {
  offer: Entry['offer']
  description?: string
  services: readonly string[]
  onContact: (title: string, message: string, offerId: string) => number
}) {
  const isInsectOffer = offer.id === 'cockroach'
  const clientDetails = isInsectOffer ? insectClientDetails : description ? [description] : []
  const helpContext = `Оффер «${offer.title}»`
  const handleContact = (title: string, message: string) => onContact(title, `${helpContext} · Информация\n\n${message}`, offer.id)
  const sections = [
    { id: 'offer-info-description', title: 'Описание', content: (
      <div className="grid gap-(--space-32)">
        <div className="offer-information-columns">
          <InfoList title="Партнёру" items={[
            'Оплата за состоявшийся визит. Мастер приехал, клиент на месте — даже если клиент отказался от работ.',
            `Ставка до ${rubles(offer.rate)} за подтверждённый лид`,
            'Холд от назначения визита до даты визита — обычно 1–3 дня',
            'Причина по каждому отклонённому лиду',
          ]} />
          {clientDetails.length > 0 && <InfoList title="Клиенту" items={clientDetails} />}
        </div>
        <Alert role="note">
          <InfoIcon />
          <AlertTitle className="[font:var(--type-14-semibold)]">Особенности</AlertTitle>
          <AlertDescription>Контакт-центр звонит клиенту в течение 4 минут после заявки. Визит мастера — в день обращения или на следующий день.</AlertDescription>
        </Alert>
      </div>
    ) },
    { id: 'offer-info-technical', title: 'Техническая информация', content: (
      <KeyValueTable aria-label="Техническая информация" rows={trafficRules}
        className="table-auto [&>colgroup>col:first-child]:w-px [&_th[scope=row]]:whitespace-nowrap" />
    ) },
    ...(services.length ? [{ id: 'offer-info-services', title: 'Виды работ', content: (
      <div className="offer-information-columns">
        <InfoList title="Выполняем" items={services} />
        <InfoList title="Не выполняем" items={excludedServices} />
      </div>
    ) }] : []),
    ...(isInsectOffer ? [{ id: 'offer-info-changes', title: 'Изменения', boxed: false, content: (
      <KeyValueTable aria-label="Изменения" rowStyle="cards" rows={insectChanges.map(([date, change]) => [formatDate(date), change, date])} />
    ) }] : []),
  ]

  return (
    <div className="grid min-w-0 items-start gap-(--space-32) @3xl/offer-detail:grid-cols-[minmax(0,1fr)_16rem]">
      <aside className="@3xl/offer-detail:col-start-2 @3xl/offer-detail:row-start-1">
        <DetailPanel title="Нужна помощь?">
          <p className="text-muted-foreground">Менеджер подскажет по условиям и настройке. В тикете сохранится страница, с которой вы обратились</p>
          <div className="mt-(--space-12) flex flex-col items-start gap-(--space-8)">
            <ManagerContactDialog onSend={handleContact} description={helpContext}
              trigger={<Button size="sm" variant="secondary">Написать менеджеру</Button>} />
            <ManagerContactDialog onSend={handleContact} title="Новый тикет" description={helpContext}
              trigger={<Button size="sm" variant="secondary">Открыть тикет</Button>} />
          </div>
        </DetailPanel>
      </aside>
      <div className="grid min-w-0 gap-(--space-32) @3xl/offer-detail:col-start-1 @3xl/offer-detail:row-start-1">
        {sections.map(({ id, title, content, boxed }) => <DetailPanel key={id} id={id} title={title} boxed={boxed}>{content}</DetailPanel>)}
      </div>
    </div>
  )
}

export function OfferDetail({ entry, catalogHref, activityHref, onNavigate, onCreateFlow, onContact, initialTab }: {
  entry: Entry
  catalogHref: string
  activityHref: OfferActivityHref
  onNavigate: MouseEventHandler<HTMLAnchorElement>
  onCreateFlow: (trigger: HTMLElement) => void
  onContact: (title: string, message: string, offerId: string) => number
  initialTab?: string | null
}) {
  const { offer, state } = entry
  const image = offerDetailArtwork[offer.id] ?? offer.image
  const flowCount = state.kind === 'with-flows' && state.flows > 0
    ? formatCount(state.flows, ['поток', 'потока', 'потоков'])
    : null
  const [tab, setTab] = useState(initialTab ?? '')
  const offerPrices: readonly (readonly [string, number, number])[] = prices[offer.id as keyof typeof prices] ?? []
  const description = state.kind === 'available' ? state.description : descriptions[offer.id]
  const rate = `до ${rubles(offer.rate)}`
  const cities = geographyFor(offer.id)
  const news = getOfferNews(offer.id)
  const statistics = getOfferStatisticsState(entry)
    ? <OfferStatistics entry={entry} activityHref={activityHref} onNavigate={onNavigate} />
    : state.kind === 'available' ? <OfferStatisticsEmpty onCreateFlow={onCreateFlow} /> : null
  const tabs = [
    Boolean(statistics) && { id: 'stats', label: 'Статистика', content: statistics },
    { id: 'info', label: 'Информация', content: (
      <OfferInformation offer={offer} description={description} services={offerPrices.slice(0, 5).map(([service]) => service)} onContact={onContact} />
    ) },
    cities.length > 0 && { id: 'geo', label: 'География', content: <OfferGeography cities={cities} /> },
    offerPrices.length > 0 && { id: 'price', label: 'Прайс', content: (
      <DetailPanel title="Прайс-лист" boxed={false}>
        <SimpleTable aria-label="Прайс-лист" rowStyle="cards" columns={['Услуга', 'Компания', 'Частный мастер']}
          rows={offerPrices.map(([label, company, contractor]) => ({ label, values: [`от ${rubles(company)}`, `от ${rubles(contractor)}`] }))} />
      </DetailPanel>
    ) },
    news.length > 0 && { id: 'news', label: 'Новости', content: <OfferNews items={news} /> },
  ].filter(item => item !== false)
  const selectedTab = tabs.find(item => item.id === tab)?.id ?? tabs[0].id

  return (
    <div className="@container/offer-detail grid min-w-0 grid-cols-[minmax(0,1fr)] gap-(--space-32)">
      <header className="flex items-center gap-(--space-8)">
        <BackLink href={catalogHref} label="Назад к офферам" onClick={onNavigate} />
        <h1 className="[font:var(--type-32)] text-heading">{offer.title}</h1>
      </header>
      <div className="offer-detail-hero">
        {image && (
          <OfferCardArtwork offer={{ ...offer, image }} className="offer-detail-artwork">
            {flowCount && <Badge variant="white" className="absolute start-(--space-8) top-(--space-8)">{flowCount}</Badge>}
          </OfferCardArtwork>
        )}
        <div className="flex min-w-0 flex-col items-start gap-(--space-16)">
          <div className="flex w-full min-w-0 flex-col items-start gap-(--space-12)">
            {!image && flowCount && <Badge variant="secondary">{flowCount}</Badge>}
            <div className="grid gap-(--space-16)">
              <OfferCardHighlights state={state} appearance="badge" />
              <p className="max-w-[520px] [font:var(--type-14)] text-foreground">
                {description && `${description.replace(/\.$/, '')}. `}
                Работаем в 54 городах, контакт-центр сети обрабатывает заявки с 8:00 до 22:00 по местному времени.
              </p>
            </div>
            <Button variant="secondary" className="h-auto min-h-(--control-default) max-w-full justify-between rounded-(--radius-card) py-(--space-8) text-start whitespace-normal"
              disabled={!cities.length} onClick={() => setTab('geo')} aria-label={`Открыть географию и ставки. Ставка за подтверждённый лид — ${rate}`}>
              <span className="grid gap-(--space-4)">
                <span className="[font:var(--type-12)] text-muted-foreground">Ставка за подтверждённый лид</span>
                <strong className="[font:var(--type-14-semibold)]">{rate}</strong>
              </span>
              <Chevron />
            </Button>
          </div>
          <Button className="mt-auto" onClick={(event) => onCreateFlow(event.currentTarget)}>Создать поток</Button>
        </div>
      </div>
      <Tabs value={selectedTab} onValueChange={setTab} className="min-w-0">
        <TabsList variant="line" className="offer-detail-tabs" aria-label="Разделы оффера">
          {tabs.map(({ id, label }) => <TabsTrigger key={id} value={id}>{label}</TabsTrigger>)}
        </TabsList>
        <div className="preview-analytics min-w-0">
          {tabs.map(({ id, content }) => <TabsContent key={id} value={id}>{content}</TabsContent>)}
        </div>
      </Tabs>
    </div>
  )
}
