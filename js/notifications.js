/* Phase 15C: voluntary promotional web push. No sender or billing integration. */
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
  // Unified marketing is generated only for the approved live Firebase storefront. Order pages never run this controller.
  const unified=section.dataset.unifiedFcm==='true'&&location.origin==='https://vishwakarma-enterprises.navodaya2152.workers.dev'&&env==='production'&&config.appId==='25d16bf7-106c-49c4-a728-ea011b943504';
  const FCM_RECORD='ve-customer-fid-consent-v1';
  const hasFcmRecord=()=>{try{return localStorage.getItem(FCM_RECORD)!==null;}catch{return true;}};
  let firebasePending=false,firebaseResult='',successShown=false;
  const keys=['title','desc','policy','allow','stop','dismiss','status','test'];
  const ui=Object.fromEntries(keys.map(key=>[key,section.querySelector('[data-push="'+key+'"]')]));
  if(Object.values(ui).some(x=>!x))return;
  const copy={
    hi:{title:'ऑफ़र की सूचना पाएँ',desc:'नए ऑफ़र और सामान की खबरें।',policy:'गोपनीयता नीति',dismiss:'अभी नहीं',allow:'सूचनाएँ चालू करें',stop:'सूचनाएँ बंद करें',test:'केवल परीक्षण — असली ग्राहकों को संदेश नहीं।',loading:'चालू हो रहा है…',ready:'',dismissed:'अनुमति नहीं मिली। जब चाहें सूचनाएँ चालू करें।',permission:'ब्राउज़र में अनुमति दें या रद्द करें।',retry:'सूचनाएँ चालू करने के लिए फिर दबाएँ।',active:'इस ब्राउज़र पर सूचनाएँ चालू हैं।',inactive:'',stopped:'इस ब्राउज़र पर सूचनाएँ बंद हैं।',blocked:'ब्राउज़र में इस साइट की सूचनाएँ बंद हैं। साइट की सेटिंग में सूचनाएँ Allow करें, फिर यहाँ लौटें।',unsupported:'इस ब्राउज़र में वेब सूचनाएँ उपलब्ध नहीं हैं।',offline:'इंटरनेट से जुड़कर फिर कोशिश करें।',saving:'सेटिंग बदल रहे हैं…',error:'सेवा पूरी नहीं हुई। फिर कोशिश करने के लिए पेज दोबारा खोलें; सूचनाएँ रोकने के लिए ब्राउज़र सेटिंग का उपयोग करें।'},
    en:{title:'Get shop updates',desc:'New offers and products.',policy:'Privacy policy',dismiss:'Not now',allow:'Enable notifications',stop:'Turn off notifications',test:'TEST only — no real customer messages.',loading:'Enabling…',ready:'',dismissed:'Permission was dismissed. Enable notifications whenever you want.',permission:'Allow or dismiss the browser permission request.',retry:'Tap enable again to complete notification setup.',active:'Notifications are enabled on this browser.',inactive:'',stopped:'Notifications are turned off on this browser.',blocked:'Notifications are blocked. In your browser site settings, allow notifications for this site, then return here.',unsupported:'Web notifications are not available in this browser.',offline:'Connect to the internet and try again.',saving:'Updating preferences…',error:'Could not complete the change. Reopen this page to retry; use browser settings to stop notifications.'}
  };
  const text=()=>{const en=document.documentElement.lang==='en',c=copy[en?'en':'hi'];return unified?{...c,title:en?'Never miss an offer!':'ऑफ़र की खबर सबसे पहले!',desc:en?'Get new offers and discounts on your phone.':'नए ऑफ़र और छूट की खबर सीधे अपने फोन पर पाएँ।',allow:en?'Enable notifications':'नोटिफिकेशन चालू करें',stop:en?'Turn off these alerts':'ये सूचनाएँ बंद करें',stopped:en?'These alerts are off. To stop all notifications, use your browser settings.':'ये सूचनाएँ बंद हैं। सभी सूचनाएँ बंद करने के लिए ब्राउज़र की सेटिंग बदलें।',active:en?'Notifications enabled.':'सूचनाएँ चालू हैं।',partial:en?'Setup incomplete. Try again later.':'सेटअप अधूरा है। बाद में फिर कोशिश करें।',joining:en?'Enabling notifications…':'सूचनाएँ चालू हो रही हैं…',done:en?'You’re all set!':'सूचनाएँ चालू हो गईं!'}:c;};
  const supported=()=>!!(typeof window.Notification?.requestPermission==='function' && window.PushManager && navigator.serviceWorker);
  const online=()=>navigator.onLine!==false;
  let SDK=null, starting=false, attempted=false, busy=false, state='', consent=false, broken=false;
  const separateMarketing=config.appId==='25d16bf7-106c-49c4-a728-ea011b943504';
  let marketingReady=false,marketingWaiter=null;
  const subscriptionChanged=()=>{marketingWaiter?.();render();};
  const deviceActive=()=>!!(window.Notification?.permission==='granted' && SDK?.Notifications?.permission && SDK?.User?.PushSubscription?.optedIn && SDK?.User?.PushSubscription?.token && SDK?.User?.PushSubscription?.id && !SDK.User.PushSubscription.id.startsWith('local-'));
  const active=()=>deviceActive()&&(!separateMarketing||marketingReady);
  const permission=()=>window.Notification?.permission;
  let popup=false, interacted=false;
  const promptKey=unified?'ve-unified-offer-prompt-v1:'+root.pathname:'ve-push-prompt:'+root.pathname;
  const promptCooldown=7*24*60*60*1000;
  // Only a local display timestamp; no identity or subscription data.
  function rememberPrompt(){try{window.localStorage.setItem(promptKey,String(Date.now()));return true;}catch{return false;}}
  function maybeShowPopup(attempt=0){
    if(interacted || environment()!==env || !supported() || !online() || (unified?(permission()==='denied'||hasFcmRecord()):permission()!=='default'))return;
    if(document.hidden || document.getElementById('ve-intro-overlay')?.hidden===false || document.getElementById('ve-release-notice')?.hidden===false){
      if(attempt<3)setTimeout(()=>maybeShowPopup(attempt+1),4000);
      return;
    }
    try{const last=Number(window.localStorage.getItem(promptKey)||0);if(!Number.isFinite(last)||Date.now()-last<promptCooldown)return;}catch{return;}
    if(!rememberPrompt())return;
    popup=true;render();
  }
  function dismissPopup(){interacted=true;popup=false;rememberPrompt();render();}
  function render(){
    if(environment()!==env){section.hidden=true;return;}
    const c=text();
    section.hidden=false;
    if((active()&&!unified) || permission()==='denied' || state==='dismissed')popup=false;
    const complete=unified&&active()&&firebaseResult==='verified'&&!firebasePending;
    if(complete&&!successShown){successShown=true;section.dataset.success='true';setTimeout(()=>{popup=false;render();},2600);}
    if(unified&&!complete){section.dataset.success='false';successShown=false;}
    section.dataset.popup=String(popup);
    ui.dismiss.hidden=!popup;
    ui.dismiss.disabled=busy || starting || firebasePending;
    if(unified)ui.policy.hidden=popup;
    for(const key of ['title','desc','policy','allow','stop','dismiss','test'])ui[key].textContent=c[key];
    ui.test.hidden=env!=='test';
    ui.allow.hidden=active()&&(!unified||complete);
    // A previously opted-in visitor can stop without having to enable or connect again.
    ui.stop.hidden=(unified&&popup)||permission()!=='granted' || state==='stopped';
    ui.allow.disabled=starting || busy || firebasePending || broken || !online() || !supported() || permission()==='denied';
    ui.stop.disabled=starting || busy || firebasePending || broken || !online() || !supported();
    const key=!supported()?'unsupported':!online()?'offline':starting?'loading':busy?(state==='permission'?'permission':'saving'):
      state==='unsupported'?'unsupported':permission()==='denied'?'blocked':broken?'error':
      active()?'active':state || (permission()==='granted'?'ready':'inactive');
    ui.status.textContent=unified&&permission()==='granted'?(firebasePending||starting||busy?c.joining:complete?c.done:firebaseResult||state==='retry'||broken?c.partial:c[key]):c[key]||'';
  }
  // Start only after explicit Enable and already-granted native browser permission.
  function startUnified(){
    if(!unified||firebasePending||firebaseResult==='verified'||permission()!=='granted'||environment()!==env)return;
    firebasePending=true;firebaseResult='';render();
    Promise.resolve().then(()=>typeof window.veCustomerFcmEnroll==='function'?window.veCustomerFcmEnroll():'incomplete')
      .then(result=>{firebaseResult=result==='verified'?'verified':'incomplete';},()=>{firebaseResult='incomplete';})
      .finally(()=>{firebasePending=false;render();});
  }
  async function enable(){
    if(starting || busy || firebasePending || broken || !online() || !supported() || environment()!==env || (active()&&(!unified||firebaseResult==='verified')) || permission()==='denied')return;
    interacted=true;rememberPrompt();
    // Footer and initial invitation use the same visible card and user gesture.
    // Keep proof progress/security checks on-screen even when launched from below the fold.
    if(unified){popup=true;render();}
    if(permission()!=='granted'){
      busy=true;state='permission';render();
      try{
        // Ask synchronously from the original click, before any SDK download.
        const result=await window.Notification.requestPermission();
        if(result!=='granted' || permission()!=='granted'){state='dismissed';return;}
        state='';
      }catch{state='dismissed';return;}
      finally{busy=false;render();}
    }
    if(environment()!==env || !online() || permission()!=='granted')return;
    if(unified)startUnified();
    if(active())return;
    if(SDK)await change(true);else connect(true);
  }
  function stop(){
    if(starting || busy || firebasePending || broken || !online() || !supported() || environment()!==env || permission()!=='granted')return;
    interacted=true;rememberPrompt();
    if(SDK)change(false);else connect(false);
  }
  function connect(enableRequested){
    if(attempted || !online() || !supported() || environment()!==env || permission()!=='granted'){return;}
    attempted=true;starting=true;render();
    // Only explicit enable or stop after browser permission can load the third-party SDK.
    if(window.OneSignalDeferred){starting=false;broken=true;render();return;}
    let expired=false;
    const timer=setTimeout(()=>{expired=true;starting=false;broken=true;render();},15000);
    const fail=()=>{expired=true;clearTimeout(timer);starting=false;broken=true;render();};
    window.OneSignalDeferred=[];
    window.OneSignalDeferred.push(async sdk=>{
      if(expired || environment()!==env)return;
      if(permission()!=='granted'){fail();return;}
      try{
        // SDK v16 may attempt delayed initialization when consent is granted before init.
        await sdk.setConsentRequired(true);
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
        if(expired || environment()!==env || permission()!=='granted'){fail();return;}
        await sdk.setConsentGiven(true);consent=true;
        if(expired || environment()!==env || permission()!=='granted'){fail();return;}
        if(!sdk.Notifications.isPushSupported()){clearTimeout(timer);starting=false;state='unsupported';broken=true;render();return;}
        SDK=sdk;clearTimeout(timer);starting=false;
        sdk.User.PushSubscription.addEventListener('change',subscriptionChanged);
        sdk.Notifications.addEventListener('permissionChange',subscriptionChanged);
        render();
        if(!enableRequested || !active())await change(enableRequested);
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
    if(enable && (active() || permission()!=='granted'))return;
    busy=true;state='';render();
    let timer, expired=false,cancelDeviceWait=null;
    try{
      const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('timeout'));},15000);});
      const action=async()=>{
        if(enable && !consent){await SDK.setConsentGiven(true);consent=true;}
        if(expired || environment()!==env || permission()!=='granted')throw Error('Subscription authorization changed');
        const subscription=SDK.User.PushSubscription;
        if(!enable){if(separateMarketing){await SDK.User.removeTag('ve_marketing');marketingReady=false;}await subscription.optOut();return;}
        // Already-granted browser permission and optIn alone do not create a push token.
        // Explicitly register missing tokens, only after the visitor chooses Enable.
        if(!subscription.token){
          const registered=await SDK.Notifications.requestPermission();
          if(!registered || expired || environment()!==env || permission()!=='granted')throw Error('Registration not confirmed');
        }
        // Explicit Cloudflare marketing enable also reaffirms cached opt-in with the SDK.
        if(!subscription.optedIn||separateMarketing)await subscription.optIn();
        if(separateMarketing){
          if(expired||environment()!==env||permission()!=='granted')throw Error('Subscription authorization changed');
          // Subscription ID/token can arrive after optIn resolves. Do not leave the
          // explicit enrollment incomplete just because the provider event is late.
          if(!deviceActive())await new Promise((resolve,reject)=>{
            const finish=ok=>{marketingWaiter=null;cancelDeviceWait=null;ok?resolve():reject(Error('Subscription not confirmed'));};
            cancelDeviceWait=()=>finish(false);
            marketingWaiter=()=>{if(deviceActive())finish(true);};marketingWaiter();
          });
          if(expired||environment()!==env||permission()!=='granted'||!deviceActive())throw Error('Subscription not confirmed');
          await SDK.User.addTag('ve_marketing','1');const tags=await SDK.User.getTags();
          if(expired||environment()!==env||permission()!=='granted'||!deviceActive())throw Error('Subscription not confirmed');
          marketingReady=tags?.ve_marketing==='1';if(!marketingReady)throw Error('Marketing preference not confirmed');
        }
      };
      await Promise.race([action(),deadline]);
      if(!enable && SDK.User.PushSubscription.optedIn===false){
        // Stop SDK data collection after opting out. Existing provider records are not deleted.
        await SDK.setConsentGiven(false);consent=false;state='stopped';
      }else if(!enable){throw Error('Unsubscribe not confirmed');}
      else {state=active()?'active':'retry';}
    }catch(e){if(enable && e?.message!=='timeout'){state='retry';}else{broken=true;}}
    finally{clearTimeout(timer);cancelDeviceWait?.();busy=false;render();}
  }
  ui.dismiss.addEventListener('click',dismissPopup);
  ui.allow.addEventListener('click',enable);
  ui.stop.addEventListener('click',stop);
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  window.addEventListener('online',render);
  window.addEventListener('offline',render);
  window.addEventListener('focus',render);
  render();
  setTimeout(maybeShowPopup,4500);
})();
