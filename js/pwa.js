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
  let installAllowed = false, promptEvent = null, installBusy = false, installedThisVisit = false, registration, updateAt = 0;
  const messages = {
    hi: { primary:'ऐप इंस्टॉल करें', guide:'होम स्क्रीन पर जोड़ें', close:'बंद करें', footer:'ऐप इंस्टॉल करें', android:'Android: Chrome के ⋮ मेनू में “Install app” या “Add to Home screen” चुनें।', ios:'iPhone: Safari में Share बटन दबाएँ और “Add to Home Screen” चुनें।', desktop:'कंप्यूटर: Chrome या Edge के एड्रेस बार या मेनू में Install App का विकल्प देखें।', offline:'नए दाम और ऑर्डर के लिए इंटरनेट चाहिए।', retry:'इंस्टॉल नहीं हुआ। आप बाद में कोशिश कर सकते हैं।', test:'यह केवल परीक्षण वाला ऐप है।', busy:'इंस्टॉल हो रहा है…' },
    en: { primary:'Install app', guide:'Add to home screen', close:'Close', footer:'Install our app', android:'Android: open Chrome’s ⋮ menu and choose “Install app” or “Add to Home screen”.', ios:'iPhone: tap Share in Safari and choose “Add to Home Screen”.', desktop:'Computer: look for Install app in Chrome or Edge’s address bar or menu.', offline:'Latest prices and orders require internet.', retry:'Not installed. You can try again later.', test:'This is a test-preview app only.', busy:'Installing…' }
  };
  const copy = () => messages[document.documentElement.lang === 'en' ? 'en' : 'hi'];
  const ui = {};
  let footerLink;
  const shown = () => installAllowed && !installed() && !installedThisVisit;
  function fill() {
    if (footerLink) { footerLink.hidden = !shown(); footerLink.style.display=shown()?'':'none'; footerLink.textContent = copy().footer; }
    if (!card || !ui.primary) return;
    card.hidden = !shown();
    for (const key of ['close','android','ios','desktop','offline','test']) {
      if (ui[key]) ui[key].textContent = copy()[key];
    }
    ui.primary.textContent = installBusy ? copy().busy : promptEvent ? copy().primary : copy().guide;
    ui.primary.disabled = installBusy;
    ui.primary.setAttribute('aria-expanded', String(!ui.instructions.hidden));
    ui.status.textContent = copy()[ui.status.dataset.message] || '';
  }
  function status(key) { ui.status.dataset.message = key; fill(); }
  function showGuide() {
    ui.instructions.hidden = false;
    status('');
    ui.instructions.focus({preventScroll:true});
  }
  function closeGuide() {
    ui.instructions.hidden=true; status(''); ui.primary.focus({preventScroll:true});
  }
  async function install() {
    if (installBusy || !shown()) return;
    if (!promptEvent) { if (ui.instructions.hidden) showGuide(); else closeGuide(); return; }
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
      if (card) { event.preventDefault(); fill(); card.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}); ui.primary.focus({preventScroll:true}); }
    });
    target.append(footerLink);
  }
  function init() {
    if (card) {
      for (const key of ['primary','close','instructions','android','ios','desktop','offline','status','test']) ui[key] = card.querySelector('[data-app="'+key+'"]');
      if (Object.values(ui).some(node=>!node)) return;
      ui.test.hidden = location.origin === 'https://amitbhai-2152.github.io' && root.pathname === '/Vishwakarma-Enterprises/';
      ui.primary.addEventListener('click', install);
      ui.close.addEventListener('click', closeGuide);
    }
    footer();
    fill();
    import("./product-repository.js?v=phase11a4").then(({getStoreControls})=>getStoreControls()).then(c=>{installAllowed=c.install;fill();}).catch(()=>{installAllowed=false;fill();});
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
