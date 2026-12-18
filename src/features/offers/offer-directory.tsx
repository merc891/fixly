import { useRef, useState, type MouseEventHandler } from 'react'

import { HeartIcon } from '@/components/fixly-icon'
import { Button } from '@/components/ui/button'
import { CompactFilterDrawer } from '@/components/ui/compact-filter-drawer'
import { FilterButton } from '@/components/ui/filter-button'
import { DropdownMenuSelect } from '@/components/ui/dropdown-menu-select'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'
import { SearchSpinner } from '@/components/ui/spinner'
import { Skeleton } from '@/components/ui/skeleton'
import { directoryCities, directoryOffers, privateAccessOffers, offerProjects, projectForOffer } from '@/features/offers/offer-catalog'
import { OfferIdeaCard, OfferCard, type OfferCardState } from '@/features/offers/offer-card'
import { OfferRequestNotice, type RequestNotice, type RequestTicketLink } from '@/features/offers/offer-request-notice'
import { useContentTransition } from '@/lib/use-content-transition'
import { useDemoSearch } from '@/lib/use-demo-search'

const searchAnimations = [
  { id: 'breathe', label: 'Дыхание' },
  { id: 'cascade', label: 'Каскад' },
  { id: 'double', label: 'Двойной блик' },
] as const

const statuses = [
  { kind: 'with-flows', label: 'Запущенные' },
  { kind: 'available', label: 'Незапущенные' },
  { kind: 'private', label: 'Приватные' },
  { kind: 'upcoming', label: 'Скоро' },
] as const satisfies readonly { kind: OfferCardState['kind']; label: string }[]
const sortedOffers = statuses.flatMap(({ kind }) => directoryOffers.filter(({ state }) => state.kind === kind))

export function OfferDirectoryPlaceholder() {
  return (
    <div className="offer-directory-results offer-directory-placeholders" aria-hidden="true">
      {sortedOffers.map(({ offer }) => (
        <div className="offer-directory-card" key={offer.id}>
          <div className="offer-promo-card">
            <Skeleton className="offer-promo-card-art" />
            <Skeleton className="mt-(--space-16) h-(--placeholder-line-compact) w-4/5" />
            <Skeleton className="mt-(--space-8) h-(--placeholder-line-compact) w-3/5" />
            <div className="offer-promo-card-footer">
              <Skeleton className="h-(--control-small) flex-1 rounded-full" />
              <Skeleton className="size-(--control-small) rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

type OfferDirectoryProps = {
  multipleProjects?: boolean
  motionPreview?: boolean
  onCreateFlow: (offerId: string, trigger: HTMLElement) => void
  requestedOffers: ReadonlySet<string>
  onRequest: (offerId: string | undefined, title: string, description: string) => RequestTicketLink
  onNavigate: MouseEventHandler<HTMLAnchorElement>
}

export function OfferDirectory({ multipleProjects, motionPreview, onCreateFlow, requestedOffers, onRequest, onNavigate }: OfferDirectoryProps) {
  const [selectedStatuses, setSelectedStatuses] = useState<readonly OfferCardState['kind'][]>([])
  const { query: search, setQuery: setSearch, isSearching, replay } = useDemoSearch()
  const [animation, setAnimation] = useState<typeof searchAnimations[number]['id']>('breathe')
  const [selectedProjects, setSelectedProjects] = useState<string[]>([])
  const [selectedCities, setSelectedCities] = useState<string[]>([])
  const [favoriteIds, setFavoriteIds] = useState<ReadonlySet<string>>(() => new Set())
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [requestResult, setRequestResult] = useState<RequestNotice>()
  const favoritesToggle = useRef<HTMLButtonElement>(null)
  const accessOffers = privateAccessOffers.filter(({ id }) => !requestedOffers.has(id))

  const searchTerm = search.trim().toLocaleLowerCase('ru')
  const visibleOffers = sortedOffers.filter(({ offer, cities, state }) =>
    (selectedStatuses.length === 0 || selectedStatuses.includes(state.kind))
    && (!multipleProjects || selectedProjects.length === 0 || selectedProjects.includes(projectForOffer(offer.id)))
    && offer.title.toLocaleLowerCase('ru').includes(searchTerm)
    && (selectedCities.length === 0 || cities.some((city) => selectedCities.includes(city)))
    && (!favoritesOnly || favoriteIds.has(offer.id))
  )
  const emptyMessage = favoritesOnly && favoriteIds.size === 0
    ? 'Добавьте офферы в избранное'
    : 'По выбранным фильтрам офферы не найдены.'
  const results = useContentTransition<HTMLDivElement>(isSearching ? null : visibleOffers.length
    ? JSON.stringify([favoritesOnly, visibleOffers.map(({ offer }) => offer.id)])
    : emptyMessage)

  function changeFavorite(id: string, favorite: boolean) {
    setFavoriteIds((previous) => {
      const next = new Set(previous)
      if (favorite) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const projectFilter = (hideLabel = false) => (
    <DropdownMenuSelect label="Проекты" options={[...offerProjects]} value={selectedProjects}
      onValueChange={setSelectedProjects} placeholder="Все проекты" multiple countForms={['проект', 'проекта', 'проектов']} fullWidth hideLabel={hideLabel} />
  )
  const cityFilter = (hideLabel = false) => (
    <DropdownMenuSelect label="Города" options={directoryCities} value={selectedCities}
      onValueChange={setSelectedCities} placeholder="Все города" multiple countForms={['город', 'города', 'городов']} fullWidth hideLabel={hideLabel} />
  )
  const renderStatusFilters = (size: 'default' | 'sm' = 'default') => (
    <div className="offer-status-filters" role="group" aria-label="Статусы офферов">
      {statuses.map(({ kind, label }) => {
        const selected = selectedStatuses.includes(kind)
        return (
          <FilterButton key={kind} size={size} pressed={selected}
            onClick={() => setSelectedStatuses((previous) => selected
              ? previous.filter((status) => status !== kind)
              : [...previous, kind])}>
            {label}
          </FilterButton>
        )
      })}
    </div>
  )

  return (
    <div className="offer-directory" data-search-animation={motionPreview ? animation : undefined}>
      {motionPreview && (
        <div className="flex flex-wrap items-center gap-(--space-8)" role="group" aria-label="Анимация поиска">
          {searchAnimations.map(({ id, label }) => (
            <FilterButton key={id} showClear={false} pressed={animation === id} onClick={() => {
              setAnimation(id)
              replay('таракан')
            }}>{label}</FilterButton>
          ))}
          <Button variant="secondary" onClick={() => replay('таракан')}>Повторить поиск</Button>
        </div>
      )}
      {requestResult && <OfferRequestNotice {...requestResult} onDismiss={() => setRequestResult(undefined)} onTicketClick={onNavigate} />}
      <div className="offer-filters mobile-sticky-filters" role="group" aria-label="Фильтры офферов">
        <div className="filters-wide">{renderStatusFilters()}</div>
        <div className="offer-filter-fields" data-multiple-projects={multipleProjects || undefined}>
          <Input variant="search" aria-label="Поиск офферов" placeholder="Поиск"
            value={search} onValueChange={setSearch} />
          <div className="filters-wide">{cityFilter(true)}</div>
          {multipleProjects && <div className="filters-wide">{projectFilter(true)}</div>}
          <IconButton ref={favoritesToggle} type="button" aria-label="Избранные офферы" aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((value) => !value)}>
            <HeartIcon />
          </IconButton>
          <div className="filters-compact">
            <CompactFilterDrawer title="Фильтры офферов" active={selectedStatuses.length > 0 || selectedCities.length > 0 || (multipleProjects && selectedProjects.length > 0)}
              onReset={() => { setSelectedStatuses([]); setSelectedCities([]); setSelectedProjects([]) }}>
              {cityFilter()}
              {multipleProjects && projectFilter()}
              <div className="grid gap-(--space-8)">
                <p className="[font:var(--type-16)]">Статусы</p>
                <div className="md:hidden">{renderStatusFilters('sm')}</div>
                <div className="hidden md:block">{renderStatusFilters()}</div>
              </div>
            </CompactFilterDrawer>
          </div>
        </div>
      </div>
      <div ref={results} className="min-w-0" aria-busy={isSearching || undefined}>
        {isSearching || visibleOffers.length === 0 ? (
          <div className="offer-directory-empty relative">
            <OfferDirectoryPlaceholder />
            {isSearching && <SearchSpinner />}
            {!isSearching && <div className="grid justify-items-center gap-(--space-12)">
              <p className="empty-state-message" role="status">
                {emptyMessage}
              </p>
              <Button type="button" onClick={() => {
                setFavoritesOnly(false)
                setSearch('')
                setSelectedCities([])
                setSelectedProjects([])
                setSelectedStatuses([])
                favoritesToggle.current?.focus()
              }}>
                Перейти к офферам
              </Button>
            </div>}
          </div>
        ) : (
          <ul className="offer-directory-results" role="list" aria-label="Каталог офферов">
            {visibleOffers.map(({ offer, state }) => (
              <li className="offer-directory-card" key={offer.id}>
                <OfferCard offer={offer} state={state}
                  onCreateFlow={(trigger) => onCreateFlow(offer.id, trigger)}
                  favorite={favoriteIds.has(offer.id)}
                  onFavoriteChange={(favorite) => changeFavorite(offer.id, favorite)}
                  onOfferNavigate={onNavigate}
                  requestSubmitted={requestedOffers.has(offer.id)}
                  accessOffers={accessOffers}
                  onRequest={onRequest}
                  onRequestResult={setRequestResult}
                />
              </li>
            ))}
            {!favoritesOnly && (
              <li className="offer-directory-card">
                <OfferIdeaCard onSubmit={(title, description) => onRequest(undefined, title, description)} onResult={setRequestResult} />
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  )
}
