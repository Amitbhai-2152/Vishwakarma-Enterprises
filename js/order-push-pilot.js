// Customer order consent. Provider SDK runs only in a separate, token-free page.
const HOST='https://vishwakarma-enterprises.navodaya2152.workers.dev';
const RETURN_KEY='ve-order-push-return',HANDOFF_PREFIX='ve-order-push-handoff:';
const validId=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v);
const validToken=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const copy={
 hi:{title:'ऑर्डर की सूचनाएँ',intro:'इस ऑर्डर के अपडेट अपने फोन पर पाएँ। यह ऑफ़र की अनुमति नहीं है।',begin:'ऑर्डर सूचना चालू करें',code:'8 अक्षर का कोड',confirm:'सत्यापित करें',stop:'इस ऑर्डर की सूचनाएँ रोकें',pending:'आई हुई सूचना पर टैप करें। नहीं हो रहा? नीचे कोड डालें।',manual:'सूचना में आया कोड नीचे डालें।',active:'✓ ऑर्डर की सूचनाएँ चालू हैं।',stopped:'इस ऑर्डर की सूचनाएँ बंद हैं।',error:'ऑर्डर की सूचना अभी चालू नहीं हुई। कुछ देर बाद फिर प्रयास करें।',confirmError:'सत्यापन नहीं हुआ। सूचना में आया सही कोड डालें।',stopError:'सूचना बंद नहीं हुई। फिर प्रयास करें।',wait:'प्रतीक्षा करें…'},
 en:{title:'Order notifications',intro:'Get updates for this order on your device. This does not consent to offers.',begin:'Enable order notifications',code:'8-character code',confirm:'Verify',stop:'Stop notifications for this order',pending:'Tap the verification notification. If that does not work, enter its code below.',manual:'Enter the code from the notification below.',active:'✓ Order notifications enabled.',stopped:'Notifications for this order are off.',error:'Order notifications are not enabled yet. Try again shortly.',confirmError:'Verification is incomplete. Enter the correct code from the notification.',stopError:'Notifications could not be stopped. Try again.',wait:'Please wait…'}
};
// Keep the installed app in one window. Never send the private order token to
// the SDK page. The session holds only an expiring, nonce-bound order digest.
async function routeBinding(token,nonce,crypto=window.crypto){
 const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ve-order-return-v1:'+nonce+':'+token));
 return Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function beginSameTab(token,win=window){
 if(!validToken(token)||!win.isSecureContext||!win.crypto?.subtle||!win.location?.assign)return false;
 let key;
 try{
  const nonce=Array.from(win.crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),expires=Date.now()+120000;
  key=HANDOFF_PREFIX+nonce;
  const binding=await routeBinding(token,nonce,win.crypto);
  win.localStorage.setItem(key,JSON.stringify({expires,type:'ALLOW'}));
  win.sessionStorage.setItem(RETURN_KEY,JSON.stringify({nonce,expires,binding}));
  win.location.assign(HOST+'/order-notifications.html#'+nonce);return true;
 }catch{try{if(key)win.localStorage.removeItem(key);win.sessionStorage.removeItem(RETURN_KEY);}catch{}return false;}
}
export async function recoverSameTab(token,win=window){
 if(!validToken(token))return null;
 try{
  const m=JSON.parse(win.sessionStorage.getItem(RETURN_KEY));
  if(!m||!/^[a-f0-9]{32}$/.test(m.nonce)||!Number.isSafeInteger(m.expires))return null;
  const key=HANDOFF_PREFIX+m.nonce,clear=()=>{win.sessionStorage.removeItem(RETURN_KEY);win.localStorage.removeItem(key);};
  if(m.expires<=Date.now()||m.expires>Date.now()+120000){clear();return null;}
  if(m.binding!==await routeBinding(token,m.nonce,win.crypto))return null;
  const r=JSON.parse(win.localStorage.getItem(key));
  if(!r||r.expires!==m.expires)return null;
  if(r.type==='ERROR'){clear();return null;}
  if(r.type!=='DEVICE'||!validId(r.id))return null;
  clear();return r.id;
 }catch{return null;}
}
export function createOrderPilot({page=location,doc=document,transport,openDevice=registerDevice}={}){
 const noop={update(){}};
 if(page.origin!==HOST||page.pathname!=='/track.html'||page.search||typeof transport!=='function')return noop;
 const $=id=>doc.getElementById(id),panel=$('orderPushPilot'),title=$('orderPushTitle'),intro=$('orderPushIntro'),begin=$('orderPushBegin'),form=$('orderPushForm'),code=$('orderPushCode'),label=$('orderPushCodeLabel'),confirm=$('orderPushConfirm'),stop=$('orderPushStop'),msg=$('orderPushMessage');
 if(![panel,title,intro,begin,form,code,label,confirm,stop,msg].every(Boolean))return noop;
 let token='',revision=0,state='',busy=false,err=false,expiry=0,challengeId='',recovering=false;
 const ticketPrefix='ve-order-push-ticket:';
 function forgetTicket(){if(challengeId)try{window.localStorage.removeItem(ticketPrefix+challengeId);}catch{}challengeId='';}
 function rememberTicket(reply){
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(reply.challengeId)||!validToken(reply.browserTicket)||expiry<=Date.now()||expiry>Date.now()+360000)return;
  if(challengeId&&challengeId!==reply.challengeId)forgetTicket();challengeId=reply.challengeId;
  try{const s=window.localStorage;for(let i=s.length-1;i>=0;i--){const k=s.key(i);if(k?.startsWith(ticketPrefix)){let v;try{v=JSON.parse(s.getItem(k));}catch{}if(!v||!Number.isSafeInteger(v.expires)||v.expires<=Date.now())s.removeItem(k);}}
   s.setItem(ticketPrefix+challengeId,JSON.stringify({expires:expiry,ticket:reply.browserTicket}));}catch{}
 }
 // Refresh after the notification has been verified in its separate page.
 if(typeof window!=='undefined'){const resume=()=>{if(token&&!busy&&(state==='PENDING'||err))request('push_status',{},err||'');else if(token&&state&&!busy)resumeDevice();};window.addEventListener('focus',resume);window.addEventListener('pageshow',resume);window.addEventListener('storage',e=>{if(challengeId&&e.key===ticketPrefix+challengeId&&e.newValue===null)resume();});}

 function render(){
  const t=copy[doc.documentElement.lang==='en'?'en':'hi'];panel.hidden=!token||!state;
  title.textContent=t.title;intro.textContent=t.intro;begin.textContent=t.begin;label.textContent=t.code;confirm.textContent=t.confirm;stop.textContent=t.stop;
  begin.hidden=state==='ACTIVE'||state==='PENDING';form.hidden=state!=='PENDING';stop.hidden=!['PENDING','ACTIVE'].includes(state);
  for(const el of [code,confirm,stop])el.disabled=busy;begin.disabled=busy||state==='ACTIVE'||state==='PENDING';
  msg.textContent=busy?t.wait:err?(err==='push_confirm'?t.confirmError:err==='push_stop'?t.stopError:t.error):state==='PENDING'?(challengeId?t.pending:t.manual):state==='ACTIVE'?t.active:state==='STOPPED'?t.stopped:'';
 }
 async function request(action,extra={},reconcile=''){
  const rev=revision,current=token;if(!current||busy)return;
  busy=true;err=false;render();let failed=false;
  try{
   const reply=await transport({version:1,mode:'PRODUCTION',action,token:current,...extra});
   if(rev!==revision)return;
   if(!reply||reply.ok!==true||reply.version!==1||reply.mode!=='PRODUCTION'||!['INACTIVE','PENDING','ACTIVE','STOPPED'].includes(reply.state))throw Error('Unavailable');
   if(reply.state==='PENDING'&&(!Number.isFinite(Date.parse(reply.expiresAt))||typeof reply.expiresAt!=='string'))throw Error('Unavailable');
   state=reply.state;expiry=state==='PENDING'?Date.parse(reply.expiresAt):0;if(state==='PENDING')rememberTicket(reply);else forgetTicket();code.value='';
   // A provider response may be lost after the server durably records consent.
   // Trust the read-back, never local browser permission or a sending attempt.
   if(reconcile){
    const settled=reconcile==='push_begin'?['PENDING','ACTIVE'].includes(state):reconcile==='push_confirm'?state==='ACTIVE':reconcile==='push_stop'?state==='STOPPED':false;
    if(!settled)err=reconcile;
   }
  }catch{if(rev===revision){failed=true;err=action==='push_status'?(reconcile||false):action;}}
  finally{if(rev===revision){busy=false;render();}}
  if(rev!==revision)return;
  if(failed&&action!=='push_status'){
   // Exactly one read-only reconciliation; never repeat a notification send.
   await request('push_status',{},action);
  }else if(action==='push_status'&&state&&!err)resumeDevice();
 }
 async function resumeDevice(){
  if(recovering||busy||!token||!['INACTIVE','STOPPED'].includes(state))return;
  recovering=true;const rev=revision;let id;try{id=await recoverSameTab(token);}catch{}finally{recovering=false;}
  if(id&&rev===revision&&!busy&&['INACTIVE','STOPPED'].includes(state))await request('push_begin',{subscriptionId:id});
 }
 begin.onclick=async()=>{if(busy||!token)return;const rev=revision;busy=true;err=false;render();
  if(openDevice===registerDevice){let navigated=false;try{navigated=await beginSameTab(token);}catch{}if(rev!==revision)return;if(navigated){busy=false;render();return;}}
  let id;try{id=await openDevice(()=>rev===revision&&!!token);}catch{}if(rev!==revision)return;busy=false;if(!id){err='push_begin';render();return;}await request('push_begin',{subscriptionId:id});};
 stop.onclick=()=>request('push_stop');
 form.onsubmit=e=>{e.preventDefault();const v=code.value.trim().toLowerCase();if(/^[a-f0-9]{8}$/.test(v))request('push_confirm',{code:v});};
 return {update(next,eligible){
  const wanted=eligible&&validToken(next)?next:'';
  if(wanted===token){if(state==='PENDING'&&Date.now()>=expiry&&!busy)request('push_status');else render();return;}
  revision++;challengeId='';token=wanted;state='';busy=false;err=false;code.value='';render();if(token)request('push_status');
 }};
}

// The PWA may suspend My Orders while a separate browser tab is foregrounded.
// A short-lived same-origin rendezvous is a fallback for the live channel, not authentication.
// The server still requires the private tracking token and notification challenge.
export function registerDevice(isCurrent=()=>true){
 return new Promise((resolve,reject)=>{
  if(!window.isSecureContext||!window.crypto?.getRandomValues){reject(Error('Unsupported'));return;}
  const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
  const prefix='ve-order-push-handoff:',key=prefix+nonce,deadline=Date.now()+120000;
  const validId=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id);
  let shared=false,channel=null,finished=false,timer,poll;
  try{
   const storage=window.localStorage;
   for(let i=storage.length-1;i>=0;i--){const k=storage.key(i);if(k?.startsWith(prefix)){let v;try{v=JSON.parse(storage.getItem(k));}catch{}if(!v||!Number.isSafeInteger(v.expires)||v.expires<=Date.now())storage.removeItem(k);}}
   storage.setItem(key,JSON.stringify({expires:deadline,type:'ALLOW'}));shared=true;
  }catch{}
  try{if(window.BroadcastChannel)channel=new BroadcastChannel('ve-order-push:'+nonce);}catch{}
  if(!shared&&!channel){reject(Error('Unsupported'));return;}
  function done(value){
   if(finished)return;finished=true;clearTimeout(timer);clearInterval(poll);channel?.close();
   window.removeEventListener('storage',check);window.removeEventListener('focus',check);window.removeEventListener('pageshow',check);
   try{window.localStorage.removeItem(key);}catch{}
   if(validId(value)&&Date.now()<deadline&&isCurrent())resolve(value);else reject(Error('Registration unavailable'));
  }
  function check(){
   if(finished)return;if(!isCurrent()||Date.now()>=deadline){done(null);return;}
   if(shared)try{const v=JSON.parse(window.localStorage.getItem(key));if(v?.expires===deadline){if(v.type==='DEVICE'&&validId(v.id))done(v.id);else if(v.type==='ERROR')done(null);}}catch{}
  }
  if(channel)channel.onmessage=e=>{
   if(!isCurrent()||Date.now()>=deadline){done(null);return;}
   if(e.data?.type==='READY')channel.postMessage({type:'ALLOW'});
   else if(e.data?.type==='DEVICE'&&validId(e.data.id))done(e.data.id);
   else if(e.data?.type==='ERROR')done(null);
  };
  window.addEventListener('storage',check);window.addEventListener('focus',check);window.addEventListener('pageshow',check);
  timer=setTimeout(()=>done(null),120000);poll=setInterval(check,500);
  try{window.open(HOST+'/order-notifications.html#'+nonce,'_blank','noopener,noreferrer');}catch{done(null);}
 });
}
