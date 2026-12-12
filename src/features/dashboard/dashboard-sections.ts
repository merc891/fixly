import type { IconName } from '@/components/fixly-icon'
import { offerDetailIds, offerDetailPath, offerGeographyPreviewPath } from '../offers/offer-routes'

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
  ],
  [
    { id: 'finance', label: 'Финансы', icon: 'wallet' },
    { id: 'referrals', label: 'Рефералы', icon: 'referrals' },
  ],
  [{ id: 'tickets', label: 'Тикеты', icon: 'chat' }],
] as const satisfies readonly (readonly { id: string; label: string; icon: IconName }[])[]

const statisticsSection = { id: 'statistics', label: 'Статистика', icon: 'stats' } as const
const showLocalStatistics = typeof location !== 'undefined' && import.meta.env.FIXLY_LOCAL_STATISTICS
  && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

export type DashboardSection = typeof dashboardSectionGroups[number][number] | typeof statisticsSection
export const dashboardNavigationGroups = showLocalStatistics
  ? [dashboardSectionGroups[0], [...dashboardSectionGroups[1], statisticsSection], ...dashboardSectionGroups.slice(2)]
  : dashboardSectionGroups
export const dashboardSections = dashboardSectionGroups.flatMap((group): readonly DashboardSection[] => group)
export const mobileTypographyPreviewFile = 'fixly-mobile-typography-preview.html'
export const mobileTypographyPreviewPath = `/${mobileTypographyPreviewFile}` as const

export function getDashboardSection(pathname: string) {
  const path = pathname.replace(/\/$/, '')
  if (path === mobileTypographyPreviewPath) return dashboardSectionGroups[0][0]
  if (path === offerGeographyPreviewPath || offerDetailIds.some((id) => path === offerDetailPath(id))) return dashboardSectionGroups[0][1]
  if (showLocalStatistics && path === '/preview/statistics') return statisticsSection
  return dashboardSections.find(({ id }) => path === `/preview/${id}`)
}
