(function initEventsPage(){
  const types = [
    {id:'all',label:'Все события'}, {id:'leads',label:'Лиды'},
    {id:'important',label:'Важные'}, {id:'tickets',label:'Тикеты'},
    {id:'finance',label:'Финансы'}
  ];
  const resetOnReload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
  const initialType = resetOnReload ? null : new URLSearchParams(location.search).get('type');
  if(resetOnReload){
    const url = new URL(location.href);url.searchParams.delete('type');history.replaceState(null,'',url);
  }
  let activeType = types.some(type => type.id === initialType) ? initialType : 'all';
  const feed = $('eventsFeed'), filters = $('eventsTypes'), onlyUnread = $('eventsOnlyUnread');
  onlyUnread.checked = false;
  filters.innerHTML = types.map(type =>
    `<button type="button" class="events-type" id="events-tab-${type.id}" role="tab" data-event-type="${type.id}" aria-controls="eventsFeed"><span>${type.label}</span></button>`
  ).join('');
  function render(){
    const items = fxAlerts.getEvents();
    const unread = items.filter(item => item.unread).length;
    $('eventsUnread').textContent = unread ? `${unread} новых` : '';
    $('eventsUnread').hidden = unread === 0;
    $('eventsMarkAll').hidden = unread === 0;
    for(const type of types){
      const button = filters.querySelector(`[data-event-type="${type.id}"]`);
      button.setAttribute('aria-selected', String(activeType === type.id));
      button.tabIndex = activeType === type.id ? 0 : -1;
    }
    feed.setAttribute('aria-labelledby', `events-tab-${activeType}`);
    const rows = items.filter(item => (activeType === 'all' || item.cat === activeType) && (!onlyUnread.checked || item.unread));
    if(!rows.length){
      feed.innerHTML = '<div class="events-empty"><h2>Событий пока нет</h2><p>Здесь появятся события выбранного типа.</p><button type="button" data-reset-events>Показать все события</button></div>';
      return;
    }
    feed.innerHTML = [
      {id:'today',label:'Сегодня'}, {id:'earlier',label:'Ранее'}
    ].map(group => {
      const entries = rows.filter(item => item.group === group.id);
      return entries.length ? `<h2 class="events-date">${group.label}</h2>${entries.map(item => renderEventCard(item, { anchor: true })).join('')}` : '';
    }).join('');
    setEventCardTooltips(feed);
  }
  filters.addEventListener('click', event => {
    const button = event.target.closest('[data-event-type]');
    if(!button) return;
    activeType = button.dataset.eventType;
    const url = new URL(location.href);
    activeType === 'all' ? url.searchParams.delete('type') : url.searchParams.set('type',activeType);
    history.replaceState(null,'',url);
    render();
    filters.querySelector(`[data-event-type="${activeType}"]`).focus({preventScroll:true});
  });
  filters.addEventListener('keydown', event => {
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const current=types.findIndex(type=>type.id===activeType);
    const index=event.key==='Home' ? 0 : event.key==='End' ? types.length-1 : (current+(event.key==='ArrowRight'?1:-1)+types.length)%types.length;
    filters.querySelector(`[data-event-type="${types[index].id}"]`).click();
  });
  onlyUnread.addEventListener('change',render);
  $('eventsMarkAll').addEventListener('click',() => fxAlerts.markAllRead());
  feed.addEventListener('click',event => {
    if(event.target.closest('[data-reset-events]')){
      activeType = 'all';onlyUnread.checked = false;
      const url = new URL(location.href);url.searchParams.delete('type');history.replaceState(null,'',url);
      render();return;
    }
    if(event.target.closest('[data-critical-open]')){
      fxAlerts.markRead('critical-summary');
      fxAlerts.openCritModal(false);return;
    }
    const card = event.target.closest('[data-nid]');
    if(!card || card.classList.contains('event-critical')) return;
    const id = card.dataset.nid;
    const href = card.getAttribute('href');
    fxAlerts.markRead(id);
    if(!href){
      const updatedCard=feed.querySelector(`[data-nid="${id}"]`);
      if(updatedCard)updatedCard.focus({preventScroll:true});
    }
  });
  document.addEventListener('fixly:events-updated',render);
  addEventListener('pageshow',event => {
    if(resetOnReload && !event.persisted) onlyUnread.checked = false;
    render();
  });
  render();
})();

(function completeSharedShell(){
  // Match the dashboard's final header order.
  const balance = $('balanceShortcut').closest('.hw');
  balance.before($('bellWrap'));
  const divider = document.createElement('span');divider.className='header-profile-divider';divider.setAttribute('aria-hidden','true');balance.after(divider);
  $('balanceShortcut').setAttribute('aria-label','Перейти к финансам');
  $('balanceShortcut').addEventListener('click',()=>{location.href='fixly-finance.html';});
  for(const [id,value] of Object.entries({'sh-avail':'194 900 ₽','sh-avail2':'194 900 ₽','sh-rel':'35 800 ₽','sh-hold':'77 750 ₽','sh-week':'272 650 ₽','sh-tl':'47','sh-ts':'35 800 ₽'})){
    const node=$(id);if(node)node.textContent=value;
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-hp]');
    document.querySelectorAll('.hw.on').forEach(wrap=>{
      if(!(button && wrap===button.parentElement) && !wrap.contains(event.target)){
        wrap.classList.remove('on');wrap.querySelector('[data-hp]')?.setAttribute('aria-expanded','false');
      }
    });
    if(button){
      const open=button.parentElement.classList.toggle('on');
      button.setAttribute('aria-expanded',String(open));
    }
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const open=document.querySelector('.hw.on');
    if(open){open.classList.remove('on');const button=open.querySelector('[data-hp]');button?.setAttribute('aria-expanded','false');button?.focus();}
  });
  try{if(localStorage.getItem('fx-side')==='min')document.documentElement.classList.add('side-min');}catch(e){}
  $('sideMin').addEventListener('click',()=>{
    const minimized=document.documentElement.classList.toggle('side-min');
    try{localStorage.setItem('fx-side',minimized?'min':'full');}catch(e){}
  });
  $('sh-id').addEventListener('click',()=>{navigator.clipboard?.writeText('45348').catch(()=>{});});
  const updateHeader=()=>document.querySelector('.top').classList.toggle('is-scrolled',scrollY>0);
  addEventListener('scroll',updateHeader,{passive:true});updateHeader();
})();
