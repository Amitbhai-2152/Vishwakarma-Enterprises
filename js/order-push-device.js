// Cloudflare build sets this only for the approved production app. No tracking credential on this page.
const ORDER_DEVICE_LIVE=false;
(()=>{
 'use strict';
 const appId='25d16bf7-106c-49c4-a728-ea011b943504',origin='https://vishwakarma-enterprises.navodaya2152.workers.dev';
 const btn=document.getElementById('enable'),status=document.getElementById('status'),nonce=location.hash.slice(1);
 if(!ORDER_DEVICE_LIVE||location.origin!==origin||location.pathname!=='/order-notifications.html'||location.search||!/^[a-f0-9]{32}$/.test(nonce)||!window.isSecureContext||!window.BroadcastChannel||!window.Notification||!navigator.serviceWorker)return;
 history.replaceState(null,'',location.pathname);
 const ch=new BroadcastChannel('ve-order-push:'+nonce);let allowed=false,expired=false;
 const stop=()=>{expired=true;btn.disabled=true;ch.close();};
 const timer=setTimeout(()=>{stop();status.textContent='समय समाप्त / Open again from My Orders.';},120000);
 ch.onmessage=e=>{if(e.data?.type==='ALLOW'&&!expired){allowed=true;btn.disabled=false;status.textContent='अनुमति देने के लिए दबाएँ / Tap Allow.';}};
 ch.postMessage({type:'READY'});
 btn.onclick=async()=>{
  if(!allowed||expired)return;btn.disabled=true;allowed=false;
  const fail=()=>{if(!expired)ch.postMessage({type:'ERROR'});clearTimeout(timer);stop();status.textContent='अनुमति नहीं मिली। मेरे ऑर्डर से दोबारा प्रयास करें / Return to My Orders and retry.';};
  try{
   if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted'){fail();return;}
   if(expired||window.OneSignalDeferred){fail();return;}
   window.OneSignalDeferred=[];
   window.OneSignalDeferred.push(async sdk=>{
    try{
     if(expired)return;
     sdk.setConsentRequired(true);sdk.setConsentGiven(true);
     await sdk.init({appId,serviceWorkerPath:'push/onesignal/OneSignalSDKWorker.js',serviceWorkerParam:{scope:'/push/onesignal/'},requiresUserPrivacyConsent:true,autoResubscribe:false,notifyButton:{enable:false},welcomeNotification:{disable:true},persistNotification:false,promptOptions:{slidedown:{prompts:[{type:'push',autoPrompt:false}]}}});
     if(expired||!sdk.Notifications.isPushSupported())throw Error('Unsupported');
     const p=sdk.User.PushSubscription;
     if(!p.token)await sdk.Notifications.requestPermission();
     if(!p.optedIn)await p.optIn();
     for(let i=0;i<25&&!expired;i++){
      if(Notification.permission==='granted'&&sdk.Notifications.permission&&p.optedIn&&p.token&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(p.id)){
       ch.postMessage({type:'DEVICE',id:p.id});clearTimeout(timer);stop();status.textContent='मेरे ऑर्डर पर लौटें और सूचना में आया कोड डालें। / Return to My Orders and enter the notification code.';return;
      }
      await new Promise(r=>setTimeout(r,500));
     }
     fail();
    }catch{fail();}
   });
   const tag=document.createElement('script');tag.src='https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';tag.async=true;tag.onerror=fail;document.head.appendChild(tag);
  }catch{fail();}
 };
})();
