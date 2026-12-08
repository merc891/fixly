// Shared event data, card rendering and notification interactions.
const CRIT_BASE = [
  {
    id:'num-fail', type:'num_fail', img:'critPhoneFail',
    title:'Алексей, ваш номер не прошёл проверку',
    sub:'Автопроверка сегодня в 06:00 не дозвонилась: линия занята или сбилась переадресация. Звонки с рекламы сейчас теряются.',
    phone:'+7 495 128-44-91',
    status:'Нет ответа в 06:00 · код 486',
    sip:{ host:'sip.mango-office.ru', port:'5060', tr:'UDP', login:'wm_45348', auth:'Логин и пароль' },
    flow:{ id:'412', name:'Директ · клопы МСК', offer:'Уничтожение клопов', src:'direct', srcName:'Яндекс Директ', p:'dez', pShort:'ДЕЗ' },
    cta:{ label:'Перейти к инструментам потока', kind:'flow_tools', icon:'#i-arrow' },
    resolvedText:'Открываем раздел «Инструменты» потока #412.'
  },
  {
    id:'num-quiet', type:'num_quiet', img:'critNumQuiet',
    title:'Ваш номер отключат через 9 часов',
    sub:'По системному номеру нет лидов уже 9 дней. Если звонков не поступит, завтра в 00:00 МСК система снимет его и вернёт в общий пул.',
    phone:'+7 812 317-90-24',
    status:'Системный номер · нет лидов 9 дней',
    flow:{ id:'389', name:'Авито · стиралки', offer:'Ремонт стиральных машин', src:'avito', srcName:'Авито', p:'rbt', pShort:'РБТ' },
    cta:{ label:'Открыть поток #389', kind:'flow_page', icon:'#i-arrow' },
    resolvedText:'Открыли поток #389 для проверки трафика.'
  },
  {
    id:'geo-stop', type:'geo_stop', img:'critGeoPause',
    title:'Приём по Казани встаёт на паузу',
    sub:'С 25 ноября 00:00 МСК колл-центр приостановит приём заявок по «Ремонту холодильников» в Казани. Лиды по этому городу не попадут в оплату.',
    geo:'Казань · с 25 ноября, 00:00 МСК',
    status:'Отключите город или переведите трафик на Самару',
    flow:{ id:'405', name:'SEO · холодильники', offer:'Ремонт холодильников', src:'seo', srcName:'SEO-сайты', p:'rbt', pShort:'РБТ' },
    cta:{ label:'Понятно, учту в трафике', kind:'ack', icon:'#i-check' },
    resolvedText:'Учтено. Когда приём заявок по Казани возобновится, придёт уведомление в колокольчик.'
  },
  {
    id:'avito-off', type:'avito_off', img:'critAvitoOff',
    title:'Ваша интеграция с Авито отключилась',
    sub:'Срок действия токена интеграции истёк: автоприём чатов остановлен, новые сообщения клиентов из Авито не попадают в колл-центр.',
    account:'avito_msk_dez',
    status:'Токен истёк · автоприём чатов остановлен',
    flow:{ id:'394', name:'Авито · тараканы СПб', offer:'Уничтожение тараканов', src:'avito', srcName:'Авито', p:'dez', pShort:'ДЕЗ' },
    cta:{ label:'Перейти к инструментам потока', kind:'flow_tools', icon:'#i-arrow' },
    resolvedText:'Интеграция с Авито восстановлена: автоприём чатов снова активен.'
  }
];

const NOTIF_BASE = [
  { id:'n-visit-1555', cat:'leads', tone:'brand', icon:'#i-clock', img:'notifLead', unread:true, group:'today', time:'15:55', kind:'activity',
    title:'Визит назначен', flow:'Директ · клопы МСК', desc:'Визит назначен · Директ · клопы МСК', actLabel:'К лиду', actHref:'fixly-leads.html' },
  { id:'n-confirmed-1552', cat:'finance', tone:'ok', icon:'#i-check', img:'notifLead', unread:true, group:'today', time:'15:52', kind:'activity', amount:1800,
    title:'Подтверждён', flow:'Авито · тараканы СПб', desc:'Подтверждён · Авито · тараканы СПб · +1 800 ₽', actLabel:'К лиду', actHref:'fixly-leads.html' },
  { id:'n-new-1549', cat:'leads', tone:'brand', icon:'#i-users', img:'notifLead', unread:true, group:'today', time:'15:49', kind:'activity',
    title:'Новый лид', flow:'SEO · дезинфекция', desc:'Новый лид · SEO · дезинфекция', actLabel:'К лиду', actHref:'fixly-leads.html' },
  { id:'n-new-1546', cat:'leads', tone:'brand', icon:'#i-users', img:'notifLead', unread:true, group:'today', time:'15:46', kind:'activity',
    title:'Новый лид', flow:'Директ · стиралки', desc:'Новый лид · Директ · стиралки', actLabel:'К лиду', actHref:'fixly-leads.html' },
  { id:'n-ticket-1', cat:'tickets', tone:'brand', icon:'#i-chat', img:'notifTicket', unread:true, group:'today', time:'только что',
    title:'Ответ поддержки в тикете #5821',
    desc:'Спорный лид <code>#44162109</code> пересчитан: запись звонка подтвердила визит мастера, на баланс доначислено +1 450 ₽.',
    actLabel:'Открыть тикет', actHref:'#' },
  { id:'n-lead-ok', cat:'finance', tone:'ok', icon:'#i-wallet', img:'notifLead', unread:true, group:'today', time:'12:16',
    title:'Лид подтверждён: +1450 ₽',
    desc:'Заявка <code>#44166533</code> по офферу «Ремонт холодильников» прошла проверку и переведена в оплату.',
    actLabel:'К лидам', actHref:'fixly-leads.html' },
  { id:'n-quiet-flow', cat:'important', tone:'warn', icon:'#i-flow', img:'notifFlowWarn', unread:true, group:'today', time:'10:05',
    title:'Поток «Авито · тараканы СПб» без заявок 8 дней',
    desc:'Проверьте баланс объявлений в Авито и статус автоприёма чатов, чтобы не потерять позиции.',
    actLabel:'Проверить поток', actHref:'fixly-flows.html' },
  { id:'n-ticket-2', cat:'tickets', tone:'warn', icon:'#i-chat', img:'notifTicket', unread:true, group:'today', time:'09:18',
    title:'Тикет #5802 ждёт вашего ответа',
    desc:'Менеджер запросил скриншот кампании для повышения индивидуальной ставки по ДЕЗ.',
    actLabel:'Ответить', actHref:'#' },
  { id:'n-rate', cat:'important', tone:'dez', icon:'#i-tag', img:'notifRate', unread:false, group:'earlier', time:'22 ноября',
    title:'Ставка на «Уничтожение клопов» выросла до 1 800 ₽',
    desc:'Повышенная выплата уже активна во всех действующих потоках ДЕЗ до 30 ноября.',
    actLabel:'Открыть оффер', actHref:'fixly-offers.html#bedbug' },
  { id:'n-payout', cat:'finance', tone:'ok', icon:'#i-bank', img:'notifPayout', unread:false, group:'earlier', time:'20 ноября',
    title:'Выплата 148 500 ₽ отправлена на счёт •••• 4417',
    desc:'Платёжное поручение <code>#PP-9042</code> исполнено банком, средства зачислены.',
    actLabel:'История выплат', actHref:'fixly-finance.html' }
];

const MODERATION_EVENTS_URL = 'fixly-events.html?state=moderation';
const MODERATION_NOTIFICATIONS = [];

const TOAST_QUEUE = [
  { id:'n-ticket-1', cat:'tickets', catLabel:'Тикеты', tone:'brand', icon:'#i-chat', img:'notifTicket', time:'только что',
    title:'Ответ поддержки в тикете #5821',
    desc:'Спорный лид <code>#44162109</code> пересчитан: +1 450 ₽ уже добавлены к выплате.',
    plain:'Тикеты: Ответ поддержки в тикете 5821. Спорный лид 44162109 пересчитан, плюс 1450 рублей добавлены к выплате.',
    actLabel:'Открыть тикет', actHref:'#' },
  { id:'n-quiet-flow', cat:'important', catLabel:'Важное', tone:'warn', icon:'#i-flow', img:'notifFlowWarn', time:'только что',
    title:'Поток «Авито · тараканы СПб» без заявок 8 дней',
    desc:'Проверьте объявления в Авито и статус автоприёма чатов, чтобы трафик не остановился.',
    plain:'Важное: Поток Авито тараканы СПб без заявок 8 дней. Проверьте объявления и автоприём чатов.',
    actLabel:'Открыть поток', actHref:'fixly-flows.html' },
  { id:'n-live-3', cat:'finance', catLabel:'Финансы', tone:'ok', icon:'#i-wallet', img:'notifLead', time:'только что',
    title:'Подтверждён лид по «Уничтожению клопов»',
    desc:'Заявка <code>#44167012</code> из потока «Директ · клопы МСК» оплачена: +1 800 ₽.',
    plain:'Финансы: Подтверждён лид по Уничтожению клопов, плюс 1800 рублей.',
    actLabel:'К лидам', actHref:'fixly-leads.html' }
];

function setEventCardTooltips(container){
  for(const card of container.querySelectorAll('.event-card')){
    const title=card.querySelector('.event-title').textContent;
    const description=card.querySelector('.event-description').textContent;
    card.title=`${title} — ${description}`;
  }
}

function renderEventCard(item, { anchor = false } = {}){
  const critical = item.kind === 'critical';
  const href = item.actHref && item.actHref !== '#' ? item.actHref : '';
  const tag = critical ? 'article' : href ? 'a' : 'button';
  const attrs = critical ? '' : href ? `href="${href}"` : 'type="button"';
  const description = item.kind === 'activity' ? item.flow : item.desc;
  const title = item.amount ? `${item.title}: +${Number(item.amount).toLocaleString('ru-RU')}\u00a0₽` : item.title;
  const artwork = item.artSrc || (item.img && IMG[item.img]);
  const icon = artwork
    ? `<img src="${artwork}" data-notif-art="${item.img || item.id}" alt="">`
    : `<svg class="ic ic-s"><use href="${item.icon}"/></svg>`;
  return `<${tag} ${attrs} class="event-card${critical ? ' event-critical' : ''}${item.unread ? ' is-new' : ''} sev-${item.tone}" data-nid="${item.id}"${anchor ? ` id="${item.id}"` : ''}>
    <span class="event-icon" aria-hidden="true">${icon}</span>
    <span class="event-content">
      <span class="event-heading"><span class="event-title">${title}</span><span class="event-dot" aria-hidden="true"></span></span>
      <span class="event-description-slot"><span class="event-description">${description}</span></span>
      <span class="event-meta">${critical ? '<button type="button" class="event-critical-action" data-critical-open aria-haspopup="dialog">Разобрать</button>' : `<time>${item.time}</time>`}</span>
    </span>
  </${tag}>`;
}

const fxAlerts = (function initAlertsAndNotifs(){
  // Reload resets the demo; navigation between pages keeps the current read state.
  const qsState = new URLSearchParams(location.search).get('state');
  const normalReadKey = 'fx-events-read';
  const moderationReadKey = 'fx-moderation-events-read';
  const securitySetupKey = 'fx-demo-security-configured';
  let securityConfigured = false;
  try { securityConfigured = sessionStorage.getItem(securitySetupKey) === '1'; } catch(e) {}
  try {
    if(performance.getEntriesByType('navigation')[0]?.type === 'reload'){
      sessionStorage.removeItem(qsState === 'moderation' ? moderationReadKey : normalReadKey);
    }
  } catch(e) {}
  const critDlg = $('critDialog');
  const critDeck = $('critDeck');
  const bellWrap = $('bellWrap');
  const bellBtn = $('bellBtn');
  const bellCnt = $('bellCnt');
  const ncBadge = $('ncBadge');
  const ncTabs = $('ncTabs');
  const ncList = $('ncList');
  const ncMarkAll = $('ncMarkAll');
  const bellToast = $('bellToast');
  const bellLive = $('bellLive');
  if(!critDlg || !critDeck || !bellBtn || !bellToast) return {};

  // state per problem: 'open' | 'snoozed' | 'muted' | 'resolved'
  let crits = [];
  let deckQueue = []; // массив ID карточек в текущей стопке модалки
  let notifs = [];
  let isModerationFeed = false;
  const readKey = () => isModerationFeed ? moderationReadKey : normalReadKey;
  let criticalRead = false;
  let activeTab = 'all';
  let toastCycle = 0;
  let toastTimer = null;
  let toastRemaining = 9000;
  let toastStart = 0;
  let toastHover = false;
  let toastFocus = false;
  let pendingToast = null;
  let entryToastTimer = null;
  let toastOpen = false;
  let currentToastNotifId = null;
  let deckBusy = false;

  const clone = x => JSON.parse(JSON.stringify(x));
  const activeBellCrits = () => crits.filter(c => c.statusState === 'open' || c.statusState === 'snoozed');
  const unreadNotifs = () => notifs.filter(n => n.unread);
  const isModalBlocking = () => critDlg.open || ($('start') && $('start').classList.contains('on')) || (window.fxTour && window.fxTour.active());

  function resetData(mode){
    isModerationFeed = mode === 'moderation';
    crits = (isModerationFeed ? [] : clone(CRIT_BASE)).map(c => Object.assign(c, { statusState:'open', snoozeLabel:'' }));
    if(mode === 'ok'){
      // В обычной работе 1 критическое событие висит в колокольчике для быстрого доступа
      crits[1].statusState = 'resolved';
      crits[2].statusState = 'resolved';
      crits[3].statusState = 'resolved';
    }
    deckQueue = crits.filter(c => c.statusState === 'open').map(c => c.id);
    notifs = clone(isModerationFeed ? MODERATION_NOTIFICATIONS : NOTIF_BASE);
    criticalRead = false;
    try {
      const readIds = JSON.parse(sessionStorage.getItem(readKey()) || '[]');
      criticalRead = readIds.includes('critical-summary');
      notifs.forEach(item => { if(readIds.includes(item.id)) item.unread = false; });
    } catch(e) {}
    activeTab = 'all';
    renderNotifs();
  }

  function announce(text, hasActions){
    const msg = hasActions ? (text + ' Доступны действия.') : text;
    if(typeof document.ariaNotify === 'function'){
      try{ document.ariaNotify(msg); return; }catch(e){}
    }
    if(bellLive){
      bellLive.textContent = '';
      requestAnimationFrame(() => { bellLive.textContent = msg; });
    }
  }

  /* ---- Центр уведомлений в колокольчике ---- */
  function renderNotifs(){
    window.fxHomeNotifs=notifs;
    const uAll = unreadNotifs().length;
    const uCrit = activeBellCrits().length;
    const unreadCritical = criticalRead ? 0 : uCrit;
    const totalBadge = uAll + unreadCritical;
    bellCnt.textContent = totalBadge > 0 ? String(totalBadge) : '';
    bellCnt.hidden = totalBadge === 0;
    bellBtn.classList.toggle('has-crit', uCrit > 0);
    bellBtn.setAttribute('aria-label', totalBadge ? ('События: ' + totalBadge + ' активных') : 'События: новых нет');

    ncBadge.textContent = totalBadge > 0 ? (totalBadge + ' новых') : '';
    ncBadge.hidden = totalBadge === 0;
    ncBadge.classList.toggle('is-zero', totalBadge === 0);
    ncMarkAll.disabled = totalBadge === 0;
    ncMarkAll.hidden = totalBadge === 0;

    const criticalItem = uCrit > 0 ? [{
      id:'critical-summary', kind:'critical', cat:'important', tone:'bad', img:'notifCrit',
      unread:!criticalRead, group:'today',
      title:uCrit === 1 ? '1 критическое событие требует решения' : `${uCrit} критических события требуют решения`,
      desc:'Проверьте проблемы с номерами, гео и интеграциями.', time:''
    }] : [];
    const eventItems = [...criticalItem, ...notifs];
    window.fxEventItems = eventItems;
    try { sessionStorage.setItem(readKey(), JSON.stringify([...notifs.filter(n => !n.unread).map(n => n.id), ...(criticalRead ? ['critical-summary'] : [])])); } catch(e) {}

    const tabs = [
      { id:'all', label:'Все', cnt:totalBadge },
      { id:'leads', label:'Лиды', cnt:notifs.filter(n => n.cat === 'leads' && n.unread).length },
      { id:'important', label:'Важное', cnt:notifs.filter(n => n.cat === 'important' && n.unread).length + unreadCritical },
      { id:'tickets', label:'Тикеты', cnt:notifs.filter(n => n.cat === 'tickets' && n.unread).length },
      { id:'finance', label:'Финансы', cnt:notifs.filter(n => n.cat === 'finance' && n.unread).length }
    ];
    ncTabs.innerHTML = tabs.map(t =>
      '<button type="button" class="nc-tab" role="tab" data-nc-tab="' + t.id + '" aria-selected="' + (activeTab === t.id) + '">' +
        t.label + (t.cnt ? ' <em>' + t.cnt + '</em>' : '') +
      '</button>'
    ).join('');

    const rows = activeTab === 'all' ? eventItems : eventItems.filter(n => n.cat === activeTab);
    const showEmpty = totalBadge === 0;
    ncList.classList.toggle('is-empty', showEmpty);
    const allEventsHref = isModerationFeed ? MODERATION_EVENTS_URL : 'fixly-events.html';
    for (const link of document.querySelectorAll('#heroAllNotifications, #ncPop .nc-foot a')) {
      link.setAttribute('href', allEventsHref);
    }
    if(showEmpty){
      ncList.innerHTML = `<div class="nc-empty nc-empty-all" role="status"><img class="nc-empty-art" src="assets/events/notifBell.png" width="120" height="120" alt=""><p>Нет новых уведомлений</p></div>`;
    } else if(!rows.length){
      ncList.innerHTML = '<div class="nc-empty">В этой категории новых событий нет.</div>';
    } else {
      const todayRows = rows.filter(r => r.group === 'today');
      const earlierRows = rows.filter(r => r.group !== 'today');
      let html = '';
      if(todayRows.length) html += '<div class="nc-grp">Сегодня</div>' + todayRows.map(item => renderEventCard(item)).join('');
      if(earlierRows.length) html += '<div class="nc-grp">Ранее</div>' + earlierRows.map(item => renderEventCard(item)).join('');
      ncList.innerHTML = html;
      setEventCardTooltips(ncList);
    }
    document.dispatchEvent(new CustomEvent('fixly:events-updated'));
  }

  ncTabs.addEventListener('click', e => {
    const b = e.target.closest('[data-nc-tab]');
    if(!b) return;
    e.stopPropagation();
    activeTab = b.dataset.ncTab;
    renderNotifs();
  });

  ncMarkAll.addEventListener('click', e => {
    e.stopPropagation();
    notifs.forEach(n => { n.unread = false; });
    criticalRead = true;
    renderNotifs();
  });

  ncList.addEventListener('click', e => {
    if(e.target.closest('[data-critical-open]')){
      criticalRead = true;
      renderNotifs();
      bellWrap.classList.remove('on');
      bellBtn.setAttribute('aria-expanded', 'false');
      openCritModal(false);
      return;
    }
    const item = e.target.closest('[data-nid]');
    if(!item) return;
    const n = notifs.find(x => x.id === item.dataset.nid);
    if(n && n.unread){ n.unread = false; renderNotifs(); }
    activateEvent(e, n);
  });

  function activateEvent(event, item){
    if(item?.id !== 'n-account-security' || !window.fxOpenSecuritySetup ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    event.preventDefault();
    bellWrap.classList.remove('on');
    bellBtn.setAttribute('aria-expanded', 'false');
    window.fxOpenSecuritySetup();
    return true;
  }

  bellBtn.addEventListener('click', () => {
    hideBellToast(false);
    requestAnimationFrame(() => {
      bellBtn.setAttribute('aria-expanded', String(bellWrap.classList.contains('on')));
    });
  });

  /* ---- Тост-окошко из колокольчика ---- */
  function placeBellToast(){
    if(!toastOpen) return;
    const br = bellBtn.getBoundingClientRect();
    const bellCx = br.left + br.width / 2;
    const supportsAnchor = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('top: anchor(bottom)');
    if(!supportsAnchor || innerWidth <= 520){
      const top = Math.round(br.bottom + 16);
      bellToast.style.setProperty('--bt-top', top + 'px');
      if(innerWidth > 520){
        const right = Math.max(12, Math.round(innerWidth - br.right - 16));
        bellToast.style.setProperty('--bt-right', right + 'px');
        bellToast.style.setProperty('--bt-left', 'auto');
      }
    }
    requestAnimationFrame(() => {
      const r = bellToast.getBoundingClientRect();
      if(r.width > 0){
        const cx = Math.max(24, Math.min(r.width - 24, bellCx - r.left));
        bellToast.style.setProperty('--caret-x', Math.round(cx) + 'px');
      }
    });
  }

  function clearToastTimer(){
    if(toastTimer){ clearTimeout(toastTimer); toastTimer = null; }
  }

  function armToastTimer(){
    clearToastTimer();
    if(!toastOpen || toastHover || toastFocus) return;
    toastStart = Date.now();
    bellToast.classList.remove('is-paused');
    toastTimer = setTimeout(() => hideBellToast(false), Math.max(600, toastRemaining));
  }

  function pauseToastTimer(){
    if(!toastOpen) return;
    if(toastTimer){
      toastRemaining = Math.max(800, toastRemaining - (Date.now() - toastStart));
      clearToastTimer();
    }
    bellToast.classList.add('is-paused');
  }

  function hideBellToast(restoreFocus){
    clearToastTimer();
    const wasFocusedInside = bellToast.contains(document.activeElement);
    toastOpen = false;
    bellToast.classList.remove('is-open', 'is-counting', 'is-paused');
    try{ if(bellToast.matches(':popover-open')) bellToast.hidePopover(); }catch(e){}
    if(restoreFocus || wasFocusedInside){
      try{ bellBtn.focus({ preventScroll:true }); }catch(e){}
    }
  }

  function showBellToast(custom){
    const item = custom || TOAST_QUEUE[toastCycle++ % TOAST_QUEUE.length];
    if(isModalBlocking() || bellWrap.classList.contains('on')){
      pendingToast = item;
      return;
    }
    pendingToast = null;
    if(!item.ephemeral){
      const existing = notifs.find(n => n.id === item.id);
      if(!existing){
        notifs.unshift({
          id:item.id, cat:item.cat, tone:item.tone, icon:item.icon, img:item.img, unread:true, group:'today',
          time:item.time, title:item.title, desc:item.desc, actLabel:item.actLabel, actHref:item.actHref
        });
      } else {
        existing.unread = true;
        existing.time = item.time;
      }
      currentToastNotifId = item.id;
      renderNotifs();
    } else {
      currentToastNotifId = null;
    }

    bellBtn.classList.remove('is-ping');
    void bellBtn.offsetWidth;
    bellBtn.classList.add('is-ping');

    bellToast.dataset.tone = item.tone || 'brand';
    const icImg = $('btIconImg');
    if(icImg && typeof IMG !== 'undefined'){
      icImg.src = (item.img && IMG[item.img]) ? IMG[item.img] : (IMG.notifTicket || '');
      icImg.dataset.notifArt = (item.img && IMG[item.img]) ? item.img : 'notifTicket';
    }
    $('btTitle').textContent = item.title;
    $('btBody').innerHTML = item.desc;
    const act = $('btAction');
    act.textContent = (item.actLabel || 'Открыть') + ' →';
    act.setAttribute('href', item.actHref || '#');

    toastRemaining = 9000;
    toastHover = false;
    toastFocus = false;
    toastOpen = true;
    try{ bellToast.showPopover(); }catch(e){}
    bellToast.classList.add('is-open');
    placeBellToast();
    armToastTimer();
    announce(item.plain || item.title, true);
  }

  bellToast.addEventListener('toggle', e => {
    if(e.newState === 'closed' && toastOpen){
      clearToastTimer();
      toastOpen = false;
      bellToast.classList.remove('is-open', 'is-counting', 'is-paused');
    }
  });
  $('btClose').addEventListener('click', () => hideBellToast(true));
  $('btAll').addEventListener('click', e => {
    e.stopPropagation();
    hideBellToast(false);
    document.querySelectorAll('.hw.on').forEach(x => x.classList.remove('on'));
    bellWrap.classList.add('on');
    bellBtn.setAttribute('aria-expanded', 'true');
  });
  $('btAction').addEventListener('click', e => {
    if(currentToastNotifId){
      const n = notifs.find(x => x.id === currentToastNotifId);
      if(n){ n.unread = false; renderNotifs(); }
    }
    if(e.currentTarget.getAttribute('href') === '#'){
      e.preventDefault();
      hideBellToast(false);
      bellWrap.classList.add('on');
      bellBtn.setAttribute('aria-expanded', 'true');
    }
  });
  bellToast.addEventListener('pointerenter', () => { toastHover = true; pauseToastTimer(); });
  bellToast.addEventListener('pointerleave', () => { toastHover = false; armToastTimer(); });
  bellToast.addEventListener('focusin', () => { toastFocus = true; pauseToastTimer(); });
  bellToast.addEventListener('focusout', e => {
    if(!bellToast.contains(e.relatedTarget)){ toastFocus = false; armToastTimer(); }
  });
  addEventListener('resize', placeBellToast);

  /* ---- Горизонтальная стопка-веер критических событий (справа и слева + пролистывание + клик по фону = Напомнить завтра) ---- */
  let activeDeckIdx = 0;
  let wheelLock = 0;
  let dragStartX = null;
  let dragStartY = null;
  const critPrevBtn = $('critPrevBtn');
  const critNextBtn = $('critNextBtn');
  const critHint = $('critHint');

  const critGreetImg = $('critGreetImg');
  if(critGreetImg && typeof IMG !== 'undefined' && IMG.welcomeHand){
    critGreetImg.src = IMG.welcomeHand;
  }
  const critStubToast = $('critStubToast');
  let stubToastTimer = null;
  function showStubToast(msg){
    if(!critStubToast) return;
    critStubToast.textContent = msg;
    critStubToast.classList.add('is-on');
    clearTimeout(stubToastTimer);
    stubToastTimer = setTimeout(() => critStubToast.classList.remove('is-on'), 2800);
  }

  function renderFlowRow1to1(f){
    if(!f) return '';
    const vIcon = f.p === 'rbt' ? '#v-rbt' : '#v-dez';
    return '<div class="crit-row is-click">' +
      '<a href="fixly-flows.html#flow-' + f.id + '" class="crit-row-link" data-flow-page="' + f.id + '" data-flow-name="' + f.name.replace(/"/g, '&quot;') + '">' +
        '<span class="src-2d" title="' + f.srcName + '"><svg><use href="#src2d-' + f.src + '"/></svg></span>' +
        '<div class="c-flow-txt">' +
          '<span class="c-flow-name">' + f.name + '</span>' +
          '<div class="c-flow-sub"><span class="mono">#' + f.id + '</span><span>·</span><span class="ell">' + f.offer + '</span></div>' +
        '</div>' +
        '<span class="fx-v" data-v="' + f.p + '"><span class="fx-v-ic"><svg class="ic"><use href="' + vIcon + '"/></svg></span><span class="fx-v-lbl">' + f.pShort + '</span></span>' +
        '<svg class="ic ic-xs crit-flow-go"><use href="#i-arrow"/></svg>' +
      '</a>' +
    '</div>';
  }

  function buildCardPanel(c){
    const f = c.flow;
    const flowHtml = renderFlowRow1to1(f);
    if(c.type === 'num_fail' || c.type === 'num_quiet'){
      const sipBtn = c.sip
        ? '<button type="button" class="crit-sip-btn" data-sip-toggle aria-expanded="false"><span>SIP</span><svg class="ic"><use href="#s-chev"/></svg></button>'
        : '<span class="crit-row-kind">Системный</span>';
      const sipPanel = c.sip
        ? '<div class="crit-sip-panel" data-sip-panel>' +
            '<dl class="crit-sip-grid">' +
              '<div class="crit-sip-f"><dt>SIP-сервер</dt><dd>' + c.sip.host + ':' + c.sip.port + '</dd></div>' +
              '<div class="crit-sip-f"><dt>Логин</dt><dd>' + c.sip.login + '</dd></div>' +
              '<div class="crit-sip-f"><dt>Транспорт</dt><dd>' + c.sip.tr + '</dd></div>' +
              '<div class="crit-sip-f"><dt>Авторизация</dt><dd>' + c.sip.auth + '</dd></div>' +
            '</dl>' +
            '<div class="crit-sip-foot">' +
              '<span>Данные вашего подключённого SIP</span>' +
              '<button type="button" class="crit-sip-copy" data-sip-copy="' + c.sip.host + ':' + c.sip.port + ' · ' + c.sip.login + '">Скопировать</button>' +
            '</div>' +
          '</div>'
        : '';
      return '<div class="crit-rows">' +
        '<div class="crit-row is-click">' +
          '<a href="fixly-flows.html#flow-' + f.id + '" class="crit-row-link" data-flow-page="' + f.id + '" data-flow-name="' + f.name.replace(/"/g, '&quot;') + '" title="Перейти на страницу потока">' +
            '<span class="src-2d is-bad"><svg class="ic"><use href="#i-phone"/></svg></span>' +
            '<div class="c-flow-txt">' +
              '<span class="crit-phone-val">' + c.phone + '</span>' +
              '<span class="crit-row-sub is-bad">' + c.status + '</span>' +
            '</div>' +
          '</a>' +
          sipBtn +
          '<a href="fixly-flows.html#flow-' + f.id + '" data-flow-page="' + f.id + '" data-flow-name="' + f.name.replace(/"/g, '&quot;') + '" aria-label="Открыть поток"><svg class="ic ic-xs crit-flow-go"><use href="#i-arrow"/></svg></a>' +
        '</div>' +
        sipPanel +
        flowHtml +
      '</div>';
    }
    if(c.type === 'geo_stop'){
      return '<div class="crit-rows">' +
        '<div class="crit-row">' +
          '<span class="src-2d is-bad"><svg class="ic"><use href="#i-pin"/></svg></span>' +
          '<div class="c-flow-txt">' +
            '<span class="crit-phone-val" style="font-size:14.5px">' + c.geo + '</span>' +
            '<span class="crit-row-sub">' + c.status + '</span>' +
          '</div>' +
        '</div>' +
        flowHtml +
      '</div>';
    }
    return '<div class="crit-rows">' +
      '<div class="crit-row">' +
        '<span class="src-2d is-bad"><svg class="ic"><use href="#i-store"/></svg></span>' +
        '<div class="c-flow-txt">' +
          '<span class="crit-code-val">' + c.account + '</span>' +
          '<span class="crit-row-sub is-bad">' + c.status + '</span>' +
        '</div>' +
      '</div>' +
      flowHtml +
    '</div>';
  }

  function calcRel(idx, active, n){
    if(n <= 1) return 0;
    let d = (idx - active + n) % n;
    if(d > Math.floor(n / 2)) d -= n;
    return d;
  }

  function syncDeckPositions(focusFront){
    const n = deckQueue.length;
    if(n === 0) return;
    activeDeckIdx = ((activeDeckIdx % n) + n) % n;
    const cards = Array.from(critDeck.querySelectorAll('.crit-card:not(.is-leaving):not(.is-leaving-down)'));
    cards.forEach(card => {
      const idx = deckQueue.indexOf(card.dataset.cid);
      const rel = idx === -1 ? 99 : calcRel(idx, activeDeckIdx, n);
      const attr = Math.abs(rel) <= 2 ? String(rel) : 'hidden';
      const isFront = rel === 0;
      card.setAttribute('data-rel', attr);
      if(isFront) card.removeAttribute('aria-hidden');
      else card.setAttribute('aria-hidden', 'true');
      const title = card.querySelector('.crit-title');
      if(title){
        if(isFront) title.id = 'critActiveTitle';
        else if(title.id === 'critActiveTitle') title.removeAttribute('id');
      }
      card.querySelectorAll('button,a').forEach(ctrl => {
        if(isFront) ctrl.removeAttribute('tabindex');
        else ctrl.setAttribute('tabindex', '-1');
      });
      if(!isFront){
        const sp = card.querySelector('[data-sip-panel]');
        if(sp){
          sp.classList.remove('is-open');
          const sb = card.querySelector('[data-sip-toggle]');
          if(sb) sb.setAttribute('aria-expanded', 'false');
        }
        const sw = card.querySelector('[data-snooze-wrap]');
        if(sw){
          sw.classList.remove('is-open');
          const tb = sw.querySelector('[data-snooze-toggle]');
          if(tb) tb.setAttribute('aria-expanded', 'false');
        }
      }
    });
    if(critPrevBtn) critPrevBtn.hidden = n < 2;
    if(critNextBtn) critNextBtn.hidden = n < 2;
    if(critHint){
      critHint.textContent = n > 1
        ? 'Нажмите на фон, чтобы отложить на завтра · листайте влево и вправо'
        : 'Нажмите на фон, чтобы отложить эту проблему на завтра';
    }
    if(focusFront && critDlg.open){
      const auto = critDeck.querySelector('.crit-card[data-rel="0"] .crit-primary');
      if(auto) requestAnimationFrame(() => { try{ auto.focus(); }catch(e){} });
    }
  }

  function renderCritDeck(){
    if(!deckQueue.length){
      closeCritModal('done');
      return;
    }
    activeDeckIdx = ((activeDeckIdx % deckQueue.length) + deckQueue.length) % deckQueue.length;
    critDeck.innerHTML = deckQueue.map((id, idx) => {
      const c = crits.find(x => x.id === id);
      if(!c) return '';
      const isFront = idx === activeDeckIdx;
      const headTag = isFront ? 'h1' : 'h2';
      const headId = isFront ? ' id="critActiveTitle"' : '';
      const imgSrc = (typeof IMG !== 'undefined' && IMG[c.img]) ? IMG[c.img] : '';
      const btnIcon = c.cta.icon ? '<svg class="ic ic-s"><use href="' + c.cta.icon + '"/></svg>' : '';

      return '<article class="crit-card" data-cid="' + c.id + '" data-rel="0">' +
        '<button type="button" class="crit-close" data-crit-close aria-label="Закрыть окно"><svg viewBox="0 0 24 24"><use href="#x1"/></svg></button>' +
        '<span class="crit-art"><img src="' + imgSrc + '" alt=""></span>' +
        '<' + headTag + ' class="crit-title"' + headId + '>' + c.title + '</' + headTag + '>' +
        '<p class="crit-sub">' + c.sub + '</p>' +
        buildCardPanel(c) +
        '<div class="crit-cta-col">' +
          '<button type="button" class="crit-primary" data-crit-act="' + c.cta.kind + '"' + (isFront ? ' autofocus' : '') + '>' +
            btnIcon + '<span>' + c.cta.label + '</span>' +
          '</button>' +
          '<div class="crit-snooze-wrap" data-snooze-wrap>' +
            '<button type="button" class="crit-snooze-btn" data-snooze-toggle aria-haspopup="menu" aria-expanded="false">' +
              '<span>Напомнить позже</span><svg class="ic"><use href="#s-chev"/></svg>' +
            '</button>' +
            '<div class="crit-snooze-menu" role="menu">' +
              '<button type="button" class="crit-snooze-opt" role="menuitem" data-snooze="tomorrow"><b>Напомнить завтра</b><small>Появится завтра утром</small></button>' +
              '<button type="button" class="crit-snooze-opt" role="menuitem" data-snooze="3days"><b>Напомнить через 3 дня</b><small>Вернёмся к проблеме позже</small></button>' +
              '<div class="crit-snooze-sep"></div>' +
              '<button type="button" class="crit-snooze-opt is-mute" role="menuitem" data-snooze="mute"><b>Не напоминать</b><small>Заглушить эту проблему</small></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
    syncDeckPositions(true);
  }

  function stepDeck(delta){
    if(deckBusy || deckQueue.length < 2) return;
    activeDeckIdx = (activeDeckIdx + delta + deckQueue.length) % deckQueue.length;
    syncDeckPositions(true);
  }

  function removeActiveCard(cardEl, leaveClass){
    if(deckBusy || !cardEl) return;
    deckBusy = true;
    const cid = cardEl.dataset.cid;
    const sw = cardEl.querySelector('[data-snooze-wrap]');
    if(sw) sw.classList.remove('is-open');

    cardEl.classList.add(leaveClass || 'is-leaving');

    const idx = deckQueue.indexOf(cid);
    if(idx !== -1) deckQueue.splice(idx, 1);
    if(deckQueue.length){
      activeDeckIdx = idx % deckQueue.length;
      syncDeckPositions(false);
    }

    setTimeout(() => {
      if(cardEl.parentNode) cardEl.remove();
      deckBusy = false;
      renderNotifs();
      if(deckQueue.length){
        syncDeckPositions(true);
      } else {
        closeCritModal('deck_done');
      }
    }, 320);
  }

  function snoozeActiveCard(mode){
    const front = critDeck.querySelector('.crit-card[data-rel="0"]');
    if(!front || deckBusy) return;
    const item = crits.find(c => c.id === front.dataset.cid);
    if(!item) return;
    if(mode === 'mute'){
      item.statusState = 'muted';
    } else {
      item.statusState = 'snoozed';
      item.snoozeLabel = mode === 'tomorrow' ? 'Напомнить завтра' : 'Напомнить через 3 дня';
    }
    removeActiveCard(front, 'is-leaving-down');
  }

  function openCritModal(resetAll){
    hideBellToast(false);
    document.querySelectorAll('.hw.on').forEach(x => x.classList.remove('on'));
    if(resetAll){
      resetData('critical');
    } else {
      deckQueue = activeBellCrits().map(c => c.id);
      if(!deckQueue.length){
        resetData('critical');
      }
    }
    activeDeckIdx = 0;
    deckBusy = false;
    renderCritDeck();
    if(!critDlg.open){
      try{ critDlg.showModal(); }catch(e){}
    }
    const auto = critDeck.querySelector('.crit-card[data-rel="0"] .crit-primary');
    if(auto) requestAnimationFrame(() => { try{ auto.focus(); }catch(e){} });
  }

  function closeCritModal(reason){
    if(critDlg.open) critDlg.close(reason || '');
  }

  critDlg.addEventListener('close', () => {
    const val = critDlg.returnValue;
    critDlg.returnValue = '';
    deckBusy = false;
    renderNotifs();
    const rem = activeBellCrits().length;
    if(val === 'deck_done'){
      if(rem > 0){
        setTimeout(() => showBellToast({
          id:'n-crit-pin', ephemeral:true, cat:'important', catLabel:'Важное', tone:'bad', icon:'#i-alert', img:'notifCrit', time:'сейчас',
          title:'Отложенные проблемы сохранены в колокольчике (' + rem + ')',
          desc:'Вернуться к ним можно в любой момент по кнопке «Разобрать» в карточке критического события.',
          plain:'Отложенные критические проблемы сохранены в колокольчике.',
          actLabel:'Открыть колокольчик', actHref:'#'
        }), 320);
      } else {
        setTimeout(() => showBellToast({
          id:'n-crit-clear', ephemeral:true, cat:'important', catLabel:'Готово', tone:'ok', icon:'#i-check', img:'notifLead', time:'сейчас',
          title:'Все критические события разобраны',
          desc:'Проблем по номерам, гео и интеграциям не осталось. Обычные события продолжат приходить сюда.',
          plain:'Все критические события разобраны.',
          actLabel:'Все события', actHref:'#'
        }), 320);
      }
    } else if(pendingToast){
      const next = pendingToast; pendingToast = null;
      setTimeout(() => showBellToast(next), 420);
    }
  });

  if(critPrevBtn) critPrevBtn.addEventListener('click', e => { e.stopPropagation(); stepDeck(-1); });
  if(critNextBtn) critNextBtn.addEventListener('click', e => { e.stopPropagation(); stepDeck(1); });

  // Скролл колесом / трекпадом и клавиши Left/Right для перелистывания карточек влево и вправо
  critDlg.addEventListener('wheel', e => {
    if(!critDlg.open || deckQueue.length < 2) return;
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if(Math.abs(dx) < 18) return;
    e.preventDefault();
    const now = Date.now();
    if(now - wheelLock < 360) return;
    wheelLock = now;
    stepDeck(dx > 0 ? 1 : -1);
  }, { passive:false });

  critDlg.addEventListener('keydown', e => {
    if(!critDlg.open) return;
    if(e.key === 'ArrowRight'){ e.preventDefault(); stepDeck(1); }
    else if(e.key === 'ArrowLeft'){ e.preventDefault(); stepDeck(-1); }
  });

  // Свайп влево/вправо по стопке + клик по пустой области фона = «Напомнить позже -> Напомнить завтра»
  let bgPressOutside = false;
  critDlg.addEventListener('pointerdown', e => {
    const insideInteractive = !!(e.target.closest('.crit-card') || e.target.closest('.crit-nav-btn') || e.target.closest('.crit-greet'));
    bgPressOutside = !insideInteractive;
    if(e.target.closest('.crit-deck')){
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    } else {
      dragStartX = null;
      dragStartY = null;
    }
  });

  critDlg.addEventListener('pointerup', e => {
    if(dragStartX !== null){
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      dragStartX = null;
      dragStartY = null;
      if(Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25){
        stepDeck(dx < 0 ? 1 : -1);
        return;
      }
    }
    const insideInteractive = !!(e.target.closest('.crit-card') || e.target.closest('.crit-nav-btn') || e.target.closest('.crit-greet'));
    if(bgPressOutside && !insideInteractive){
      const openMenu = critDeck.querySelector('[data-snooze-wrap].is-open');
      if(openMenu){
        openMenu.classList.remove('is-open');
        const tb = openMenu.querySelector('[data-snooze-toggle]');
        if(tb) tb.setAttribute('aria-expanded', 'false');
        return;
      }
      snoozeActiveCard('tomorrow');
    }
    bgPressOutside = false;
  });

  critDeck.addEventListener('click', e => {
    const snoozeToggle = e.target.closest('[data-snooze-toggle]');
    if(snoozeToggle){
      e.stopPropagation();
      const wrap = snoozeToggle.closest('[data-snooze-wrap]');
      const open = wrap.classList.toggle('is-open');
      snoozeToggle.setAttribute('aria-expanded', String(open));
      return;
    }

    const snoozeOpt = e.target.closest('[data-snooze]');
    if(snoozeOpt){
      e.stopPropagation();
      snoozeActiveCard(snoozeOpt.dataset.snooze);
      return;
    }

    critDeck.querySelectorAll('[data-snooze-wrap].is-open').forEach(w => {
      if(!w.contains(e.target)){
        w.classList.remove('is-open');
        const btn = w.querySelector('[data-snooze-toggle]');
        if(btn) btn.setAttribute('aria-expanded', 'false');
      }
    });

    if(e.target.closest('[data-crit-close]')){
      closeCritModal('close');
      return;
    }

    // Клик по выглядывающей справа или слева карточке прокручивает стопку к ней
    const peek = e.target.closest('.crit-card[data-rel="1"], .crit-card[data-rel="-1"]');
    if(peek){
      stepDeck(peek.getAttribute('data-rel') === '1' ? 1 : -1);
      return;
    }

    const sipToggle = e.target.closest('[data-sip-toggle]');
    if(sipToggle){
      e.preventDefault();
      e.stopPropagation();
      const card = sipToggle.closest('.crit-card');
      const panel = card && card.querySelector('[data-sip-panel]');
      if(panel){
        const open = panel.classList.toggle('is-open');
        sipToggle.setAttribute('aria-expanded', String(open));
      }
      return;
    }

    const sipCopy = e.target.closest('[data-sip-copy]');
    if(sipCopy){
      e.preventDefault();
      e.stopPropagation();
      try{ navigator.clipboard.writeText(sipCopy.dataset.sipCopy); }catch(err){}
      const prev = sipCopy.textContent;
      sipCopy.textContent = 'Скопировано';
      setTimeout(() => { sipCopy.textContent = prev; }, 1400);
      return;
    }

    const flowLink = e.target.closest('[data-flow-page]');
    if(flowLink){
      e.preventDefault();
      e.stopPropagation();
      showStubToast('Заглушка: откроется страница потока #' + flowLink.dataset.flowPage + ' «' + flowLink.dataset.flowName + '»');
      return;
    }

    const act = e.target.closest('[data-crit-act]');
    if(!act || deckBusy) return;
    const card = act.closest('.crit-card');
    const item = crits.find(c => c.id === card.dataset.cid);
    if(!item) return;
    const kind = act.dataset.critAct;

    if(kind === 'flow_tools'){
      const fl = item.flow;
      showStubToast('Заглушка: откроется раздел «Инструменты» потока #' + fl.id + ' «' + fl.name + '»');
      return;
    }
    if(kind === 'flow_page'){
      const fl = item.flow;
      showStubToast('Заглушка: откроется страница потока #' + fl.id + ' «' + fl.name + '»');
      return;
    }

    const finishWithGreen = (msg, delay) => {
      item.statusState = 'resolved';
      card.classList.add('is-resolved');
      const chip = card.querySelector('.crit-status-chip');
      if(chip){ chip.classList.add('is-ok'); chip.innerHTML = '<i></i>Готово'; }
      const col = card.querySelector('.crit-cta-col');
      if(col){
        col.innerHTML = '<div class="crit-resolved-bar"><svg class="ic ic-s"><use href="#i-check"/></svg><span>' + msg + '</span></div>';
      }
      setTimeout(() => removeActiveCard(card, 'is-leaving'), delay || 700);
    };

    act.disabled = true;
    finishWithGreen(item.resolvedText, 600);
  });

  /* ---- Интеграция с состояниями прототипа ---- */
  function syncState(id){
    clearTimeout(entryToastTimer);
    pendingToast = null;
    if(id === 'critical'){
      resetData('critical');
      setTimeout(() => openCritModal(true), 120);
      return;
    }
    closeCritModal('');
    hideBellToast(false);
    if(id === 'moderation'){
      resetData('moderation');
      return;
    }
    if(id === 'fresh' || id === 'chosen' || id === 'tour' || id === 'loading'){
      if(id === 'fresh' || id === 'chosen'){
        isModerationFeed = false;
        crits = [];
        deckQueue = [];
        notifs = [];
        renderNotifs();
      } else {
        resetData('ok');
      }
      return;
    }
    resetData('ok');
  }

  resetData(qsState === 'moderation' ? 'moderation' : 'ok');

  window.fxOpenCritModal = () => openCritModal(true);
  window.fxTriggerBellToast = () => {
    closeCritModal('');
    bellWrap.classList.remove('on');
    bellBtn.setAttribute('aria-expanded', 'false');
    showBellToast();
  };
  return {
    syncState, openCritModal, showBellToast, hideBellToast, renderNotifs, activateEvent,
    isSecurityConfigured: () => securityConfigured,
    setSecurityConfigured(configured) {
      securityConfigured = configured;
      try { sessionStorage.setItem(securitySetupKey, configured ? '1' : '0'); } catch(e) {}

    },
    getEvents: () => window.fxEventItems || [],
    markAllRead: () => { notifs.forEach(n => { n.unread = false; }); criticalRead = true; renderNotifs(); },
    markRead: id => { if(id === 'critical-summary'){ criticalRead = true; renderNotifs(); return; } const item = notifs.find(n => n.id === id); if(item && item.unread){ item.unread = false; renderNotifs(); } }
  };
})();

