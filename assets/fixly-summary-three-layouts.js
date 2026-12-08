(() => {
  const list = document.getElementById('metric');
  if (!list) return;
  const cards = [...list.querySelectorAll('.kpi-item')];
  const selectors = cards.map(card => card.querySelector('.kpi-select'));
  const mobile = matchMedia('(width < 1280px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const isModeration = () => document.body.classList.contains('account-moderation');
  const pagination = document.createElement('div');
  pagination.className = 'summary-pagination';
  pagination.setAttribute('role', 'group');
  pagination.setAttribute('aria-label', 'Карточки сводки');
  const dots = cards.map((card, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', `${card.querySelector('.kpi-label').textContent}: карточка ${index + 1} из ${cards.length}`);
    dot.setAttribute('aria-controls', 'metric');
    dot.addEventListener('click', () => reveal(index));
    pagination.append(dot);
    return dot;
  });
  list.after(pagination);
  let current = Math.max(0, selectors.findIndex(button => button.getAttribute('aria-pressed') === 'true'));
  let settleTimer;
  const mark = index => dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
  const select = index => {
    current = index;
    mark(index);
    const button = selectors[index];
    if (!button.disabled && button.getAttribute('aria-pressed') !== 'true') button.click();
  };
  const reveal = (index, instant = false) => {
    if (!mobile.matches || isModeration()) return;
    select(index);
    list.scrollTo({left: cards[index].offsetLeft - cards[0].offsetLeft, behavior: instant || reduced.matches ? 'instant' : 'smooth'});
  };
  const settle = () => {
    clearTimeout(settleTimer);
    if (!mobile.matches || isModeration()) return;
    const index = cards.reduce((best, card, i) => Math.abs(card.offsetLeft - cards[0].offsetLeft - list.scrollLeft) < Math.abs(cards[best].offsetLeft - cards[0].offsetLeft - list.scrollLeft) ? i : best, 0);
    select(index);
  };
  list.addEventListener('scroll', () => {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settle, 160);
  }, {passive: true});
  list.addEventListener('scrollend', settle);
  // Keyboard selection and external metric changes reveal the same card.
  new MutationObserver(() => {
    const selected = selectors.findIndex(button => button.getAttribute('aria-pressed') === 'true');
    if (selected < 0 || !mobile.matches || selected === current) return;
    reveal(selected);
  }).observe(list, {subtree: true, attributes: true, attributeFilter: ['aria-pressed']});
  new ResizeObserver(() => {
    if (mobile.matches) reveal(current, true);
  }).observe(list);
  mobile.addEventListener('change', () => {
    clearTimeout(settleTimer);
    if (mobile.matches) reveal(current, true);
    else list.scrollLeft = 0;
  });
  const syncMode = () => {
    pagination.hidden = isModeration();
    if (isModeration()) {
      clearTimeout(settleTimer);
      current = 0;
      list.scrollLeft = 0;
      mark(0);
    } else {
      const selected = selectors.findIndex(button => button.getAttribute('aria-pressed') === 'true');
      reveal(Math.max(0, selected), true);
    }
  };
  new MutationObserver(syncMode).observe(document.body, {attributes: true, attributeFilter: ['class']});
  syncMode();
  mark(current);
})();
