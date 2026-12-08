(() => {
  const list = document.getElementById('setupStepsList');
  if (!list) return;
  const cards = [...list.querySelectorAll('.setup-step')];
  const pagination = document.createElement('div');
  pagination.className = 'steps-pagination';
  pagination.setAttribute('role', 'group');
  pagination.setAttribute('aria-label', 'Первые шаги: выбор карточки');
  list.after(pagination);
  const dots = cards.map((card, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', `Шаг ${index + 1} из ${cards.length}: ${card.querySelector('h3').textContent}`);
    dot.setAttribute('aria-controls', list.id);
    dot.addEventListener('click', () => {
      list.scrollTo({left: card.offsetLeft - cards[0].offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    });
    pagination.append(dot);
    return dot;
  });
  let scheduled = false;
  const update = () => {
    scheduled = false;
    pagination.hidden = list.hidden || list.scrollWidth <= list.clientWidth + 1;
    let current = 0;
    cards.forEach((card, index) => {
      const distance = item => Math.abs(item.offsetLeft - cards[0].offsetLeft - list.scrollLeft);
      if (distance(card) < distance(cards[current])) current = index;
    });
    // The last card is right-aligned, keeping the previous-card preview visible.
    if (list.scrollLeft > 0 && list.scrollLeft >= list.scrollWidth - list.clientWidth - 2) current = cards.length - 1;
    dots.forEach((dot, index) => dot.setAttribute('aria-current', String(index === current)));
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  };
  list.addEventListener('scroll', schedule, {passive: true});
  new ResizeObserver(schedule).observe(list);
  new MutationObserver(schedule).observe(list, {attributes: true, attributeFilter: ['hidden']});
  update();
})();
