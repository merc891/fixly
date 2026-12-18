export const offerDetailIds = [
  'odor-removal', 'cockroach', 'bedbug', 'other-insects', 'fogger', 'mold-removal', 'seasonal-pest-control',
] as const

export const searchMotionPreviewPath = '/preview/search-animations'
export const offerGeographyPreviewPath = '/preview/offer-geography'

export function offerDetailPath(id: string) {
  return `/preview/offers/${id}` as const
}
