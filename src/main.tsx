import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'

import { TooltipProvider } from '@/components/ui/tooltip'
import { getDashboardSection } from '@/features/dashboard/dashboard-sections'
import { pagePathname, sitePath } from '@/lib/site-path'
import '@/styles/app.css'

const pathname = pagePathname(location.pathname).replace(/\/$/, '') || '/'
const section = getDashboardSection(pathname) ?? (import.meta.env.PROD && pathname === '/' ? getDashboardSection('/preview/dashboard') : undefined)
const mobilePreview = pathname === '/design-system/preview'
const statusOptionsPreview = pathname === '/preview/postback-status-options'
const Page = statusOptionsPreview
  ? lazy(() => import('@/pages/postback-status-options'))
  : mobilePreview
  ? lazy(() => import('@/features/design-system/viewport-examples').then(({ CatalogMobilePreview }) => ({ default: CatalogMobilePreview })))
  : section
    ? lazy(() => import('@/pages/dashboard-preview').then(({ DashboardPreview }) => ({ default: DashboardPreview })))
    : lazy(() => import('@/pages/design-system').then(({ DesignSystem }) => ({ default: DesignSystem })))
document.title = statusOptionsPreview ? 'Fixly · Варианты настройки статусов' : section ? `Fixly · ${section.id === 'dashboard' ? 'Главная' : section.label}` : 'Fixly · Дизайн-система'

if (mobilePreview) {
  // Preview links and dashboard anchors should open in the full app.
  const base = document.createElement('base')
  base.href = sitePath('/preview/dashboard')
  base.target = '_top'
  document.head.append(base)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TooltipProvider delay={200}>
      {!mobilePreview && <a className="skip-link sr-only focus:not-sr-only" href="#main">Перейти к содержимому</a>}
      <Suspense fallback={<p className="p-4" role="status">Загрузка…</p>}>
        <Page />
      </Suspense>
    </TooltipProvider>
  </StrictMode>,
)
