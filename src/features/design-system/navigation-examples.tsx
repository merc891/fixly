import { useState } from 'react'

import { DashboardSidebar, DashboardTopNavigation } from '@/features/dashboard/dashboard-navigation'
import type { DashboardSection } from '@/features/dashboard/dashboard-sections'
import { useDashboardEvents } from '@/features/dashboard/events-panel'
import { sitePath } from '@/lib/site-path'

function sectionHref(id: DashboardSection['id']) {
  return sitePath(`/preview/${id}`)
}

export function TopNavigationExample() {
  const inbox = useDashboardEvents()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="catalog-top-navigation">
      <DashboardTopNavigation
        navigation={{ activeSection: 'dashboard', sectionHref, unreadTickets: inbox.unreadTickets }}
        state="ok"
        inbox={inbox}
        dashboardPath={sectionHref('dashboard')}
        menuOpen={menuOpen}
        onMenuOpenChange={setMenuOpen}
      />
    </div>
  )
}

export function SidebarExample() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="catalog-sidebar-example">
      <DashboardSidebar
        navigation={{ activeSection: 'dashboard', sectionHref, unreadTickets: 2 }}
        collapsed={collapsed}
        onToggle={() => setCollapsed((value) => !value)}
      />
    </div>
  )
}
