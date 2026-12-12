import { Fragment, useEffect, useState, type MouseEventHandler } from 'react'

import { FixlyBrand } from '@/components/fixly-brand'
import { MenuIcon, SidebarIcon } from '@/components/fixly-icon'
import { IconButton } from '@/components/ui/icon-button'
import { NavigationItem } from '@/components/ui/navigation-item'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

import { DashboardHeaderControls, ManagerContact } from './dashboard-header-controls'
import { dashboardNavigationGroups, type DashboardSection } from './dashboard-sections'

type SectionId = DashboardSection['id']
type Navigation = {
  activeSection: SectionId
  sectionHref: (id: SectionId) => string
  unreadTickets: number
  onNavigate?: MouseEventHandler<HTMLAnchorElement>
}

function DashboardLinks({ activeSection, sectionHref, unreadTickets, onNavigate }: Navigation) {
  return (
    <nav className="preview-navigation" aria-label="Разделы">
      {dashboardNavigationGroups.map((group, index) => (
        <Fragment key={group[0].id}>
          {index > 0 && <Separator />}
          {group.map(({ id, label, icon }) => (
            <NavigationItem
              key={id}
              href={sectionHref(id)}
              label={label}
              icon={icon}
              count={id === 'tickets' ? unreadTickets : 0}
              aria-current={activeSection === id ? 'page' : undefined}
              onClick={onNavigate}
            />
          ))}
        </Fragment>
      ))}
    </nav>
  )
}

export function DashboardSidebar({ navigation, collapsed, onToggle }: {
  navigation: Navigation
  collapsed: boolean
  onToggle: () => void
}) {
  return (
    <aside className="preview-sidebar" data-collapsed={collapsed} aria-label="Боковое меню кабинета">
      <a href={navigation.sectionHref('dashboard')} className="preview-brand" aria-label="Fixly, главная" onClick={navigation.onNavigate}>
        <FixlyBrand />
        <FixlyBrand compact />
      </a>
      <DashboardLinks {...navigation} />
      <NavigationItem
        className="preview-collapse"
        label={collapsed ? 'Развернуть меню' : 'Свернуть меню'}
        icon={<SidebarIcon collapsed={collapsed} />}
        aria-expanded={!collapsed}
        onClick={onToggle}
      />
    </aside>
  )
}

export function DashboardTopNavigation({ navigation, state, inbox, dashboardPath, menuOpen, onMenuOpenChange, title }: {
  navigation: Navigation
  state: Parameters<typeof DashboardHeaderControls>[0]['state']
  inbox: Parameters<typeof DashboardHeaderControls>[0]['inbox']
  dashboardPath: string
  menuOpen: boolean
  onMenuOpenChange: (open: boolean) => void
  title?: string
}) {
  const [scrolled, setScrolled] = useState(() => window.scrollY > 0)

  useEffect(() => {
    const sync = () => setScrolled(window.scrollY > 0)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const desktop = window.matchMedia('(width >= 1280px)')
    const closeOnDesktop = () => {
      if (desktop.matches) onMenuOpenChange(false)
    }
    desktop.addEventListener('change', closeOnDesktop)
    closeOnDesktop()
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [menuOpen, onMenuOpenChange])

  return (
    <header className="preview-header" data-scrolled={scrolled}>
      <div className="preview-top">
        <div className="preview-heading">
          <Sheet open={menuOpen} onOpenChange={onMenuOpenChange}>
            <SheetTrigger render={<IconButton className="preview-menu-trigger" />} aria-label="Открыть меню"><MenuIcon /></SheetTrigger>
            <SheetContent side="left" className="preview-mobile-menu" showCloseButton={false}>
              <SheetHeader>
                <SheetTitle className="sr-only">Меню кабинета</SheetTitle>
                <a className="preview-mobile-brand" href={navigation.sectionHref('dashboard')} aria-label="Fixly, главная" onClick={navigation.onNavigate}>
                  <FixlyBrand />
                </a>
              </SheetHeader>
              <DashboardLinks {...navigation} />
              <ManagerContact onSend={inbox.addTicket} />
            </SheetContent>
          </Sheet>
          {title && <h1 className="sr-only">{title}</h1>}
          <div className="preview-desktop-manager"><ManagerContact onSend={inbox.addTicket} /></div>
        </div>
        <DashboardHeaderControls state={state} inbox={inbox} dashboardPath={dashboardPath} />
      </div>
      <Separator aria-hidden="true" className="preview-header-divider" />
    </header>
  )
}
