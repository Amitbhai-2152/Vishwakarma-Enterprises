/* Optional installation. Shop normally whether or not the app is installed. */
(() => {
  'use strict';
  const script = document.currentScript;
  if (!script) return;
  const root = new URL('../', script.src);
  if (root.origin !== location.origin || !window.isSecureContext) return;
  const card = document.getElementById('ve-app');
  const standalone = matchMedia('(display-mode: standalone)');
  const installed = () => standalone.matches || navigator.standalone === true;
  let promptEvent = null, installBusy = false, installedThisVisit = false, registration, updateAt = 0;
  const dismissed = () => { try { return sessionStorage.getItem('ve-app-dismissed') === '1'; } catch { return false; } };
  const remember = value => { try { if (value) sessionStorage.setItem('ve-app-dismissed','1'); else sessionStorage.removeItem('ve-app-dismissed'); } catch {} };
  const messages = {
    hi: { label:'विश्वकर्मा ऐप', title:'आपकी दुकान, अब आपके फ़ोन में', desc:'सामान देखें, पर्ची बनाएँ और अपने ऑर्डर की स्थिति जानें — सीधे होम स्क्रीन से।', primary:'ऐप इंस्टॉल करें', guide:'होम स्क्रीन पर जोड़ें', later:'अभी नहीं', footer:'ऐप इंस्टॉल करें', android:'Android: Chrome के ⋮ मेनू में “Install app” या “Add to Home screen” चुनें।', ios:'iPhone: Safari में Share बटन दबाएँ और “Add to Home Screen” चुनें।', desktop:'कंप्यूटर: Chrome या Edge के एड्रेस बार या मेनू में Install App का विकल्प देखें।', note:'इंस्टॉल करना ज़रूरी नहीं। खरीदारी वेबसाइट पर भी कर सकते हैं।', offline:'नए दाम और ऑर्डर के लिए इंटरनेट चाहिए।', retry:'इंस्टॉल नहीं हुआ। आप बाद में कोशिश कर सकते हैं।', ready:'इंस्टॉल करने के लिए अपने ब्राउज़र का विकल्प चुनें।', test:'यह केवल परीक्षण वाला ऐप है।', busy:'इंस्टॉल हो रहा है…' },
    en: { label:'Vishwakarma app', title:'Your hardware shop, one tap away', desc:'Browse products, prepare estimates and track orders right from your home screen.', primary:'Install app', guide:'Add to home screen', later:'Not now', footer:'Install our app', android:'Android: open Chrome’s ⋮ menu and choose “Install app” or “Add to Home screen”.', ios:'iPhone: tap Share in Safari and choose “Add to Home Screen”.', desktop:'Computer: look for Install app in Chrome or Edge’s address bar or menu.', note:'Installation is optional. Keep shopping on the website.', offline:'Latest prices and orders require internet.', retry:'Not installed. You can try again later.', ready:'Use your browser’s installation option.', test:'This is a test-preview app only.', busy:'Installing…' }
  };
  const copy = () => messages[document.documentElement.lang === 'en' ? 'en' : 'hi'];
  const ui = {};
  let footerLink;
  const shown = () => !installed() && !installedThisVisit;
  function fill() {
    if (footerLink) { footerLink.hidden = !shown(); footerLink.style.display=shown()?'':'none'; footerLink.textContent = copy().footer; }
    if (!card || !ui.primary) return;
    card.hidden = !shown() || dismissed();
    for (const key of ['label','title','desc','later','android','ios','desktop','note','offline','test']) {
      if (ui[key]) ui[key].textContent = copy()[key];
    }
    ui.primary.textContent = installBusy ? copy().busy : promptEvent ? copy().primary : copy().guide;
    ui.primary.disabled = installBusy;
    ui.primary.setAttribute('aria-expanded', String(!ui.instructions.hidden));
    if (ui.status.dataset.message) ui.status.textContent = copy()[ui.status.dataset.message] || '';
  }
  function status(key) { ui.status.dataset.message = key; fill(); }
  function showGuide() {
    ui.instructions.hidden = false;
    status('ready');
    ui.instructions.focus({preventScroll:true});
  }
  async function install() {
    if (installBusy || !shown()) return;
    if (!promptEvent) { showGuide(); return; }
    // The browser prompt is called only from an explicit customer click.
    const event = promptEvent;
    promptEvent = null; installBusy = true; fill();
    try {
      await event.prompt();
      const result = await event.userChoice;
      if (result?.outcome === 'accepted') { installedThisVisit = true; }
      else { status('retry'); }
    } catch { showGuide(); }
    finally { installBusy = false; fill(); }
  }
  function footer() {
    const target = document.querySelector('.footer-grid [data-i18n="footerQuickLinks"]')?.parentElement;
    if (!target) return;
    footerLink = document.createElement('a'); footerLink.href = new URL('index.html#ve-app', root).href;
    footerLink.addEventListener('click', event => {
      remember(false);
      if (card) { event.preventDefault(); fill(); card.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}); ui.primary.focus({preventScroll:true}); }
    });
    target.append(footerLink);
  }
  function init() {
    if (card) {
      for (const key of ['label','title','desc','primary','later','instructions','android','ios','desktop','note','offline','status','test']) ui[key] = card.querySelector('[data-app="'+key+'"]');
      if (Object.values(ui).some(node=>!node)) return;
      ui.test.hidden = location.origin === 'https://amitbhai-2152.github.io' && root.pathname === '/Vishwakarma-Enterprises/';
      ui.primary.addEventListener('click', install);
      ui.later.addEventListener('click', () => { remember(true); card.hidden=true; const next=card.nextElementSibling; if(next){next.tabIndex=-1;next.focus({preventScroll:true});} });
      if (location.hash === '#ve-app') remember(false);
    }
    footer();
    fill();
    new MutationObserver(fill).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  }
  window.addEventListener('beforeinstallprompt', event => {
    // Suppress automatic promotion, not the user's explicit browser install menu.
    event.preventDefault(); promptEvent=event;
    if (card && ui.primary) fill();
  });
  window.addEventListener('appinstalled', () => { promptEvent=null; installedThisVisit=true; if (!card || ui.primary) fill(); });
  standalone.addEventListener?.('change', () => { if (!card || ui.primary) fill(); });
  if (document.readyState!=='complete') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();

  // Never force a reload, including while a customer is filling an estimate.
  // Assets and live catalogue are revalidated over the network on navigation.
  async function checkUpdate() {
    if (!registration || navigator.onLine===false || document.visibilityState==='hidden' || Date.now()-updateAt<60000) return;
    updateAt=Date.now();
    try { await registration.update(); } catch {} // Offline or temporarily unreachable.
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(new URL('service-worker.js',root),{scope:root.pathname,updateViaCache:'none'})
      .then(reg=>{registration=reg; checkUpdate();}).catch(()=>{});
    document.addEventListener('visibilitychange',checkUpdate);
    window.addEventListener('focus',checkUpdate);
    window.addEventListener('online',checkUpdate);
  }
})();
