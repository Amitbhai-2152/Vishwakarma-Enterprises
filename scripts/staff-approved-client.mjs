const SHOP='https://vishwakarma-enterprises.navodaya2152.workers.dev';
const ADMIN='https://leafy-panda-558fad.netlify.app';
const DB='ve-staff-approved-device-v1',KEY='billing-key';
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const enc=new TextEncoder();
const refOk=v=>typeof v==='string'&&/^VE-[0-9A-HJKMNP-TV-Z]{8}$/.test(v);
const isHex=(v,n)=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v);
const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const valid=k=>k&&k.privateKey?.type==='private'&&k.privateKey.extractable===false&&k.privateKey.algorithm?.name==='ECDSA'&&k.privateKey.algorithm?.namedCurve==='P-256'&&k.privateKey.usages?.includes('sign')&&[k.publicKey?.x,k.publicKey?.y].every(v=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v));
const live=()=>typeof location!=='undefined'&&location.origin===SHOP;
export const fingerprint=async(k,api=crypto)=>hex(await api.subtle.digest('SHA-256',enc.encode(k.publicKey.x+'.'+k.publicKey.y)));
export async function makeKey(api=crypto){
 const p=await api.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']),j=await api.subtle.exportKey('jwk',p.publicKey),k={privateKey:p.privateKey,publicKey:{x:j.x,y:j.y}};
 if(!valid(k))throw Error('DEVICE_KEY');return k;
}
function openDB(){if(!live())return Promise.reject(Error('PRODUCTION_ONLY'));return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('keys');r.onsuccess=()=>resolve(r.result);r.onerror=r.onblocked=()=>reject(Error('STORAGE'));});}
export async function readKey(){const db=await openDB();try{return await new Promise((resolve,reject)=>{const r=db.transaction('keys').objectStore('keys').get(KEY);r.onsuccess=()=>{if(r.result&&!valid(r.result))reject(Error('STORAGE'));else resolve(r.result||null);};r.onerror=()=>reject(Error('STORAGE'));});}finally{db.close();}}
export async function setupKey(){
 const existing=await readKey();if(existing)return existing;
 const k=await makeKey(),db=await openDB();
 try{await new Promise((resolve,reject)=>{const tx=db.transaction('keys','readwrite');tx.objectStore('keys').add(k,KEY);tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(Error('STORAGE'));});}catch{const winner=await readKey();if(winner)return winner;throw Error('STORAGE');}finally{db.close();}
 // Read back before showing a pairing key; never rely on an unpersisted key.
 const saved=await readKey();if(!saved)throw Error('STORAGE');return saved;
}
export async function requestDevice(body){
 if(!live())return {ok:false,code:'PRODUCTION_ONLY'};
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{const r=await fetch(ADMIN+'/api/admin-staff-devices',{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal});const d=await r.json();return r.ok&&d?.ok===true?d:{ok:false,code:typeof d?.code==='string'?d.code:'DEVICE_UNAVAILABLE'};}finally{clearTimeout(timer);}
}
const challengeOk=c=>c&&isHex(c.nonce,32)&&isHex(c.token,64)&&Number.isSafeInteger(c.expiresAt)&&c.expiresAt>0;
export async function unlockApprovedDevice(code,reference,{keyReader=readKey,request=requestDevice,api=crypto}={}){
 if(typeof code!=='string'||!/^STAFF-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/.test(code)||!refOk(reference))return {ok:false,code:'CODE'};
 try{
  const k=await keyReader();if(!valid(k))return {ok:false,code:'DEVICE_SETUP'};
  const id=await fingerprint(k,api),channel=hex(api.getRandomValues(new Uint8Array(16))),first=await request({action:'challenge',reference,channel,publicKey:k.publicKey});
  if(first?.ok!==true||!challengeOk(first.challenge))return {ok:false,code:first?.code||'DEVICE_DENIED'};
  const c=first.challenge,msg=['VE_DEVICE_UNLOCK_V1',id,reference,channel,c.nonce,c.expiresAt,c.token,code].join('\n');
  const signature=b64(await api.subtle.sign({name:'ECDSA',hash:'SHA-256'},k.privateKey,enc.encode(msg)));
  const d=await request({action:'unlock',publicKey:k.publicKey,reference,channel,challenge:c,code,signature});
  if(d?.ok!==true||d.reference!==reference||!isHex(d.grant,64)||!Number.isSafeInteger(d.expiresAt)||d.expiresAt<=0)return {ok:false,code:d?.code||'DEVICE_DENIED'};
  return {ok:true,credential:{reference,channel,publicKey:k.publicKey,privateKey:k.privateKey,grant:d.grant,expiresAt:d.expiresAt},paymentAvailable:d.paymentAvailable===true,walkInAvailable:d.walkInAvailable===true,...(d.serviceAvailable===true?{serviceAvailable:true}:{})};
 }catch{return {ok:false,code:'DEVICE_UNAVAILABLE'};}
}
