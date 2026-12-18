import { useId, useRef, useState, type ComponentProps, type MouseEventHandler, type ReactNode } from 'react'

import ideaScene from '../../../assets/banners/scenes/idea-1.webp'
import { OfferIdeaDrawer } from '@/features/offers/offer-idea-drawer'
import { BusinessOfferArt } from './business-offer-art'
import { FixlyIcon, HeartIcon } from '@/components/fixly-icon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerTrigger } from '@/components/ui/drawer'
import { IconBadge } from '@/components/ui/icon-badge'
import { IconButton } from '@/components/ui/icon-button'
import { formatCount, rubles } from '@/features/dashboard/dashboard-data'
import { OfferRequestDrawer, type RequestOffer } from '@/features/offers/offer-request-drawer'
import { OfferRequestNotice, type RequestNotice, type RequestTicketLink } from '@/features/offers/offer-request-notice'
import { offerDetailPath } from '@/features/offers/offer-routes'
import { sitePath } from '@/lib/site-path'
import { cn } from '@/lib/utils'
import '@/styles/offer-card.css'

type OfferHighlight = 'top-geo' | 'high-demand'

const highlightBadges = {
  'top-geo': { name: 'target', label: 'Топ гео', tone: 'accent' },
  'high-demand': { name: 'zap', label: 'Высокий спрос', tone: 'attention' },
  'high-approval': { name: 'check', label: 'Высокий процент подтверждения', tone: 'positive' },
} as const

export type OfferCardState =
  | { kind: 'with-flows'; flows: number; cities: number; approval: number; highlight?: OfferHighlight }
  | { kind: 'available'; description: string; highlight?: OfferHighlight }
  | { kind: 'upcoming'; description: string; availability?: string }
  | { kind: 'private'; description: string }

type OfferCardProps = {
  offer: { id: string; title: string; image?: string; businessArt?: boolean; rate: number }
  state: OfferCardState
  onCreateFlow?: (trigger: HTMLElement) => void
  variant?: 'default' | 'summary'
  summaryCities?: number
  favorite?: boolean
  onFavoriteChange?: (favorite: boolean) => void
  onOfferNavigate?: MouseEventHandler<HTMLAnchorElement>
  requestSubmitted?: boolean
  accessOffers?: readonly RequestOffer[]
  onRequest?: (offerId: string | undefined, title: string, description: string) => RequestTicketLink
  onRequestResult?: (notice: RequestNotice | undefined) => void
}

const prepositionSpace = /(?<![\p{L}\p{N}-])([вксоу]|без|во|для|до|за|из|из-за|из-под|ко|между|на|над|об|около|от|перед|по|под|при|про|со|через) +(?=\S)/giu

export function OfferCardArtwork({ offer, className, children }: {
  offer: Pick<OfferCardProps['offer'], 'id' | 'image' | 'businessArt'>
  className?: string
  children?: ReactNode
}) {
  return (
    <div className={cn('offer-promo-card-art', className)} data-art={offer.id}>
      {offer.image && (offer.businessArt
        ? <BusinessOfferArt image={offer.image} />
        : <img src={offer.image} alt="" width={384} height={384} loading="lazy" draggable={false} />)}
      {children}
    </div>
  )
}

export function OfferCardHighlights({ state, appearance = 'icon' }: {
  state: OfferCardState
  appearance?: 'icon' | 'badge'
}) {
  if (state.kind !== 'with-flows' && state.kind !== 'available') return null

  const visibleBadges = state.highlight
    ? [state.highlight]
    : ['top-geo', state.kind === 'with-flows' ? 'high-approval' : 'high-demand'] as const

  return (
    <div className={appearance === 'badge' ? 'offer-highlight-badges' : 'offer-promo-card-highlights'}>
      {visibleBadges.map(badge => {
        const { name, label, tone } = highlightBadges[badge]
        if (appearance === 'badge') {
          return (
            <Badge key={badge} variant="secondary" data-tone={tone} className="offer-highlight-badge">
              <FixlyIcon name={name} size="badge" />
              {label}
            </Badge>
          )
        }
        return <IconBadge key={badge} icon={<FixlyIcon name={name} />} label={label} tone={tone} />
      })}
    </div>
  )
}

export function OfferCard({ offer, state, variant = 'default', summaryCities, onCreateFlow, favorite: controlledFavorite, onFavoriteChange, onOfferNavigate, requestSubmitted, accessOffers, onRequest, onRequestResult }: OfferCardProps) {
  const titleId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const [localFavorite, setLocalFavorite] = useState(false)
  const favorite = controlledFavorite ?? localFavorite
  const [demoRequested, setDemoRequested] = useState(false)
  const [demoResult, setDemoResult] = useState<RequestNotice>()
  const [requestOpen, setRequestOpen] = useState(false)
  const [requestVersion, setRequestVersion] = useState(0)
  const requested = requestSubmitted ?? demoRequested
  const active = state.kind === 'with-flows' || state.kind === 'available'
  const upcoming = state.kind === 'upcoming'
  const rate = `до ${rubles(offer.rate)}`
  const cities = state.kind === 'with-flows' ? formatCount(state.cities, ['город', 'города', 'городов']) : ''
  const requestLabel = upcoming ? 'Уведомить' : 'Запросить'
  const showRequestResult = onRequestResult ?? setDemoResult

  function changeRequestOpen(open: boolean) {
    if (open) {
      setRequestVersion((version) => version + 1)
      showRequestResult(undefined)
    }
    setRequestOpen(open)
  }

  if (variant === 'summary') {
    return (
      <article className="offer-promo-card" data-variant="summary" aria-labelledby={titleId}>
        <OfferCardArtwork offer={offer} />
        <h3 id={titleId}>{offer.title.replace(prepositionSpace, '$1\u00a0')}</h3>
        <div className="offer-promo-card-metrics-row">
          <Badge variant="secondary">{rate}</Badge>
          {summaryCities !== undefined && <Badge variant="secondary">{formatCount(summaryCities, ['город', 'города', 'городов'])}</Badge>}
        </div>
      </article>
    )
  }

  return (
    <Drawer open={requestOpen} onOpenChange={changeRequestOpen}>
      {demoResult && <OfferRequestNotice {...demoResult} onDismiss={() => setDemoResult(undefined)} />}
      <article className="offer-promo-card" data-state={state.kind} aria-labelledby={titleId}>
        <OfferCardArtwork offer={offer}>
          <div className="offer-promo-card-tags">
            <OfferCardHighlights state={state} />
            {state.kind === 'with-flows' && <Badge variant="white">{formatCount(state.flows, ['поток', 'потока', 'потоков'])}</Badge>}
            {(state.kind === 'available' || state.kind === 'private') && <Badge variant="white">{rate}</Badge>}
            {state.kind === 'upcoming' && <Badge variant="white"><FixlyIcon name="clock" size="badge" />{state.availability ?? 'Скоро в сети'}</Badge>}
            {state.kind === 'private' && <Badge variant="white"><FixlyIcon name="lock" size="badge" />Приватный</Badge>}
          </div>
        </OfferCardArtwork>
        <h3 id={titleId} ref={titleRef} tabIndex={active ? undefined : -1}>
          {active ? (
            <a href={sitePath(offerDetailPath(offer.id))} onClick={onOfferNavigate} aria-label={`Открыть оффер: ${offer.title}`}>
              {offer.title.replace(prepositionSpace, '$1\u00a0')}
            </a>
          ) : offer.title.replace(prepositionSpace, '$1\u00a0')}
        </h3>
        {state.kind === 'with-flows' ? (
          <div className="offer-promo-card-metrics">
            <div className="offer-promo-card-metrics-row">
              <Badge variant="white">{cities}</Badge>
              <Badge variant="white">{rate}</Badge>
            </div>
            <Badge variant="white">{state.approval}% подтверждено</Badge>
          </div>
        ) : <p className="offer-promo-card-description">{state.description}</p>}
        <footer className="offer-promo-card-footer">
          {active ? (
            <Button type="button" size="sm" variant="white" onClick={(event) => onCreateFlow?.(event.currentTarget)}>
              Создать поток
            </Button>
          ) : requested ? (
            <Button type="button" size="sm" variant="white" disabled>
              {upcoming ? 'В листе ожидания' : 'Запрос отправлен'}
            </Button>
          ) : (
            <DrawerTrigger render={<Button type="button" size="sm" />}>
              {requestLabel}
            </DrawerTrigger>
          )}
          <IconButton type="button" size="sm" variant="white" aria-label={`Избранное: ${offer.title}`}
            aria-pressed={favorite} onClick={() => (onFavoriteChange ?? setLocalFavorite)(!favorite)}>
            <HeartIcon />
          </IconButton>
        </footer>
      </article>
      {!active && (
        <OfferRequestDrawer key={requestVersion} offer={offer} upcoming={upcoming ? state : undefined} accessOffers={accessOffers}
          finalFocus={requested ? titleRef : undefined}
          onSubmit={(offerId, title, description, result) => {
            const ticket = onRequest?.(offerId, title, description)
            if (!onRequest && offerId === offer.id) setDemoRequested(true)
            setRequestOpen(false)
            showRequestResult({ result, ticket })
          }}
        />
      )}
    </Drawer>
  )
}

export function OfferIdeaCard(props: Omit<ComponentProps<typeof OfferIdeaDrawer>, 'children'>) {
  const titleId = useId()
  return (
    <OfferIdeaDrawer {...props}>
      <article className="offer-promo-card" data-state="idea" aria-labelledby={titleId}>
        <DrawerTrigger type="button" className="offer-promo-card-art cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          data-art="idea" aria-label="Открыть форму предложения идеи">
          <img src={ideaScene} alt="" width={576} height={384} loading="lazy" />
        </DrawerTrigger>
        <h3 id={titleId}>Есть идея для нового оффера?</h3>
        <p className="offer-promo-card-description">Предложите нужную клиентам услугу, рассмотрим, ответим</p>
        <footer className="offer-promo-card-footer">
          <DrawerTrigger render={<Button size="sm" />}>Предложить</DrawerTrigger>
        </footer>
      </article>
    </OfferIdeaDrawer>
  )
}
