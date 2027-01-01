// Fictional preview only. No network; local simulated owner approval is not production authentication.
const CODE='STAFF-23456789',KEY='ve-device-review-v1:registry',enc=new TextEncoder();
const hex=v=>Array.from(new Uint8Array(v),b=>b.toString(16).padStart(2,'0')).join('');
const idOk=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v),refOk=v=>typeof v==='string'&&/^VE-[0-9A-HJKMNP-TV-Z]{8}$/.test(v);
const msg=c=>enc.encode(['VE_DEVICE_REVIEW_V1',c.id,c.action,c.reference,c.nonce].join('\n'));
export async function createKey(api=crypto){const p=await api.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']),{x,y}=await api.subtle.exportKey('jwk',p.publicKey),publicKey={x,y};const id=hex(await api.subtle.digest('SHA-256',enc.encode(x+'.'+y)));return {id,publicKey,privateKey:p.privateKey};}
export async function sign(key,c,api=crypto){return api.subtle.sign({name:'ECDSA',hash:'SHA-256'},key.privateKey,msg(c));}
export function authority(storage,api=crypto,clock=Date.now){
 const challenges=new Map(),read=()=>JSON.parse(storage.getItem(KEY)||'{}'),write=r=>storage.setItem(KEY,JSON.stringify(r));
 const status=id=>{const r=read()[id];return !r?'unknown':r.state==='pending'&&r.expires<=clock()?'expired':r.state;};
 async function request(k){if(!idOk(k?.id)||!k.publicKey||hex(await api.subtle.digest('SHA-256',enc.encode(k.publicKey.x+'.'+k.publicKey.y)))!==k.id)throw Error('KEY');const r=read(),s=status(k.id);if(s==='revoked')return false;if(s==='approved'||s==='pending')return true;if(Object.keys(r).length>=20&&!r[k.id])return false;r[k.id]={state:'pending',publicKey:k.publicKey,expires:clock()+600000};write(r);return true;}
 function change(id,from,to){if(!idOk(id)||status(id)!==from)return false;const r=read();r[id]={...r[id],state:to};write(r);return true;}
 function challenge(id,action,reference,code){if(!idOk(id)||status(id)!=='approved'||!refOk(reference)||!['unlock','sale'].includes(action)||action==='unlock'&&code!==CODE)return null;for(const [n,c] of challenges)if(c.expires<=clock())challenges.delete(n);if(challenges.size>=10)return null;const nonce=hex(api.getRandomValues(new Uint8Array(16))),c={id,action,reference,nonce,expires:clock()+30000};challenges.set(nonce,c);return {...c};}
 async function verify(c,signature){const p=challenges.get(c?.nonce);if(!p)return false;challenges.delete(p.nonce);if(p.expires<=clock()||status(p.id)!=='approved'||Object.keys(p).some(k=>p[k]!==c[k]))return false;try{const pk=await api.subtle.importKey('jwk',{kty:'EC',crv:'P-256',...read()[p.id].publicKey},{name:'ECDSA',namedCurve:'P-256'},false,['verify']);return await api.subtle.verify({name:'ECDSA',hash:'SHA-256'},pk,signature,msg(p));}catch{return false;}}
 return {request,status,approve:id=>change(id,'pending','approved'),revoke:id=>change(id,'approved','revoked'),challenge,verify};
}
const allowed=()=>location.hostname!=='vishwakarma-enterprises.navodaya2152.workers.dev'&&['/cart-device-review.html','/device-owner-review.html'].includes(location.pathname);
const openDB=()=>new Promise((res,rej)=>{const r=indexedDB.open('ve-fictional-device-review-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('keys');r.onsuccess=()=>res(r.result);r.onerror=r.onblocked=()=>rej(Error('STORAGE'));});
async function keyRead(){const db=await openDB();try{return await new Promise((res,rej)=>{const r=db.transaction('keys').objectStore('keys').get('device');r.onsuccess=()=>res(r.result||null);r.onerror=()=>rej(Error('STORAGE'));});}finally{db.close();}}
async function keyWrite(key){const db=await openDB();try{await new Promise((res,rej)=>{const tx=db.transaction('keys','readwrite');tx.objectStore('keys').put(key,'device');tx.oncomplete=res;tx.onerror=tx.onabort=()=>rej(Error('STORAGE'));});}finally{db.close();}}
const $=id=>document.getElementById(id),reg=()=>authority(localStorage);
function note(v){if($('device-review-status'))$('device-review-status').textContent=v;}
async function refresh(){
 try{
  const k=await keyRead(),state=k?reg().status(k.id):'unknown';
  if(location.pathname==='/cart-device-review.html'){
   note(state==='approved'?'Billing device ready':'Staff billing requires one-time device setup.');
   return;
  }
  $('device-review-id').value=k?.id||'';
  $('owner-id').value=k?.id||'';
  $('device-request').disabled=state==='approved'||state==='pending'||state==='revoked';
  $('device-copy').disabled=!k;
  $('owner-approve').disabled=state!=='pending';
  $('owner-revoke').disabled=state!=='approved';
  note(state==='approved'?'Approved. No further approval is necessary on this browser.':state==='pending'?'Awaiting owner approval.':state==='revoked'?'Device revoked. Shop mode blocked.':state==='expired'?'Request expired. Request approval again.':'This device has not been set up.');
 }catch{note('Test browser storage unavailable. Shop mode blocked.');}
}
export function wire(){
 if(!allowed())return;
 if(location.pathname==='/device-owner-review.html'){
  $('device-request').addEventListener('click',async()=>{const b=$('device-request');b.disabled=true;try{let k=await keyRead();if(!k){k=await createKey();await keyWrite(k);}await reg().request(k);}catch{$('owner-result').textContent='Test registration failed.';}finally{await refresh();}});
  $('device-copy').addEventListener('click',async()=>{const e=$('device-review-id');if(!e.value)return;try{await navigator.clipboard.writeText(e.value);$('owner-result').textContent='Test device ID copied.';}catch{e.select();$('owner-result').textContent='Copy the selected ID.';}});
  const run=async action=>{try{const a=reg(),id=$('owner-id').value.trim(),ok=a[action](id);$('owner-result').textContent=ok?'Test device state: '+a.status(id):'No change. Check test device ID.';}catch{$('owner-result').textContent='Preview storage unavailable.';}await refresh();};
  $('owner-approve').addEventListener('click',()=>run('approve'));$('owner-revoke').addEventListener('click',()=>run('revoke'));
 }
 window.addEventListener('pageshow',refresh);window.addEventListener('storage',e=>{if(e.key===KEY)refresh();});refresh();
}
export function createDeviceReviewHandoff(totalForSale){
 let active=null;
 async function proof(k,action,reference,code){const a=reg(),c=a.challenge(k.id,action,reference,code);return !!c&&await a.verify(c,await sign(k,c));}
 return {async unlock(code,reference){active=null;if(!allowed())return {ok:false,code:'REVIEW_ONLY'};try{const k=await keyRead();if(!k||!await proof(k,'unlock',reference,code)){note('Staff code or device not authorized. Check device settings.');return {ok:false,code:'DEVICE_DENIED'};}active={k,reference};note('Shop mode active.');return {ok:true,paymentAvailable:true,walkInAvailable:true};}catch{note('Test authorization failed.');return {ok:false,code:'DEVICE_DENIED'};}},close(){active=null;},async completeSale(reference,payment){try{if(!allowed()||!active||active.reference!==reference||!await proof(active.k,'sale',reference))return {ok:false,code:'DEVICE_DENIED'};const total=totalForSale(),paid=payment.allocations.reduce((n,a)=>n+a.amount,0);if(!Number.isSafeInteger(total)||!Number.isSafeInteger(paid)||paid<0||paid>total)return {ok:false,code:'BAD_REQUEST'};return {ok:true,reference,totalPaise:total,paidPaise:paid,duePaise:total-paid};}catch{return {ok:false,code:'DEVICE_DENIED'};}}};
}

