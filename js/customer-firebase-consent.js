import {ORIGIN,SCOPE,WORKER,STORAGE,newRecord,validOwnerCapability,readRecord,writeRecord,canForgetAfterRevoke,request,hasFidApi,obtainFid,completeProof,PROOF_WINDOW} from './customer-firebase-core.js';
const config=globalThis.veCustomerFcmConfig?.(location.origin,location.pathname);
const home=!!config&&config.ownerAcceptance===false&&['/','/index.html'].includes(location.pathname)&&document.getElementById('ve-push-settings')?.dataset.unifiedFcm==='true';
const $=id=>document.getElementById(home?'ve-fcm-home-'+id:id);
const SDK='https://www.gstatic.com/firebasejs/13.5.1/';
let activePage=true,busy=false,statusState='unknown',cancelProof=null,storageReady=false,withdrawRequested=false,record=null,captchaScript=null,captchaWidget=null,cancelCaptcha=null,identityStops=[],observedFid='';
const copy={disabled:'Firebase सूचना सेवा अभी चालू नहीं है।',off:'ऑफ़र की Firebase सूचनाएँ अभी बंद हैं।',existing:'सेटअप की स्थिति जाँचें या जारी रखें।',reserved:'डिवाइस सेटअप अधूरा है। जारी रखने के लिए चालू करें दबाएँ।',pending:'अनुमति दर्ज है। अब नीचे डिवाइस की पुष्टि करें। अभी ऑफ़र की सूचनाएँ सक्रिय नहीं हैं।',verified:'डिवाइस की पुष्टि हो गई है। आपकी Firebase ऑफ़र सूचना की सहमति दर्ज है।',proofWaiting:'पुष्टि संदेश का इंतज़ार है। यह पेज और स्क्रीन खुली रखें।',proofBlocked:'पुष्टि शुरू नहीं हो सकी। अपने आप दोबारा प्रयास नहीं होगा। स्थिति जाँचें।',proofTimeout:'पुष्टि प्राप्त नहीं हुई। स्थिति जाँचें। फिर प्रयास करने के लिए अनुमति वापस लें और अगले दिन दोबारा चालू करें।',proofCheck:'पुष्टि का परिणाम स्पष्ट नहीं है। स्थिति जाँचें; कोई संदेश दोबारा अपने आप नहीं भेजा जाएगा।',revoked:'Firebase सूचनाएँ बंद हैं। दोबारा चालू करने के लिए नई अनुमति दें।',expired:'अनुमति की अवधि समाप्त हुई। पहले सूचनाएँ बंद करें।',withdrawing:'बंद करने का अनुरोध दर्ज है। इंटरनेट मिलने पर पुष्टि पूरी करें।',permission:'ब्राउज़र में अनुमति दें या रद्द करें।',denied:'अनुमति नहीं मिली। खरीदारी जारी रख सकते हैं।',unavailable:'कार्रवाई पूरी नहीं हुई। स्थिति जाँचें; अपने आप फिर प्रयास नहीं होगा।',captcha:'सुरक्षा जाँच पूरी करें।',unsupported:'इस ब्राउज़र में Firebase सूचना सेटअप उपलब्ध नहीं है।'};
copy.ownerKeyRequired='मालिक की टेस्ट कुंजी डालें।';copy.ownerKeyRejected='टेस्ट कुंजी स्वीकार नहीं हुई। सही कुंजी डालकर फिर कोशिश करें।';
const homeCopy={captcha:'सुरक्षा जाँच...',proofWaiting:'सूचनाएँ तैयार हो रही हैं…',permission:'ब्राउज़र में अनुमति दें।'};
const show=s=>{const node=$('status');if(node){node.textContent=home?(homeCopy[s]||''):copy[s]||copy.unavailable;}};
const online=()=>navigator.onLine!==false;
function read(){record=readRecord(localStorage);return record;}
function save(r){writeRecord(localStorage,r);record=r;}
function fromStatus(s){statusState=s.state;if(s.state==='expired'||s.state==='revoked'){invalidate();show('withdrawing');}else show({not_registered:'off',reserved:'reserved',pending_verification:record?.proofAt?'proofCheck':'pending',verified:'verified'}[s.state]||'unavailable');}
const lock=fn=>navigator.locks.request(STORAGE,fn);
function render(){
 if(home)return; // Homepage marketing controller owns buttons and combined status.
 if(config?.ownerAcceptance===true){$('ownerAccess').hidden=!!record;$('ownerKey').disabled=busy;}
 const allowed=!!config&&storageReady&&window.isSecureContext&&!!navigator.locks&&('Notification' in window)&&!!navigator.serviceWorker&&('PushManager' in window);
 $('allow').disabled=!allowed||busy||!online()||record?.intent==='off'||['pending_verification','verified'].includes(statusState)||Notification.permission==='denied';
 $('withdraw').disabled=!allowed||!record; // local off is allowed even during a pending setup
 $('check').disabled=!allowed||busy||!record||!online();
 $('allow').hidden=['pending_verification','verified'].includes(statusState);
 $('verify').hidden=statusState!=='pending_verification';
 $('withdraw').hidden=!record;$('check').hidden=!record;
 $('verify').disabled=!allowed||busy||!online()||!activePage||document.visibilityState!=='visible'||record?.intent!=='on'||record.proofAt!==0||statusState!=='pending_verification'||Notification.permission!=='granted';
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
function scheduleWithdrawal(){withdrawRequested=true;cancelCaptcha?.();cancelProof?.();show('withdrawing');render();if(!busy){withdrawRequested=false;run(withdraw);}}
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
 cancelProof?.();statusState='unknown';const r=read();if(!r)return;const off={...r,intent:'off'};save(off);
 let server=null,local=false;try{server=await call('revoke',off);}catch{}
 try{local=await localStop();}catch{}
 if(server&&local&&canForgetAfterRevoke(off,server.state,Date.now())){save(null);show('revoked');}
 else show('withdrawing');
}
async function register(ownerCapability){
 let r=read();if(r?.intent==='off')return;
 const newOwner=config.ownerAcceptance===true&&!r;
 if(!r){r=newRecord(newOwner?ownerCapability:undefined);save(r);}
 let s;try{s=await call('status',r);}catch(e){
  // A rejected fresh owner key has never begun server enrollment. Do not strand it in local storage.
  if(newOwner&&e?.message==='OWNER_ACCEPTANCE_ONLY'&&r.beginAt===0){save(null);show('ownerKeyRejected');return;}
  throw e;
 }
 if(!sameOn(r))return;
 if(s.state==='not_registered'){
  if(!s.canBegin)throw Error('ENROLLMENT_PAUSED');
  const token=await captcha();if(!sameOn(r))return;
  r={...r,beginAt:Date.now()};save(r);
  s=await call('begin',r,{captcha:token});
 }
 if(!sameOn(r))return;
 if(['pending_verification','verified','expired','revoked'].includes(s.state)){fromStatus(s);return;}
 if(s.state!=='reserved'||!s.canRegister)throw Error('UNAVAILABLE');
 const {m,instance}=await messaging();if(!sameOn(r))return;
 const reg=await activeWorker();if(!sameOn(r))return;
 const fid=await obtainFid(m,instance,reg,config.vapidKey);if(!sameOn(r))return;
 const result=await call('register',r,{fid});
 if(!sameOn(r))return;
 if(result.state!=='pending_verification')throw Error('UNAVAILABLE');
 monitor(m,instance,fid);fromStatus(result);
}

// Called only from an explicit Verify/Check or homepage Enable click while the foreground page is visible.
const proofActive=r=>sameOn(r)&&online()&&document.visibilityState==='visible';
async function proof(dispatch){
 let r=read();if(!r||!proofActive(r))return;
 let currentStatus=await call('status',r);if(!proofActive(r))return;fromStatus(currentStatus);
 if(currentStatus.state!=='pending_verification')return;
 const age=r.proofAt?Date.now()-r.proofAt:0;
 if(dispatch&&r.proofAt!==0){show('proofCheck');return;}
 if(!dispatch&&(!r.proofAt||age<0||age>=PROOF_WINDOW)){show(r.proofAt?'proofTimeout':'pending');return;}
 const {m,instance}=await messaging();if(!proofActive(r))return;
 // Never initialize a new service-worker scope during proof. No root/OneSignal actions.
 const reg=await navigator.serviceWorker.getRegistration(SCOPE);
 if(reg?.scope!==SCOPE||reg.active?.scriptURL!==WORKER||reg.active?.state!=='activated'){invalidate();return;}
 if(dispatch&&!observedFid){
  // After a reload explicitly re-confirm the already-consented FID. No silent replacement.
  const fid=await obtainFid(m,instance,reg,config.vapidKey);if(!proofActive(r))return;
  try{const s=await call('register',r,{fid});if(!proofActive(r))return;fromStatus(s);if(s.state!=='pending_verification')return;}
  catch(e){if(e?.message==='RECONSENT_REQUIRED'){invalidate();return;}throw e;}
  monitor(m,instance,fid);
 }
 if(!proofActive(r))return;
 const wait=dispatch?PROOF_WINDOW:PROOF_WINDOW-(Date.now()-r.proofAt);
 if(wait<=0||wait>PROOF_WINDOW){show('proofTimeout');return;}
 show('proofWaiting');
 const outcome=await completeProof({m,instance,record:r,dispatch,active:proofActive,call,
  markAttempt:current=>{const latest=read();if(!proofActive(current)||latest.proofAt!==0)throw Error('LOCAL_STATE');const marked={...latest,proofAt:Date.now()};save(marked);return marked;},
  setCancel:fn=>{cancelProof=fn;},timeoutMs:wait});
 if(!proofActive(r))return;
 if(outcome==='verified'){fromStatus({state:'verified'});return;}
 show({blocked:'proofBlocked',timeout:'proofTimeout',check:'proofCheck',cancelled:'proofCheck'}[outcome]||'proofCheck');
}

async function run(fn){
 if(!config||busy)return;busy=true;render();try{await lock(fn);}catch(e){show(e?.message==='FID_UNSUPPORTED'?'unsupported':'unavailable');}
 finally{busy=false;try{if(read()?.intent==='off')show('withdrawing');}catch{}render();if(withdrawRequested){withdrawRequested=false;queueMicrotask(()=>run(withdraw));}}
}
if(config&&location.origin===ORIGIN){
 try{read();localStorage.setItem(STORAGE+'-check','1');localStorage.removeItem(STORAGE+'-check');storageReady=true;show(record?.intent==='off'?'withdrawing':record?.intent==='on'?'existing':'off');}catch{show('unavailable');}
 if(home){
  // The homepage click authorizes the same registration and one-time device proof.
  // No launch on page entry, no second browser permission, no automatic proof retries.
  window.veCustomerFcmEnroll=async()=>{
   if(!activePage||!storageReady||!window.isSecureContext||!navigator.locks||!navigator.serviceWorker||!('PushManager' in window)||!online()||busy||document.visibilityState!=='visible'||Notification.permission!=='granted'||record?.intent==='off')return 'incomplete';
   statusState='unknown';
   await run(async()=>{await register(undefined);const r=read();if(statusState==='pending_verification'&&r&&proofActive(r)){if(r.proofAt===0)await proof(true);else await proof(false);}});
   show('off');
   return statusState==='verified'&&read()?.intent==='on'&&Notification.permission==='granted'?'verified':'incomplete';
  };
 }else{
 $('allow').addEventListener('click',async()=>{
  if(!activePage||!storageReady||!window.isSecureContext||!navigator.locks||!('Notification' in window)||busy||!online()||record?.intent==='off')return;
  const ownerCapability=config.ownerAcceptance===true&&!record?$('ownerKey').value.trim():undefined;
  if(config.ownerAcceptance===true&&!record&&!validOwnerCapability(ownerCapability)){show('ownerKeyRequired');return;}
  // Native browser prompt only in this customer gesture. No SDK loads on page entry.
  busy=true;render();show('permission');try{if(await Notification.requestPermission()!=='granted'){show('denied');return;}}
  catch{show('denied');return;}finally{busy=false;render();}
  if(config.ownerAcceptance===true)$('ownerKey').value='';
  await run(()=>register(ownerCapability));
 });
 $('withdraw').addEventListener('click',()=>{
  try{const r=read();if(!r)return;save({...r,intent:'off'});scheduleWithdrawal();}catch{show('unavailable');}
 });
 $('verify').addEventListener('click',()=>run(()=>proof(true)));
 $('check').addEventListener('click',()=>run(async()=>{const r=read();if(!r)return;if(r.intent==='off'||Notification.permission!=='granted'){await withdraw();return;}if(r.proofAt&&document.visibilityState==='visible'){await proof(false);return;}fromStatus(await call('status',r));}));
 }
 addEventListener('online',()=>{render();try{if(read()?.intent==='off'&&!busy)run(withdraw);}catch{}});addEventListener('offline',()=>{cancelProof?.();render();});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')cancelProof?.();else if(!busy&&record?.proofAt&&statusState==='pending_verification')show('proofCheck');render();});addEventListener('storage',e=>{if(e.key===STORAGE)try{if(read()?.intent==='off')scheduleWithdrawal();render();}catch{}});
 addEventListener('pagehide',()=>{activePage=false;cancelCaptcha?.();cancelProof?.();stopListeners();});
 addEventListener('pageshow',()=>{activePage=true;try{read();render();}catch{show('unavailable');}});
}else show('disabled');
render();
