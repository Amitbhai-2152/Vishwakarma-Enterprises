// Existing public checkout only. The private browser key and scoped grant never enter storage.
const ADMIN='https://leafy-panda-558fad.netlify.app';
const SHOP='https://vishwakarma-enterprises.navodaya2152.workers.dev';
const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const isRef=v=>typeof v==='string'&&/^VE-[0-9A-HJKMNP-TV-Z]{8}$/.test(v);
const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export function createStaffHandoff(){
 let popup=null,channel='',ready=false,newProtocol=false,authorized=false,pending=null,epoch=0,prepared=null,credential=null,ticket=null,requestBusy=false;
 function finish(value){if(!pending)return;const p=pending;pending=null;clearTimeout(p.timer);p.resolve(value);}
 function close(){epoch++;finish({ok:false,code:'STAFF_DENIED'});if(popup&&!popup.closed)try{popup.close();}catch{}popup=null;ready=false;newProtocol=false;authorized=false;channel='';prepared=null;credential=null;ticket=null;requestBusy=false;}
 function sendUnlock(){if(!pending||pending.message.action!=='unlock'||!ready||pending.sent||prepared===null)return;pending.sent=true;const m=pending.message;try{popup.postMessage(newProtocol&&prepared?{...m,reference:prepared.reference,publicKey:prepared.publicKey}:m,ADMIN);}catch{finish({ok:false,code:'RETRY'});}}
 async function signedRequest(c,extra,timeout=45000){
  const payload=JSON.stringify({...extra,origin:SHOP,channel:c.channel,grant:c.grant,expiresAt:c.expiresAt});
  const bytes=new TextEncoder().encode('VE_STAFF_RETURN_REQUEST_V1\n'+c.reference+'\n'+payload);
  let signature;
  try{signature=b64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},c.privateKey,bytes));}catch{throw Error('SIGN_FAILED');}
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeout);
  try{const r=await fetch(ADMIN+'/api/admin-staff-return',{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({reference:c.reference,publicKey:c.publicKey,payload,signature}),signal:controller.signal});
  const d=await r.json();return d?.ok===true&&r.ok?d:{ok:false,code:typeof d?.code==='string'?d.code:'RETRY'};}finally{clearTimeout(timer);}
 }
 window.addEventListener('message',async e=>{
  const b=e.data;if(e.origin!==ADMIN||e.source!==popup||b?.channel!==channel||!pending)return;
  if(b.ready===true&&!ready){ready=true;newProtocol=b.selfClose===true;if(pending.message.action==='unlock')sendUnlock();else popup.postMessage(pending.message,ADMIN);return;}
  if(b.id!==pending.message.id)return;
  if(pending.message.action==='unlock'&&b.returnOffer){
   if(pending.checking)return;pending.checking=true;const p=pending,generation=epoch,offer=b.returnOffer;
   let c=null,result=null,reason='OFFER_INVALID';
   if(newProtocol&&prepared&&offer.reference===prepared.reference&&/^[a-f0-9]{64}$/.test(offer.grant||'')&&Number.isSafeInteger(offer.expiresAt)&&offer.expiresAt>0){
    c={...prepared,channel,grant:offer.grant,expiresAt:offer.expiresAt};
    // Expiry is enforced against the server clock, not the phone's wall clock.
    try{result=await signedRequest(c,{action:'check'},10000);reason=result?.ok?'REFERENCE_MISMATCH':'CHECK_DENIED';}catch(e){reason=e?.message==='SIGN_FAILED'?'SIGN_FAILED':'CHECK_UNAVAILABLE';}
   }
   if(epoch!==generation||pending!==p)return;
   if(result?.ok===true&&result.reference===c?.reference){
    credential=c;prepared=null;authorized=true;const destination=popup;try{destination.postMessage({action:'returnAck',id:p.message.id,channel},ADMIN);}catch{};setTimeout(()=>{if(credential===c&&popup===destination&&!destination.closed)try{destination.close();}catch{}},350);finish({ok:true,paymentAvailable:b.paymentAvailable===true,walkInAvailable:b.walkInAvailable===true,...(result.serviceAvailable===true?{serviceAvailable:true}:{})});return;
   }
   // No sale has been attempted. The existing popup authorization is still available.
   console.warn('STAFF_RETURN_FALLBACK: '+reason);
   prepared=false;try{popup.postMessage({action:'returnReject',id:p.message.id,channel},ADMIN);}catch{finish({ok:false,code:'RETRY'});}return;
  }
  if(pending.message.action==='unlock'){authorized=b.ok===true;prepared=null;finish({ok:authorized,...(authorized?{paymentAvailable:b.paymentAvailable===true,walkInAvailable:b.walkInAvailable===true}:{code:b.code||'STAFF_DENIED'})});return;}
  finish(b);
 });
 function exchange(message){return new Promise(resolve=>{
  if(pending||!popup||popup.closed){resolve({ok:false,code:'STAFF_DENIED'});return;}
  const full={...message,channel,id:nonce()};
  pending={message:full,resolve,timer:setTimeout(()=>finish({ok:false,code:'RETRY'}),45000)};
  if(ready){if(message.action==='unlock')sendUnlock();else popup.postMessage(full,ADMIN);}
 });}
 async function direct(extra){
  const c=credential;if(!authorized||!c||requestBusy)return {ok:false,code:'STAFF_DENIED'};
  requestBusy=true;const generation=epoch;
  try{const r=await signedRequest(c,extra);return generation===epoch&&credential===c?r:{ok:false,code:'STAFF_DENIED'};}catch{return {ok:false,code:'RETRY'};}finally{if(generation===epoch)requestBusy=false;}
 }
 return {
  unlock(code,reference){
   if(!/^STAFF-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/.test(code)||location.origin!==SHOP||location.pathname!=='/cart.html')return Promise.resolve({ok:false,code:'CODE'});
   close();channel=nonce();const generation=epoch;
   popup=window.open(ADMIN+'/staff-price-production.html#'+new URLSearchParams({origin:location.origin,channel}),'_blank','popup,width=470,height=420');
   if(!popup)return Promise.resolve({ok:false,code:'POPUP'});
   const result=exchange({action:'unlock',code});
   // Must open synchronously during the click; key generation is asynchronous.
   (async()=>{let k=false;try{if(isRef(reference)&&crypto.subtle){const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);const jwk=await crypto.subtle.exportKey('jwk',pair.publicKey);k={reference,publicKey:{x:jwk.x,y:jwk.y},privateKey:pair.privateKey};}}catch{}if(epoch===generation&&pending){prepared=k;sendUnlock();}})();
   return result;
  },
  async submit(request,overrides,walkInPayment){
   if(!authorized)return {ok:false,code:'STAFF_DENIED'};
   if(!credential){if(!popup||popup.closed)return {ok:false,code:'STAFF_DENIED'};return exchange({action:'submit',request,overrides,...(request.version===4?{walkInPayment}:{})});}
   if(request?.estimate?.reference!==credential.reference||requestBusy)return {ok:false,code:'STAFF_DENIED'};
   ticket=null;const r=await direct({action:'submit',request,overrides,...(request.version===4?{walkInPayment}:{})});
   if(r.ok&&r.reference===request.estimate.reference&&r.requestId===request.requestId&&typeof r.paymentTicket==='string')ticket=r.paymentTicket;
   if(r.ok&&(r.reference!==request.estimate.reference||r.requestId!==request.requestId))return {ok:false,code:'RETRY'};
   const {paymentTicket,...safe}=r;return safe;
  },
  async submitService(request,overrides,services,walkInPayment){
   if(!authorized||!credential||request?.estimate?.reference!==credential.reference||requestBusy)return {ok:false,code:'STAFF_DENIED'};
   ticket=null;const r=await direct({action:'submitService',request,overrides,services,...(request.version===4?{walkInPayment}:{})});
   if(r.ok&&r.reference===request.estimate.reference&&r.requestId===request.requestId&&r.serviceBillingSaved===true&&typeof r.paymentTicket==='string'&&(request.version!==2||r.pickupAddressSaved===true)&&(request.version!==4||r.walkInSaved===true)){ticket=r.paymentTicket;const {paymentTicket,...safe}=r;return safe;}
   return {ok:false,code:r.ok?'RETRY':r.code||'RETRY'};
  },
  completeSale(reference,payment){
   if(!authorized)return Promise.resolve({ok:false,code:'STAFF_DENIED'});
   if(!credential){if(!popup||popup.closed)return Promise.resolve({ok:false,code:'STAFF_DENIED'});return exchange({action:'completeSale',reference,payment,confirm:true});}
   if(!ticket||reference!==credential.reference)return Promise.resolve({ok:false,code:'STAFF_DENIED'});
   return direct({action:'completeSale',ticket,payment,confirm:true});
  },
  close
 };
}
