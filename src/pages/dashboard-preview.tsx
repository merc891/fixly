import { Fragment, useEffect, useRef, useState, type MouseEvent } from 'react'

import { FixlyBrand } from '@/components/fixly-brand'
import { MenuIcon, SidebarIcon } from '@/components/fixly-icon'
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
import { EventsDialog, EventsPanel, useDashboardEvents } from '@/features/dashboard/events-panel'
import { FinancePanel } from '@/features/dashboard/finance-panel'
import { NewsCarousel } from '@/features/dashboard/news-carousel'
import { pagePathname, sitePath } from '@/lib/site-path'

const states = {
  ok: 'Обычная работа',
  moderation: 'Аккаунт на модерации',
  zero_payout: 'Нет денег к выводу',
} as const

type DashboardState = keyof typeof states

function sectionHref(id: DashboardSection['id'], state: DashboardState) {
  const path = id === 'dashboard' && document.documentElement.hasAttribute('data-mobile-typography-preview')
    ? mobileTypographyPreviewPath
    : `/preview/${id}` as const
  return sitePath(`${path}${state === 'ok' ? '' : `?state=${state}`}`)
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

function readSection() {
  return getDashboardSection(pagePathname(location.pathname)) ?? dashboardSectionGroups[0][0]
}

export function DashboardPreview() {
  const [section, setSection] = useState(readSection)
  const isDashboard = section.id === 'dashboard'
  const [state, setState] = useState(readState)
  const [scrolled, setScrolled] = useState(() => window.scrollY > 0)
  useEffect(() => {
    const sync = () => setScrolled(window.scrollY > 0)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [])
  const [collapsed, setCollapsed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [setupAction, setSetupAction] = useState<SetupAction | null>(null)
  const [setupProgress, setSetupProgress] = useState<SetupProgress>({})
  const setupTrigger = useRef<HTMLElement>(null)
  const inbox = useDashboardEvents()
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
      setSection(readSection())
      setState(readState())
      setMenuOpen(false)
    }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  useEffect(() => {
    document.title = `Fixly · ${isDashboard ? 'Главная' : section.label}`
  }, [isDashboard, section.label])

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const next = getDashboardSection(pagePathname(event.currentTarget.pathname))
    if (!next) return

    event.preventDefault()
    if (event.currentTarget.href !== location.href) history.pushState(null, '', event.currentTarget.href)
    setSection(next)
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }

  function openSetup(action: SetupAction, trigger: HTMLElement) {
    setupTrigger.current = trigger
    setSetupAction(action)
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
      <div className="preview-column">
        <header className="preview-header" data-scrolled={scrolled}>
          <div className="preview-top">
            <div className="preview-heading">
              <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                <SheetTrigger render={<IconButton className="preview-menu-trigger" />} aria-label="Открыть меню"><MenuIcon /></SheetTrigger>
                <SheetContent side="left" className="preview-mobile-menu">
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
                <NewsCarousel />
                <EventsPanel moderation={moderation} controller={inbox} />
                <FinancePanel state={state} payoutTail={setupProgress.payoutTail} onPayoutSetup={(trigger) => openSetup('payout', trigger)} />
              </div>
              <DashboardAnalytics moderation={moderation} onCreateFlow={(trigger) => openSetup('flow', trigger)} />
            </>
          ) : (
            <section className="preview-section-content">
              <h1>{section.label}</h1>
              {section.id === 'flows' ? (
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
              ) : section.id === 'tickets' ? (
                <EventsDialog label="Открыть тикеты" trigger={<Button />} controller={inbox} moderation={moderation} initialFilter="tickets">Открыть тикеты</EventsDialog>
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
      <DashboardSetupDialog action={setupAction} progress={setupProgress} onSave={(value) => setSetupProgress((previous) => ({ ...previous, ...value }))} onClose={() => setSetupAction(null)} finalFocus={setupTrigger} />
    </div>
  )
}
