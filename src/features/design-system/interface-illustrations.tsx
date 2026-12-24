import noLeadsArt from '../../../assets/onboarding/step-no-leads.png'
import avitoArt from '../../../assets/onboarding/step-avito.png'
import metricaArt from '../../../assets/onboarding/step-metrica.png'
import phoneArt from '../../../assets/onboarding/step-telephony.png'
import postbackBellArt from '../../../assets/onboarding/step-postback.png'
import postbackArt from '../../../assets/onboarding/step-postback-transfer.png'
import snippetArt from '../../../assets/onboarding/step-js-snippet.png'
import citiesBanner from '../../../assets/banners/scenes/cities-glass.webp'
import cleaningBanner from '../../../assets/banners/scenes/cleaning-window.png'
import ideaBanner from '../../../assets/banners/scenes/idea-coffee.png'
import ideaCard from '../../../assets/banners/scenes/idea-1.webp'
import payoutBanner from '../../../assets/banners/scenes/payout-2.webp'
import pestBanner from '../../../assets/banners/scenes/pest-refill.webp'
import { setupSteps } from '@/features/dashboard/dashboard-setup'
import { directoryOffers } from '@/features/offers/offer-catalog'
import { offerDetailArtwork } from '@/features/offers/offer-detail-artwork'

type Illustration = { title: string; image: string; scale?: number }

const onboardingIllustrations: Illustration[] = [
  ...setupSteps,
  { title: 'Нет заявок', image: noLeadsArt },
  { title: 'JS-сниппет', image: snippetArt, scale: 0.8 },
  { title: 'Постбэки', image: postbackArt, scale: 0.8 },
  { title: 'Колокольчик', image: postbackBellArt },
  { title: 'Чаты Авито', image: avitoArt },
  { title: 'Телефония', image: phoneArt, scale: 0.8 },
  { title: 'Яндекс Метрика', image: metricaArt, scale: 0.85 },
]

const bannerIllustrations: Illustration[] = [
  { title: 'Перенос выплаты', image: payoutBanner },
  { title: 'Ставка за дезинсекцию', image: pestBanner },
  { title: 'Новые города', image: citiesBanner },
  { title: 'Уборка, химчистка и мойка окон', image: cleaningBanner },
  { title: 'Идея для оффера · баннер', image: ideaBanner },
  { title: 'Идея для оффера · карточка', image: ideaCard },
]

const offerPageIllustrations: Illustration[] = directoryOffers.flatMap(({ offer }) => {
  const image = offerDetailArtwork[offer.id]
  return image ? [{ title: offer.title, image }] : []
})

function IllustrationGrid({ items }: { items: Illustration[] }) {
  return (
    <div className="catalog-art-grid">
      {items.map(({ title, image, scale }) => (
        <figure key={image}>
          <a href={image} aria-label={`Открыть исходник — ${title}`} className="catalog-art-original">
            <img src={image} alt="" loading="lazy" style={{ scale }} />
          </a>
          <figcaption>{title}</figcaption>
        </figure>
      ))}
    </div>
  )
}

export function OfferPageIllustrations() {
  return <IllustrationGrid items={offerPageIllustrations} />
}

export function OnboardingIllustrations() {
  return (
    <section id="onboarding-illustrations" aria-labelledby="onboarding-illustrations-title">
      <h3 id="onboarding-illustrations-title">Иллюстрации онбординга и потоков</h3>
      <IllustrationGrid items={onboardingIllustrations} />
    </section>
  )
}

export function BannerIllustrations() {
  return <IllustrationGrid items={bannerIllustrations} />
}
