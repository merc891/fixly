import glassCoins from '../../../assets/offers/business-glass-coins.webp'

export function BusinessOfferArt({ image }: { image: string }) {
  return (
    <span className="business-offer-art" aria-hidden="true">
      <img className="business-offer-art-coins" src={glassCoins} alt="" loading="lazy" draggable={false} />
      <img className="business-offer-art-subject" src={image} alt="" loading="lazy" draggable={false} />
    </span>
  )
}
