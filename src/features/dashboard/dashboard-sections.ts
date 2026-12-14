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

export function getDashboardSection(pathname: string) {
  const path = pathname.replace(/\/$/, '')
  if (path === mobileTypographyPreviewPath) return dashboardSectionGroups[0][0]
  if (path === offerGeographyPreviewPath || offerDetailIds.some((id) => path === offerDetailPath(id))) return dashboardSectionGroups[0][1]
  return dashboardSections.find(({ id }) => path === `/preview/${id}`)
}
