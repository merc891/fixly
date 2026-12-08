(() => {
  const list = document.getElementById('summaryOfferList');
  if (!list) return;
  const pagination = document.createElement('div');
  pagination.className = 'flow-pagination';
  pagination.setAttribute('role', 'group');
  pagination.setAttribute('aria-label', 'Выбор оффера');
  list.after(pagination);
  let cards = [], scheduled = false;
  const updateCurrent = () => {
    scheduled = false;
    if (!cards.length) return;
    const left = list.getBoundingClientRect().left;
    let current = 0;
    cards.forEach((card, index) => {
      if (Math.abs(card.getBoundingClientRect().left - left) < Math.abs(cards[current].getBoundingClientRect().left - left)) current = index;
    });
    [...pagination.children].forEach((button, index) => button.setAttribute('aria-current', String(index === current)));
  };
  const scheduleUpdate = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(updateCurrent);
  };
  const rebuild = () => {
    cards = [...list.children].filter(card => card.querySelector('.fl-link'));
    pagination.replaceChildren(...cards.map((card, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `Оффер ${index + 1} из ${cards.length}: ${card.querySelector('.fl-name').textContent}`);
      button.setAttribute('aria-controls', 'summaryOfferList');
      button.addEventListener('click', () => {
        list.scrollTo({left: card.offsetLeft - cards[0].offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
      });
      return button;
    }));
    pagination.hidden = cards.length < 2;
    list.scrollLeft = 0;
    scheduleUpdate();
  };
  new MutationObserver(rebuild).observe(list, {childList:true});
  new ResizeObserver(scheduleUpdate).observe(list);
  list.addEventListener('scroll', scheduleUpdate, {passive:true});
  rebuild();
})();
