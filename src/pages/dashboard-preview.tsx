import { Fragment, useEffect, useRef, useState, type MouseEvent } from 'react'

import { FixlyBrand } from '@/components/fixly-brand'
import { MenuIcon, SidebarIcon } from '@/components/fixly-icon'
import { BackLink } from '@/components/ui/back-link'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { IconButton } from '@/components/ui/icon-button'
import { NavigationItem } from '@/components/ui/navigation-item'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Separator } from '@/components/ui/separator'
import { DashboardAnalytics } from '@/features/dashboard/dashboard-analytics'
import { dashboardSectionGroups, getDashboardSection, mobileTypographyPreviewPath, type DashboardSection } from '@/features/dashboard/dashboard-sections'
import { DashboardHeaderControls, ManagerContact } from '@/features/dashboard/dashboard-header-controls'
import { DashboardSetupDialog, DashboardSetupSteps, type SetupAction, type SetupProgress } from '@/features/dashboard/dashboard-setup'
import { EventsDialog, EventsPanel, TicketDetails, useDashboardEvents } from '@/features/dashboard/events-panel'
import { FinancePanel } from '@/features/dashboard/finance-panel'
import { NewsCarousel } from '@/features/dashboard/news-carousel'
import { OfferActivity } from '@/features/offers/offer-activity'
import { directoryOffers } from '@/features/offers/offer-catalog'
import { OfferDetail } from '@/features/offers/offer-detail'
import { offerDetailPath, offerGeographyPreviewPath } from '@/features/offers/offer-routes'
import { OfferDirectory } from '@/features/offers/offer-directory'
import { pagePathname, sitePath } from '@/lib/site-path'

const states = {
  ok: 'Обычная работа',
  moderation: 'Аккаунт на модерации',
  zero_payout: 'Нет денег к выводу',
} as const

type DashboardState = keyof typeof states

function sectionHref(id: DashboardSection['id'], state: DashboardState, params?: Record<string, string | undefined>) {
  const path = id === 'dashboard' && document.documentElement.hasAttribute('data-mobile-typography-preview')
    ? mobileTypographyPreviewPath
    : `/preview/${id}` as const
  const query = new URLSearchParams()
  if (state !== 'ok') query.set('state', state)
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined) query.set(key, value)
  }
  return sitePath(`${path}${query.size ? `?${query}` : ''}`)
}

function DashboardLinks({ section, state, unreadTickets, onNavigate }: {
  section: DashboardSection
  state: DashboardState
  unreadTickets: number
  onNavigate: (event: MouseEvent<HTMLAnchorElement>) => void
}) {
  return (
    <nav className="preview-navigation" aria-label="Разделы">
      {dashboardSectionGroups.map((group, index) => (
        <Fragment key={group[0].id}>
          {index > 0 && <Separator />}
          {group.map(({ id, label, icon }) => (
            <NavigationItem
              key={id}
              href={sectionHref(id, state)}
              label={label}
              icon={icon}
              count={id === 'tickets' && state !== 'moderation' ? unreadTickets : 0}
              aria-current={section.id === id ? 'page' : undefined}
              onClick={onNavigate}
            />
          ))}
        </Fragment>
      ))}
    </nav>
  )
}

function readState(): DashboardState {
  const state = new URLSearchParams(location.search).get('state')
  return state === 'moderation' || state === 'zero_payout' ? state : 'ok'
}

function readPath() {
  return pagePathname(location.pathname).replace(/\/$/, '')
}

export function DashboardPreview() {
  const [pathname, setPathname] = useState(readPath)
  const [search, setSearch] = useState(() => location.search)
  const params = new URLSearchParams(search)
  const section = getDashboardSection(pathname) ?? dashboardSectionGroups[0][0]
  const isGeographyLink = pathname === offerGeographyPreviewPath
  const offerPath = isGeographyLink ? offerDetailPath('cockroach') : pathname
  const initialOfferTab = params.get('tab') ?? (isGeographyLink ? 'geo' : null)
  const offerDetail = section.id === 'offers'
    ? directoryOffers.find(({ offer, state }) => offerPath === offerDetailPath(offer.id) && (state.kind === 'with-flows' || state.kind === 'available'))
    : undefined
  const activityOffer = section.id === 'leads' || section.id === 'flows'
    ? directoryOffers.find(({ offer, state }) => offer.id === params.get('offer') && state.kind === 'with-flows')
    : undefined
  const selectedTicket = params.get('ticket')
  const isDashboard = section.id === 'dashboard'
  const [state, setState] = useState(readState)
  const activityOfferHref = activityOffer && sitePath(`${offerDetailPath(activityOffer.offer.id)}${state === 'ok' ? '' : `?state=${state}`}`)
  const [scrolled, setScrolled] = useState(() => window.scrollY > 0)
  useEffect(() => {
    const sync = () => setScrolled(window.scrollY > 0)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [])
  const [collapsed, setCollapsed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [setup, setSetup] = useState<{ action: SetupAction; requestedOffer?: string } | null>(null)
  const [setupProgress, setSetupProgress] = useState<SetupProgress>({})
  const setupTrigger = useRef<HTMLElement>(null)
  const inbox = useDashboardEvents(true)
  const [requestedOffers, setRequestedOffers] = useState<ReadonlySet<string>>(() => new Set())
  const moderation = state === 'moderation'

  useEffect(() => {
    if (!menuOpen) return
    const desktop = window.matchMedia('(width >= 1280px)')
    const closeOnDesktop = () => {
      if (desktop.matches) setMenuOpen(false)
    }
    desktop.addEventListener('change', closeOnDesktop)
    closeOnDesktop()
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [menuOpen])

  useEffect(() => {
    const sync = () => {
      setPathname(readPath())
      setSearch(location.search)
      setState(readState())
      setMenuOpen(false)
    }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  useEffect(() => {
    document.title = `Fixly · ${offerDetail?.offer.title ?? (isDashboard ? 'Главная' : section.label)}`
  }, [isDashboard, offerDetail, section.label])

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const next = getDashboardSection(pagePathname(event.currentTarget.pathname))
    if (!next) return

    event.preventDefault()
    if (event.currentTarget.href !== location.href) history.pushState(null, '', event.currentTarget.href)
    setPathname(readPath())
    setSearch(location.search)
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }

  function openSetup(action: SetupAction, trigger: HTMLElement, requestedOffer?: string) {
    setupTrigger.current = trigger
    setSetup({ action, requestedOffer })
  }

  function createRequestTicket(offer: string | undefined, title: string, description: string) {
    const number = inbox.addTicket(title, description, offer)
    if (offer) setRequestedOffers((previous) => new Set(previous).add(offer))
    return { number, href: sectionHref('tickets', state, { ticket: String(number) }) }
  }

  function changeState(value: DashboardState) {
    const url = new URL(location.href)
    url.searchParams.set('state', value)
    history.replaceState(null, '', url)
    setState(value)
  }

  return (
    <div className="preview-shell" data-collapsed={collapsed}>
      <aside className="preview-sidebar" aria-label="Навигация предпросмотра">
        <a href={sectionHref('dashboard', state)} className="preview-brand" aria-label="Fixly, главная" onClick={navigate}><FixlyBrand compact={collapsed} /></a>
        <DashboardLinks section={section} state={state} unreadTickets={inbox.unreadTickets} onNavigate={navigate} />
        <NavigationItem
          className="preview-collapse"
          label={collapsed ? 'Развернуть меню' : 'Свернуть меню'}
          icon={<SidebarIcon collapsed={collapsed} />}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((value) => !value)}
        />
      </aside>
      <div className="preview-column" data-section={section.id} data-offer-detail={offerDetail ? true : undefined}>
        <header className="preview-header" data-scrolled={scrolled}>
          <div className="preview-top">
            <div className="preview-heading">
              <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                <SheetTrigger render={<IconButton className="preview-menu-trigger" />} aria-label="Открыть меню"><MenuIcon /></SheetTrigger>
                <SheetContent side="left" className="preview-mobile-menu" showCloseButton={false}>
                  <SheetHeader>
                    <SheetTitle className="sr-only">Меню кабинета</SheetTitle>
                    <a className="preview-mobile-brand" href={sectionHref('dashboard', state)} aria-label="Fixly, главная" onClick={navigate}><FixlyBrand /></a>
                  </SheetHeader>
                  <DashboardLinks section={section} state={state} unreadTickets={inbox.unreadTickets} onNavigate={navigate} />
                  <ManagerContact onSend={inbox.addTicket} />
                </SheetContent>
              </Sheet>
              {isDashboard && <h1 className="sr-only">Главная</h1>}
              <div className="preview-desktop-manager"><ManagerContact onSend={inbox.addTicket} /></div>
            </div>
            <DashboardHeaderControls state={state} inbox={inbox} dashboardPath={isDashboard ? '' : sectionHref('dashboard', state)} />
          </div>
          <Separator aria-hidden="true" className="preview-header-divider" />
        </header>
        <main className="preview-main" id="main">
          {isDashboard ? (
            <>
              {moderation && <DashboardSetupSteps progress={setupProgress} onAction={openSetup} />}
              <div className="preview-hero">
                <NewsCarousel onIdeaSubmit={(title, description) => createRequestTicket(undefined, title, description)}
                  onWaitlistSubmit={createRequestTicket} onTicketClick={navigate} />
                <EventsPanel moderation={moderation} controller={inbox} />
                <FinancePanel state={state} payoutTail={setupProgress.payoutTail} onPayoutSetup={(trigger) => openSetup('payout', trigger)} />
              </div>
              <DashboardAnalytics moderation={moderation} onCreateFlow={(trigger) => openSetup('flow', trigger)} />
            </>
          ) : offerDetail ? (
            <OfferDetail key={`${offerPath}:${initialOfferTab ?? ''}`} entry={offerDetail} initialTab={initialOfferTab}
              catalogHref={sectionHref('offers', state)} onNavigate={navigate}
              activityHref={(id, params) => sectionHref(id, state, params)}
              onCreateFlow={(trigger) => openSetup('flow', trigger, offerDetail.offer.id)} onContact={inbox.addTicket} />
          ) : (
            <section className="preview-section-content" data-section={section.id}>
              <header className="flex items-center gap-(--space-8)">
                {activityOfferHref && <BackLink href={activityOfferHref} label="Назад к офферу" onClick={navigate} />}
                <h1>{section.label}</h1>
              </header>
              {activityOffer && (section.id === 'leads' || section.id === 'flows') ? (
                <OfferActivity entry={activityOffer} section={section.id} search={params}
                  activityHref={(id, params) => sectionHref(id, state, params)} onNavigate={navigate} />
              ) : section.id === 'flows' ? (
                <>
                  {setupProgress.flow && (
                    <dl className="dashboard-daily-totals">
                      <div><dt>Название</dt><dd>{setupProgress.flow.name}</dd></div>
                      <div><dt>Оффер</dt><dd>{setupProgress.flow.offer}</dd></div>
                      <div><dt>Источник</dt><dd>{setupProgress.flow.source}</dd></div>
                    </dl>
                  )}
                  <Button onClick={(event) => openSetup('flow', event.currentTarget)}>Создать поток</Button>
                </>
              ) : section.id === 'offers' ? (
                <OfferDirectory onCreateFlow={(offer, trigger) => openSetup('flow', trigger, offer)}
                  requestedOffers={requestedOffers}
                  onNavigate={navigate}
                  onRequest={createRequestTicket}
                />
              ) : section.id === 'tickets' ? (
                <>
                  {selectedTicket && <TicketDetails number={selectedTicket} controller={inbox} backHref={sectionHref('tickets', state)} onNavigate={navigate} />}
                  <EventsDialog label="Открыть тикеты" trigger={<Button />} controller={inbox} moderation={moderation} initialFilter="tickets">Открыть тикеты</EventsDialog>
                </>
              ) : (
                <p>Раздел в разработке</p>
              )}
            </section>
          )}
          <div className="preview-state-control">
            <label htmlFor="preview-state">Состояние</label>
            <NativeSelect id="preview-state" className="min-w-0 max-w-full" size="sm" value={state} onChange={(event) => changeState(event.target.value as DashboardState)}>
              {Object.entries(states).map(([key, label]) => <NativeSelectOption key={key} value={key}>{label}</NativeSelectOption>)}
            </NativeSelect>
          </div>
        </main>
      </div>
      <DashboardSetupDialog action={setup?.action ?? null} requestedOffer={setup?.requestedOffer} progress={setupProgress} onSave={(value) => setSetupProgress((previous) => ({ ...previous, ...value }))} onClose={() => setSetup(null)} finalFocus={setupTrigger} />
    </div>
  )
}
