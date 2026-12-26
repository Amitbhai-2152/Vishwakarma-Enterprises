// Cloudflare build sets this only for the approved production app. No tracking credential on this page.
const ORDER_DEVICE_LIVE=false;
(()=>{
 'use strict';
 const appId='25d16bf7-106c-49c4-a728-ea011b943504',origin='https://vishwakarma-enterprises.navodaya2152.workers.dev';
 const btn=document.getElementById('enable'),status=document.getElementById('status'),nonce=location.hash.slice(1);
 if(!ORDER_DEVICE_LIVE||location.origin!==origin||location.pathname!=='/order-notifications.html'||location.search||!/^[a-f0-9]{32}$/.test(nonce))return;
 if(!window.isSecureContext||!window.Notification||!navigator.serviceWorker){status.textContent='इस ब्राउज़र में सूचना उपलब्ध नहीं / Notifications unavailable in this browser.';return;}
 const key='ve-order-push-handoff:'+nonce;
 // Return only through the history entry opened by this tab's My Orders.
 // Never close a window: Android may treat it as the installed app itself.
 function sameTab(){try{const m=JSON.parse(window.sessionStorage.getItem('ve-order-push-return'));return m?.nonce===nonce&&Number.isSafeInteger(m.expires)&&m.expires>Date.now()&&m.expires<=Date.now()+120000;}catch{return false;}}
 const inOrderTab=sameTab();
 function returnToOrder(){if(inOrderTab){try{history.back();return;}catch{}}location.assign(origin+'/track.html');}

 let channel=null,allowed=false,expired=false,started=false,deadline=Date.now()+120000;
 let timer,readyTimer;
 try{if(window.BroadcastChannel)channel=new BroadcastChannel('ve-order-push:'+nonce);}catch{}
 function marker(){try{const v=JSON.parse(window.localStorage.getItem(key));if(v?.type==='ALLOW'&&Number.isSafeInteger(v.expires)&&v.expires>Date.now()&&v.expires<=Date.now()+120000)return v;}catch{}return null;}
 const stop=()=>{expired=true;btn.disabled=true;clearTimeout(timer);clearInterval(readyTimer);channel?.close();};
 function allow(){if(expired||started||Date.now()>=deadline)return;allowed=true;btn.disabled=false;status.textContent='अनुमति देने के लिए दबाएँ / Tap Allow.';}
 function deliver(type,id){
  if(expired||Date.now()>=deadline)return;
  const m=marker();
  if(m)try{window.localStorage.setItem(key,JSON.stringify({expires:m.expires,type,...(id?{id}:{})}));}catch{}
  channel?.postMessage({type,...(id?{id}:{})});
 }
 function connect(){
  if(expired||started)return;
  const m=marker();
  if(m){deadline=Math.min(deadline,m.expires);allow();}
  else if(channel)channel.postMessage({type:'READY'});
 }
 try{history.replaceState(null,'',location.pathname);}catch{}
 status.textContent='मेरे ऑर्डर से जुड़ रहा है… / Connecting to My Orders…';
 timer=setTimeout(()=>{stop();status.textContent='समय समाप्त / Open again from My Orders in the same browser.';},120000);
 if(channel)channel.onmessage=e=>{if(e.data?.type==='ALLOW')allow();};
 connect();readyTimer=setInterval(connect,500);
 btn.onclick=async()=>{
  if(!allowed||expired||Date.now()>=deadline)return;btn.disabled=true;allowed=false;started=true;clearInterval(readyTimer);
  const fail=()=>{deliver('ERROR');stop();status.textContent='अनुमति नहीं मिली। मेरे ऑर्डर से दोबारा प्रयास करें / Return to My Orders and retry.';const back=document.getElementById('returnOrder');if(back){back.hidden=false;back.onclick=returnToOrder;}};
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
       deliver('DEVICE',p.id);stop();status.textContent=inOrderTab?'मेरे ऑर्डर पर लौट रहे हैं… / Returning to My Orders…':'सत्यापन सूचना पर टैप करें या मूल ऑर्डर टैब पर लौटें। / Tap the verification notification or return to the original order tab.';const back=document.getElementById('returnOrder');if(back){back.hidden=false;back.onclick=returnToOrder;}if(inOrderTab)setTimeout(returnToOrder,500);return;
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
