/* Public browsing pages only. Never reload automatically or clear customer storage. */
(() => {
  'use strict';
  const script = document.currentScript;
  if (!script || !window.isSecureContext) return;
  const root = new URL('../', script.src);
  // This copy is exclusive to the canonical TEST site, never preview or production.
  if (root.origin !== 'https://vishwakarma-enterprises-test.netlify.app' || root.pathname !== '/') return;
  const version = script.dataset.release;
  const validVersion = value => typeof value === 'string' && /^[0-9]{4}\.[0-9]{2}\.[0-9]{2}-test-[a-z0-9][a-z0-9.-]{0,34}$/.test(value);
  const safePage = () => location.origin === root.origin && [root.pathname, root.pathname+'index.html', root.pathname+'products.html', root.pathname+'products'].includes(location.pathname);
  if (!safePage() || !validVersion(version)) return;
  const ids = ['ve-release-info','ve-release-version','ve-release-refresh','ve-release-status','ve-release-notice','ve-release-title','ve-release-message','ve-release-apply','ve-release-dismiss'];
  const nodes = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
  if (ids.some(id => !nodes[id])) return;
  const [info,label,refresh,status,notice,title,message,apply,dismiss] = ids.map(id=>nodes[id]);
  const messages = {
    hi: { version:'TEST वेबसाइट संस्करण', refresh:'नवीनतम खोलें', available:'नया अपडेट उपलब्ध है', message:'नया संस्करण खोलने से खोज और फ़िल्टर रीसेट हो सकते हैं। आपकी पर्ची सुरक्षित रहेगी।', update:'अभी अपडेट करें', later:'बाद में', ready:'नया संस्करण उपलब्ध है।', checking:'नवीनतम संस्करण जाँच रहे हैं…', error:'अभी अपडेट नहीं हो सका। इंटरनेट जाँचकर फिर कोशिश करें।', offline:'इंटरनेट से जुड़कर अपडेट करें।' },
    en: { version:'TEST website version', refresh:'Open latest version', available:'New update available', message:'Opening the new version may reset search and filters. Your saved cart will be kept.', update:'Update now', later:'Later', ready:'A different release is available.', checking:'Checking the latest version…', error:'Could not update right now. Check your connection and try again.', offline:'Connect to the internet to update.' }
  };
  const copy = () => messages[document.documentElement.lang === 'en' ? 'en' : 'hi'];
  let latest = version, dismissed = '', state = '', pending = null, checking = false, lastCheck = -Infinity, sequence = 0;
  const online = () => navigator.onLine !== false;
  function render() {
    const c=copy(), changed=latest !== version;
    info.hidden=false;
    label.textContent=c.version+' '+version;
    refresh.textContent=c.refresh;
    title.textContent=c.available;
    message.textContent=c.message;
    apply.textContent=c.update;
    dismiss.textContent=c.later;
    refresh.disabled=apply.disabled=checking || !online() || !safePage();
    notice.hidden=!changed || latest===dismissed || !online() || !safePage();
    status.textContent=c[!online()?'offline':state || (changed?'ready':'')] || '';
  }
  // Read only the release marker for this exact origin and deployment scope.
  // A unique query and no-store bypass the browser's HTTP cache and existing worker.
  function requestRelease() {
    if(pending)return pending;
    const url=new URL('app-release.json',root);
    url.searchParams.set('check',String(Date.now())+'-'+(++sequence));
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),8000);
    pending=Promise.resolve().then(async()=>{
      try {
        const response=await fetch(url,{cache:'no-store',credentials:'same-origin',redirect:'error',signal:controller.signal});
        if(!response.ok)return null;
        const payload=await response.json();
        return validVersion(payload?.version)?payload.version:null;
      } catch { return null; }
      finally {clearTimeout(timer);pending=null;}
    });
    return pending;
  }
  async function checkRelease() {
    render();
    if(!safePage() || !online() || document.visibilityState==='hidden' || Date.now()-lastCheck<30000 || checking)return;
    lastCheck=Date.now();
    const next=await requestRelease();
    if(next && safePage()) {latest=next;state='';render();}
  }
  async function openLatest() {
    if(checking || !online() || !safePage())return;
    checking=true;state='checking';render();
    const next=await requestRelease();
    if(!next || !online() || !safePage()) {checking=false;state='error';render();return;}
    latest=next;
    // User-initiated only. Keep path, existing parameters and hash; bypass cached navigation.
    // Never navigate checkout, product detail, complaint, tracking or other pages.
    const url=new URL(location.href);
    url.searchParams.set('ve_refresh',String(Date.now())+'-'+(++sequence));
    try { location.replace(url.href); }
    catch { checking=false;state='error';render(); }
  }
  refresh.addEventListener('click',openLatest);
  apply.addEventListener('click',openLatest);
  dismiss.addEventListener('click',()=>{dismissed=latest;render();refresh.focus({preventScroll:true});});
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  document.addEventListener('visibilitychange',checkRelease);
  document.addEventListener('languageChanged',render);
  window.addEventListener('focus',checkRelease);
  window.addEventListener('pageshow',checkRelease);
  window.addEventListener('online',()=>{lastCheck=-Infinity;checkRelease();});
  window.addEventListener('offline',render);
  render();
  checkRelease();
})();
