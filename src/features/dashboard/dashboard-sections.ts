import type { IconName } from '@/components/fixly-icon'
import { offerDetailIds, offerDetailPath, offerGeographyPreviewPath, searchMotionPreviewPath } from '../offers/offer-routes'

export const dashboardSectionGroups = [
  [
    { id: 'dashboard', label: 'Дашборд', icon: 'grid' },
    { id: 'offers', label: 'Офферы', icon: 'tag' },
    { id: 'flows', label: 'Потоки', icon: 'branch' },
    { id: 'avito', label: 'Авито', icon: 'avito' },
    { id: 'telephony', label: 'Телефония', icon: 'phone' },
  ],
  [
    { id: 'leads', label: 'Лиды', icon: 'users' },
    { id: 'statistics', label: 'Статистика', icon: 'stats' },
  ],
  [
    { id: 'finance', label: 'Финансы', icon: 'wallet' },
    { id: 'referrals', label: 'Рефералы', icon: 'referrals' },
  ],
  [{ id: 'tickets', label: 'Тикеты', icon: 'chat' }],
] as const satisfies readonly (readonly { id: string; label: string; icon: IconName }[])[]

export type DashboardSection = typeof dashboardSectionGroups[number][number]
export const dashboardSections = dashboardSectionGroups.flatMap((group): readonly DashboardSection[] => group)
export const mobileTypographyPreviewFile = 'fixly-mobile-typography-preview.html'
export const mobileTypographyPreviewPath = `/${mobileTypographyPreviewFile}` as const
export const flowCreationPagePaths = {
  inline: '/preview/flows/create-inline',
  steps: '/preview/flows/create-steps',
} as const

export const flowSetupPages = [
  { path: '/preview/flows/setup-guide', variant: 'guide' },
  { path: '/preview/flows/setup-checklist', variant: 'checklist' },
  { path: '/preview/flows/setup-express', variant: 'express' },
  { path: '/preview/flows/setup-stepper', variant: 'stepper' },
  { path: '/preview/flows/setup-accordion', variant: 'accordion' },
  { path: '/preview/flows/setup-navigator', variant: 'navigator' },
  { path: '/preview/flows/setup-route', variant: 'route' },
  { path: '/preview/flows/setup-dual', variant: 'dual' },
  { path: '/preview/flows/setup-hub', variant: 'hub' },
] as const
export type FlowSetupVariant = typeof flowSetupPages[number]['variant']

export function getDashboardSection(pathname: string) {
  const path = pathname.replace(/\/$/, '')
  if (flowSetupPages.some(page => page.path === path)) return dashboardSectionGroups[0][2]
  if (path === flowCreationPagePaths.inline || path === flowCreationPagePaths.steps) return dashboardSectionGroups[0][2]
  if (/^\/preview\/flows\/(?:new|connection-preview|[0-9]+)$/.test(path)) return dashboardSectionGroups[0][2]
  if (path === mobileTypographyPreviewPath) return dashboardSectionGroups[0][0]
  if (path === searchMotionPreviewPath || path === offerGeographyPreviewPath || offerDetailIds.some((id) => path === offerDetailPath(id))) return dashboardSectionGroups[0][1]
  return dashboardSections.find(({ id }) => path === `/preview/${id}`)
}
