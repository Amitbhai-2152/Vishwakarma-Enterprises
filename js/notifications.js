/* Phase 14A: voluntary promotional web push. No sender or billing integration. */
(() => {
  'use strict';
  const script=document.currentScript;
  if(!script || !window.isSecureContext)return;
  const root=new URL('../',script.src);
  // These are reviewed, deployment-specific switches, NOT a provider billing check.
  // Never commit REST API keys; the OneSignal App ID is public.
  const SETTINGS={
    production:{enabled:true,freePlanConfirmed:true,privacyReviewed:true,appId:'2bf9dc55-536d-4750-af42-7d2c1adca286'},
    test:{enabled:false,freePlanConfirmed:false,privacyReviewed:false,appId:''}
  };
  const environment=()=>{
    if(root.origin!==location.origin)return '';
    if(root.origin==='https://amitbhai-2152.github.io' && root.pathname==='/Vishwakarma-Enterprises/' &&
       [root.pathname,root.pathname+'index.html'].includes(location.pathname))return 'production';
    if(root.origin==='https://vishwakarma-enterprises-test.netlify.app' && root.pathname==='/' &&
       ['/','/index.html'].includes(location.pathname))return 'test';
    return '';
  };
  const env=environment(), config=SETTINGS[env];
  const validId=id=>typeof id==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) && id!=='00000000-0000-0000-0000-000000000000';
  if(!config || config.enabled!==true || config.freePlanConfirmed!==true || config.privacyReviewed!==true ||
     !validId(config.appId) || config.appId.toLowerCase()===SETTINGS[env==='production'?'test':'production'].appId.toLowerCase())return;
  const section=document.getElementById('ve-push-settings');
  if(!section)return;
  const keys=['title','desc','provider','policy','connect','allow','stop','status','test'];
  const ui=Object.fromEntries(keys.map(key=>[key,section.querySelector('[data-push="'+key+'"]')]));
  if(Object.values(ui).some(x=>!x))return;
  const copy={
    hi:{title:'ऑफ़र की सूचना पाएँ',desc:'नई सामग्री, ऑफ़र और दुकान के समाचार के लिए स्वैच्छिक सूचनाएँ। खरीदारी के लिए ज़रूरी नहीं।',provider:'सूचनाएँ जोड़ने पर OneSignal आपके ब्राउज़र और डिवाइस से जुड़ी जानकारी संसाधित करेगा। हम आपका नाम, फ़ोन या ऑर्डर विवरण नहीं भेजते।',policy:'OneSignal की गोपनीयता नीति',connect:'सूचना सेवा जोड़ें / प्रबंधित करें',allow:'सूचनाएँ चालू करें',stop:'सूचनाएँ बंद करें',test:'केवल परीक्षण — असली ग्राहकों को संदेश नहीं।',loading:'सूचना सेवा जोड़ रहे हैं…',ready:'चालू करने के लिए बटन दबाएँ और ब्राउज़र की अनुमति दें।',active:'इस ब्राउज़र पर सूचनाएँ चालू हैं।',inactive:'सूचनाएँ अभी चालू नहीं हैं।',stopped:'इस ब्राउज़र पर सूचनाएँ बंद हैं।',blocked:'ब्राउज़र सेटिंग में सूचनाएँ बंद हैं।',unsupported:'इस ब्राउज़र में वेब सूचनाएँ उपलब्ध नहीं हैं।',offline:'इंटरनेट से जुड़कर फिर कोशिश करें।',saving:'सेटिंग बदल रहे हैं…',error:'सेवा पूरी नहीं हुई। फिर कोशिश करने के लिए पेज दोबारा खोलें; सूचनाएँ रोकने के लिए ब्राउज़र सेटिंग का उपयोग करें।'},
    en:{title:'Get shop updates',desc:'Optional alerts for new products, offers and shop news. Not required for shopping.',provider:'Connecting uses OneSignal to process browser and device information. We do not send your name, phone or order details.',policy:'OneSignal privacy policy',connect:'Connect / manage notifications',allow:'Enable notifications',stop:'Turn off notifications',test:'TEST only — no real customer messages.',loading:'Connecting notification service…',ready:'Tap enable and allow your browser notification permission.',active:'Notifications are enabled on this browser.',inactive:'Notifications are not enabled yet.',stopped:'Notifications are turned off on this browser.',blocked:'Notifications are blocked in browser settings.',unsupported:'Web notifications are not available in this browser.',offline:'Connect to the internet and try again.',saving:'Updating preferences…',error:'Could not complete the change. Reopen this page to retry; use browser settings to stop notifications.'}
  };
  const text=()=>copy[document.documentElement.lang==='en'?'en':'hi'];
  const supported=()=>!!(window.Notification && window.PushManager && navigator.serviceWorker);
  const online=()=>navigator.onLine!==false;
  let SDK=null, starting=false, attempted=false, busy=false, state='', consent=false, broken=false;
  const active=()=>!!(SDK?.Notifications?.permission && SDK?.User?.PushSubscription?.optedIn && SDK?.User?.PushSubscription?.id);
  function render(){
    if(environment()!==env){section.hidden=true;return;}
    const c=text();
    section.hidden=false;
    for(const key of ['title','desc','provider','policy','connect','allow','stop','test'])ui[key].textContent=c[key];
    ui.test.hidden=env!=='test';
    ui.connect.hidden=!!SDK;
    ui.allow.hidden=ui.stop.hidden=!SDK;
    ui.connect.disabled=attempted || !online() || !supported();
    ui.allow.disabled=busy || broken || !online() || active() || window.Notification?.permission==='denied';
    ui.stop.disabled=busy || broken || !online();
    const key=!supported()?'unsupported':!online()?'offline':starting?'loading':busy?'saving':
      broken?'error':window.Notification?.permission==='denied'?'blocked':
      active()?'active':state==='stopped'?'stopped':SDK?(state||'ready'):state;
    ui.status.textContent=c[key]||'';
  }
  function connect(){
    if(attempted || !online() || !supported() || environment()!==env)return;
    attempted=true;starting=true;render();
    // A distinct user action precedes any third-party request. No automatic SDK load.
    if(window.OneSignalDeferred){starting=false;broken=true;render();return;}
    let expired=false;
    const timer=setTimeout(()=>{expired=true;starting=false;broken=true;render();},15000);
    const fail=()=>{expired=true;clearTimeout(timer);starting=false;broken=true;render();};
    window.OneSignalDeferred=[];
    window.OneSignalDeferred.push(async sdk=>{
      if(expired || environment()!==env)return;
      try{
        sdk.setConsentRequired(true);
        sdk.setConsentGiven(true);consent=true;
        const scope=root.pathname+'push/onesignal/';
        await sdk.init({
          appId:config.appId,
          serviceWorkerPath:scope.slice(1)+'OneSignalSDKWorker.js',
          serviceWorkerParam:{scope},
          requiresUserPrivacyConsent:true,
          autoResubscribe:false,
          notifyButton:{enable:false},
          welcomeNotification:{disable:true},
          persistNotification:false,
          promptOptions:{slidedown:{prompts:[{type:'push',autoPrompt:false}]}}
        });
        if(expired || environment()!==env)return;
        if(!sdk.Notifications.isPushSupported()){clearTimeout(timer);starting=false;state='unsupported';render();return;}
        SDK=sdk;clearTimeout(timer);starting=false;
        sdk.User.PushSubscription.addEventListener('change',render);
        sdk.Notifications.addEventListener('permissionChange',render);
        render();
      }catch{fail();}
    });
    const tag=document.createElement('script');
    tag.src='https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
    tag.async=true;
    tag.onerror=fail;
    document.head.appendChild(tag);
  }
  async function change(enable){
    if(!SDK || busy || broken || !online() || environment()!==env)return;
    if(enable && (active() || window.Notification?.permission==='denied'))return;
    busy=true;state='';render();
    let timer;
    try{
      if(enable && !consent){SDK.setConsentGiven(true);consent=true;}
      // Call directly in the button's event, while the browser's user activation is available.
      const action=enable?SDK.User.PushSubscription.optIn():SDK.User.PushSubscription.optOut();
      await Promise.race([Promise.resolve(action),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),15000);})]);
      if(!enable && SDK.User.PushSubscription.optedIn===false){
        // Stop SDK data collection after opting out. Existing provider records are not deleted.
        SDK.setConsentGiven(false);consent=false;state='stopped';
      }else if(!enable){throw Error('Unsubscribe not confirmed');}
      else {state='inactive';}
    }catch{broken=true;}
    finally{clearTimeout(timer);busy=false;render();}
  }
  ui.connect.addEventListener('click',connect);
  ui.allow.addEventListener('click',()=>change(true));
  ui.stop.addEventListener('click',()=>change(false));
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  window.addEventListener('online',render);
  window.addEventListener('offline',render);
  window.addEventListener('focus',render);
  render();
})();
