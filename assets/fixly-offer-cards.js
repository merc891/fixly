// Preserved offer cards. Reuse with fixlyOfferCards.render(container, offers).
(() => {
const DEFAULT_OFFERS = [
  {img:'bedbug', name:'Уничтожение клопов', rate:1800},
  {img:'cockroach', name:'Уничтожение тараканов', rate:1800},
  {img:'fogger', name:'Дезинфекция помещений', rate:1800}
];
const rub = value => (Math.abs(value)<10000 ? String(Math.round(value)) : Math.round(value).toLocaleString('ru-RU')) + '\u00a0₽';
const OFFER_HIGHLIGHTS = {
  demand:{label:'Высокий спрос', icon:"<path d=\"m9 17.5h-5.5m3-5.5h-4.5m7-5.5h-5m13-3.5-6.5964 9.235c-.292.4088-.43798.6131-.43166.7835.0055.1484.07666.2866.19416.3773.135.1042.3861.1042.8885.1042h4.9454l-1 7.5 6.5964-9.235c.292-.4088.438-.6131.4317-.7835-.0055-.1484-.0767-.2866-.1942-.3773-.135-.1042-.3861-.1042-.8885-.1042h-4.9454z\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"2\"/>"},
  geo:{label:'Топ гео', icon:"<g stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"2\"><path d=\"m12 13c1.6569 0 3-1.3431 3-3 0-1.65685-1.3431-3-3-3s-3 1.34315-3 3c0 1.6569 1.3431 3 3 3z\"/><path d=\"m12 22c4-4 8-7.5817 8-12 0-4.41828-3.5817-8-8-8-4.41828 0-8 3.58172-8 8 0 4.4183 4 8 8 12z\"/></g>"},
  approval:{label:'Высокое подтверждение', icon:"<path d=\"m9 12 2 2 4.5-4.5m-8.16623-5.6813c.80383-.06415 1.56694-.38024 2.1807-.90328 1.43223-1.22056 3.53883-1.22056 4.97103 0 .6138.52304 1.3769.83913 2.1807.90328 1.8759.14969 3.3654 1.63924 3.5151 3.51507.0642.80383.3802 1.56694.9033 2.1807 1.2205 1.43223 1.2205 3.53883 0 4.97103-.5231.6138-.8391 1.3769-.9033 2.1807-.1497 1.8759-1.6392 3.3654-3.5151 3.5151-.8038.0642-1.5669.3802-2.1807.9033-1.4322 1.2205-3.5388 1.2205-4.97103 0-.61376-.5231-1.37687-.8391-2.1807-.9033-1.87583-.1497-3.36538-1.6392-3.51507-3.5151-.06415-.8038-.38024-1.5669-.90328-2.1807-1.22056-1.4322-1.22056-3.5388 0-4.97103.52304-.61376.83913-1.37687.90328-2.1807.14969-1.87583 1.63924-3.36538 3.51507-3.51507z\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"2\"/>"}
};
function renderOfferHighlights(offer){
  const highlights = offer.img === 'fogger' ? ['approval','geo'] : ['demand','geo'];
  return `<div class="offer-tile-labels offer-highlights" aria-label="Преимущества оффера">${highlights.map((key, index) =>
    `<span data-highlight="${key}"${index === 0 ? ' class="offer-highlight-primary"' : ''} tabindex="0" role="img" aria-label="${OFFER_HIGHLIGHTS[key].label}" title="${OFFER_HIGHLIGHTS[key].label}"><svg class="offer-label-icon" viewBox="0 0 24 24" aria-hidden="true">${OFFER_HIGHLIGHTS[key].icon}</svg></span>`
  ).join('')}</div>`;
}

function render(container, offers = DEFAULT_OFFERS){
  container.innerHTML = offers.map(offer => `
    <li class="offer-item is-disconnected">
      <article class="offer-tile" aria-labelledby="offer-title-${offer.img}">
        <div class="offer-tile-art">
          <img src="assets/offers/${offer.img}-contrast.png" data-art="${offer.img}" alt="" width="384" height="384" loading="lazy" decoding="async">
        </div>
        <h3 class="offer-tile-title" id="offer-title-${offer.img}">${offer.name}</h3>
        ${renderOfferHighlights(offer)}
        <div class="offer-footer">
          <p class="offer-tile-price"><span class="num">${rub(offer.rate)}</span><small>за лид</small></p>
          <a class="offer-link" href="fixly-offers.html#${offer.img}" aria-label="Подключить оффер: ${offer.name}">Подключить</a>
        </div>
      </article>
    </li>`).join('');
}

window.fixlyOfferCards = {render};
})();
