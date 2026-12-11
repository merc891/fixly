import bedbug from '../../../assets/offers/detail/bedbug.webp'
import cockroach from '../../../assets/offers/detail/cockroach.webp'
import fogger from '../../../assets/offers/detail/fogger.webp'
import moldRemoval from '../../../assets/offers/detail/mold-removal.webp'
import odorRemoval from '../../../assets/offers/detail/odor-removal.webp'
import otherInsects from '../../../assets/offers/detail/other-insects.webp'
import seasonalPestControl from '../../../assets/offers/detail/seasonal-pest-control.webp'

export const offerDetailArtwork: Partial<Record<string, string>> = {
  bedbug,
  cockroach,
  fogger,
  'mold-removal': moldRemoval,
  'odor-removal': odorRemoval,
  'other-insects': otherInsects,
  'seasonal-pest-control': seasonalPestControl,
}
