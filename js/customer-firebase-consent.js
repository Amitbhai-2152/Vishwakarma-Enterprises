import {ORIGIN,SCOPE,WORKER,STORAGE,newRecord,readRecord,writeRecord,canForgetAfterRevoke,request,hasFidApi,obtainFid} from './customer-firebase-core.js';
const $=id=>document.getElementById(id),config=globalThis.veCustomerFcmConfig?.(location.origin,location.pathname);
const SDK='https://www.gstatic.com/firebasejs/13.5.1/';
let activePage=true,busy=false,storageReady=false,withdrawRequested=false,record=null,captchaScript=null,captchaWidget=null,cancelCaptcha=null,identityStops=[],observedFid='';
const copy={disabled:'Firebase सूचना सेवा अभी चालू नहीं है।',off:'ऑफ़र की Firebase सूचनाएँ अभी बंद हैं।',reserved:'डिवाइस सेटअप अधूरा है। जारी रखने के लिए चालू करें दबाएँ।',pending:'अनुमति दर्ज है। डिवाइस की पुष्टि बाकी है; अभी Firebase संदेश नहीं भेजे जाएंगे।',revoked:'Firebase सूचनाएँ बंद हैं। दोबारा चालू करने के लिए नई अनुमति दें।',expired:'अनुमति की अवधि समाप्त हुई। पहले सूचनाएँ बंद करें।',withdrawing:'बंद करने का अनुरोध दर्ज है। इंटरनेट मिलने पर पुष्टि पूरी करें।',permission:'ब्राउज़र में अनुमति दें या रद्द करें।',denied:'अनुमति नहीं मिली। खरीदारी जारी रख सकते हैं।',unavailable:'कार्रवाई पूरी नहीं हुई। स्थिति जाँचें; अपने आप फिर प्रयास नहीं होगा।',captcha:'सुरक्षा जाँच पूरी करें।',unsupported:'इस ब्राउज़र में Firebase सूचना सेटअप उपलब्ध नहीं है।'};
const show=s=>{$('status').textContent=copy[s]||copy.unavailable;};
const online=()=>navigator.onLine!==false;
function read(){record=readRecord(localStorage);return record;}
function save(r){writeRecord(localStorage,r);record=r;}
const lock=fn=>navigator.locks.request(STORAGE,fn);
function render(){
 const allowed=!!config&&storageReady&&window.isSecureContext&&!!navigator.locks&&('Notification' in window)&&!!navigator.serviceWorker&&('PushManager' in window);
 $('allow').disabled=!allowed||busy||!online()||record?.intent==='off'||Notification.permission==='denied';
 $('withdraw').disabled=!allowed||!record; // local off is allowed even during a pending setup
 $('check').disabled=!allowed||busy||!record||!online();
}
function sameOn(r){const latest=read();return activePage&&latest?.capability===r.capability&&latest.intent==='on'&&Notification.permission==='granted';}
function call(action,r,extra={}){return request({origin:location.origin,action,record:r,...extra});}
function clearCaptcha(){
 if(captchaWidget!==null)try{window.turnstile?.remove(captchaWidget);}catch{}
 captchaWidget=null;$('challenge').replaceChildren();$('challenge').hidden=true;
}
async function captcha(){
 if(!captchaScript)captchaScript=new Promise((resolve,reject)=>{
  const tag=document.createElement('script'),timer=setTimeout(()=>reject(Error('CHALLENGE_UNAVAILABLE')),12000);
  tag.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';tag.async=true;
  tag.onload=()=>{clearTimeout(timer);if(typeof window.turnstile?.render==='function')resolve();else reject(Error('CHALLENGE_UNAVAILABLE'));};
  tag.onerror=()=>{clearTimeout(timer);reject(Error('CHALLENGE_UNAVAILABLE'));};document.head.append(tag);
 }).catch(e=>{captchaScript=null;throw e;});
 await captchaScript;
 if(read()?.intent!=='on')throw Error('LOCAL_STATE');
 show('captcha');$('challenge').hidden=false;
 let timer;
 try{return await new Promise((resolve,reject)=>{
  cancelCaptcha=()=>reject(Error('LOCAL_STATE'));
  timer=setTimeout(()=>reject(Error('CHALLENGE_UNAVAILABLE')),120000);
  captchaWidget=window.turnstile.render($('challenge'),{sitekey:config.turnstileSiteKey,action:'ve_fcm_enroll',callback:resolve,'error-callback':()=>reject(Error('CHALLENGE_UNAVAILABLE')),'expired-callback':()=>reject(Error('CHALLENGE_REQUIRED')),'timeout-callback':()=>reject(Error('CHALLENGE_UNAVAILABLE'))});
 });}finally{clearTimeout(timer);cancelCaptcha=null;clearCaptcha();}
}
async function messaging(){
 const [a,m]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-messaging.js')]);
 if(!hasFidApi(m)||!await m.isSupported())throw Error('FID_UNSUPPORTED');
 const app=a.getApps().find(x=>x.name==='ve-customer-fid')||a.initializeApp(config.firebase,'ve-customer-fid');
 return {m,instance:m.getMessaging(app)};
}
async function activeWorker(){
 const reg=await navigator.serviceWorker.register(WORKER,{scope:SCOPE,updateViaCache:'none'});
 if(reg.scope!==SCOPE)throw Error('WORKER');
 if(reg.active?.state!=='activated'){
  const sw=reg.installing||reg.waiting||reg.active;if(!sw)throw Error('WORKER');
  await new Promise((resolve,reject)=>{const check=()=>{if(sw.state==='activated'||sw.state==='redundant'){clearTimeout(timer);sw.removeEventListener('statechange',check);sw.state==='activated'?resolve():reject(Error('WORKER'));}};const timer=setTimeout(()=>{sw.removeEventListener('statechange',check);reject(Error('WORKER'));},10000);sw.addEventListener('statechange',check);check();});
 }
 if(reg.active?.scriptURL!==WORKER||reg.scope!==SCOPE)throw Error('WORKER');return reg;
}
function stopListeners(){for(const off of identityStops)try{off();}catch{}identityStops=[];observedFid='';}
function scheduleWithdrawal(){withdrawRequested=true;cancelCaptcha?.();show('withdrawing');render();if(!busy){withdrawRequested=false;run(withdraw);}}
function invalidate(){try{const r=read();if(r?.intent==='on'){save({...r,intent:'off'});scheduleWithdrawal();}}catch{show('unavailable');}}
function monitor(m,instance,fid){stopListeners();observedFid=fid;identityStops=[m.onRegistered(instance,f=>{if(f!==observedFid)invalidate();}),m.onUnregistered(instance,()=>invalidate())];}
async function localStop(){
 stopListeners();const reg=await navigator.serviceWorker.getRegistration(SCOPE);
 if(reg?.scope!==SCOPE)return true; // no action on another scope
 const sw=reg.active||reg.waiting||reg.installing;if(sw?.scriptURL!==WORKER)throw Error('WORKER');
 let provider=false;try{const {m,instance}=await messaging();let t;try{await Promise.race([Promise.resolve().then(()=>m.unregister(instance)),new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('TIMEOUT')),15000);})]);provider=true;}finally{clearTimeout(t);}}catch{}
 const sub=await reg.pushManager.getSubscription();const unsub=!sub||await sub.unsubscribe();return provider&&unsub;
}
async function withdraw(){
 const r=read();if(!r)return;const off={...r,intent:'off'};save(off);
 let server=null,local=false;try{server=await call('revoke',off);}catch{}
 try{local=await localStop();}catch{}
 if(server&&local&&canForgetAfterRevoke(off,server.state,Date.now())){save(null);show('revoked');}
 else show('withdrawing');
}
async function register(){
 let r=read();if(r?.intent==='off')return;
 if(!r){r=newRecord();save(r);}
 let s=await call('status',r);
 if(!sameOn(r))return;
 if(s.state==='not_registered'){
  if(!s.canBegin)throw Error('ENROLLMENT_PAUSED');
  const token=await captcha();if(!sameOn(r))return;
  r={...r,beginAt:Date.now()};save(r);
  s=await call('begin',r,{captcha:token});
 }
 if(!sameOn(r))return;
 if(s.state==='pending_verification'){show('pending');return;}
 if(s.state==='expired'||s.state==='revoked'){invalidate();show('withdrawing');return;}
 if(s.state!=='reserved'||!s.canRegister)throw Error('UNAVAILABLE');
 const {m,instance}=await messaging();if(!sameOn(r))return;
 const reg=await activeWorker();if(!sameOn(r))return;
 const fid=await obtainFid(m,instance,reg,config.vapidKey);if(!sameOn(r))return;
 const result=await call('register',r,{fid});
 if(!sameOn(r))return;
 if(result.state!=='pending_verification')throw Error('UNAVAILABLE');
 monitor(m,instance,fid);show('pending');
}
async function run(fn){
 if(!config||busy)return;busy=true;render();try{await lock(fn);}catch(e){show(e?.message==='FID_UNSUPPORTED'?'unsupported':'unavailable');}
 finally{busy=false;try{if(read()?.intent==='off')show('withdrawing');}catch{}render();if(withdrawRequested){withdrawRequested=false;queueMicrotask(()=>run(withdraw));}}
}
if(config&&location.origin===ORIGIN){
 try{read();localStorage.setItem(STORAGE+'-check','1');localStorage.removeItem(STORAGE+'-check');storageReady=true;show(record?.intent==='off'?'withdrawing':'off');}catch{show('unavailable');}
 $('allow').addEventListener('click',async()=>{
  if(!activePage||!storageReady||!window.isSecureContext||!navigator.locks||!('Notification' in window)||busy||!online()||record?.intent==='off')return;
  // Native browser prompt only in this customer gesture. No SDK loads on page entry.
  busy=true;render();show('permission');try{if(await Notification.requestPermission()!=='granted'){show('denied');return;}}
  catch{show('denied');return;}finally{busy=false;render();}
  await run(register);
 });
 $('withdraw').addEventListener('click',()=>{
  try{const r=read();if(!r)return;save({...r,intent:'off'});scheduleWithdrawal();}catch{show('unavailable');}
 });
 $('check').addEventListener('click',()=>run(async()=>{const r=read();if(!r)return;if(r.intent==='off'||Notification.permission!=='granted'){await withdraw();return;}const s=await call('status',r);if(s.state==='expired'||s.state==='revoked'){invalidate();show('withdrawing');}else show({not_registered:'off',reserved:'reserved',pending_verification:'pending'}[s.state]||'unavailable');}));
 addEventListener('online',()=>{render();try{if(read()?.intent==='off'&&!busy)run(withdraw);}catch{}});addEventListener('offline',render);addEventListener('storage',e=>{if(e.key===STORAGE)try{if(read()?.intent==='off')scheduleWithdrawal();render();}catch{}});
 addEventListener('pagehide',()=>{activePage=false;cancelCaptcha?.();stopListeners();});
 addEventListener('pageshow',()=>{activePage=true;try{read();render();}catch{show('unavailable');}});
}else show('disabled');
render();
