(function initMobileAndManager(){
  const root = document.documentElement;
  const mobBtn = $('mobMenuBtn'), closeBtn = $('sideCloseMob'), back = $('sideBackdrop');
  const sidebar = $('appSidebar'), content = sidebar?.nextElementSibling;
  const mobile = matchMedia('(width < 1280px)');
  const manager = $('sideMgr');
  const managerAnchor = document.createComment('Desktop manager position');
  if(manager) manager.before(managerAnchor);
  const setMobNav = open => {
    open = open && mobile.matches;
    if(sidebar) sidebar.inert = mobile.matches && !open;
    if(content) content.inert = open;
    root.classList.toggle('mob-nav-open', open);
    if(mobBtn) mobBtn.setAttribute('aria-expanded', String(open));
    if(back) back.hidden = !open;
    if(open && closeBtn) closeBtn.focus({preventScroll:true});
    if(!open && mobBtn && document.activeElement && $('appSidebar') && $('appSidebar').contains(document.activeElement)){
      try{ mobBtn.focus({ preventScroll:true }); }catch(e){}
    }
  };
  if(mobBtn) mobBtn.addEventListener('click', () => setMobNav(!root.classList.contains('mob-nav-open')));
  if(closeBtn) closeBtn.addEventListener('click', () => setMobNav(false));
  if(back) back.addEventListener('click', () => setMobNav(false));
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && root.classList.contains('mob-nav-open')) setMobNav(false);
    if(e.key === 'Tab' && root.classList.contains('mob-nav-open')){
      const items = [...sidebar.querySelectorAll('a[href],button:not([disabled])')].filter(el=>el.getClientRects().length && getComputedStyle(el).visibility!=='hidden');
      const first = items[0], last = items[items.length-1];
      if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
    }
  });
  const syncMobileLayout = () => {
    setMobNav(false);
    if(manager){
      if(mobile.matches) sidebar.querySelector('.side-foot').prepend(manager);
      else managerAnchor.after(manager);
    }
    if(sidebar) sidebar.inert = mobile.matches;
  };
  mobile.addEventListener('change', syncMobileLayout);
  syncMobileLayout();

  if(typeof IMG !== 'undefined' && IMG.mgrDmitry){
    ['sh-mgr-av','sh-mgr-av-mini','mgrDlgAv'].forEach(id => { const im = $(id); if(im) im.src = IMG.mgrDmitry; });
  }

  const dlg = $('mgrTicketDlg'), form = $('mgrTicketForm'), msgEl = $('mgrMsg'), topicEl = $('mgrTopic');
  const openMgrDlg = () => {
    setMobNav(false);
    if(dlg && !dlg.open){ try{ dlg.showModal(); }catch(e){} }
    if(msgEl) requestAnimationFrame(() => msgEl.focus());
  };
  ['mgrTicketOpen','mgrTicketOpenMini','navTickets'].forEach(id => {
    const b = $(id);
    if(b) b.addEventListener('click', e => { e.preventDefault(); openMgrDlg(); });
  });
  if($('mgrDlgClose')) $('mgrDlgClose').addEventListener('click', () => dlg && dlg.open && dlg.close('cancel'));
  if(dlg){
    dlg.addEventListener('click', e => { if(e.target === dlg) dlg.close('backdrop'); });
  }
  if(form){
    form.addEventListener('submit', e => {
      e.preventDefault();
      const topic = topicEl ? topicEl.value : 'Обращение';
      if(msgEl) msgEl.value = '';
      if(dlg && dlg.open) dlg.close('sent');
      if(typeof fxAlerts !== 'undefined' && fxAlerts.showBellToast){
        fxAlerts.showBellToast({
          id:'n-ticket-new', ephemeral:true, cat:'tickets', catLabel:'Тикеты', tone:'brand', icon:'#i-chat', img:'notifTicket', time:'сейчас',
          title:'Тикет #5834 отправлен Дмитрию',
          desc:'Тема: «' + topic + '». Обычно менеджер отвечает в течение 15 минут.',
          plain:'Тикет 5834 отправлен менеджеру Дмитрию.',
          actLabel:'Открыть колокольчик', actHref:'#'
        });
      }
    });
  }
})();
