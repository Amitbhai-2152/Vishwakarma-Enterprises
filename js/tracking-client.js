// TEST-only Phase 7C client; never use real customer info on a shared preview host.
export const TEST_TRACKING_ENDPOINT='https://script.google.com/macros/s/AKfycbwgEaTa6nFcDPZeGTFrjcDvcysjw_TzGc5W7DXWYg-LvpvInF-0QUqbCMTu-nfn_dI4sQ/exec';
export const TEST_REGISTER_ENDPOINT='https://script.google.com/macros/s/AKfycbyeSR0naFflDahxOgoua1HZFDUiw-Hbg7z4KTfaVnx8-8hh4fqcqvdTASi0L4SdiZ_jRQ/exec';
export const prefix='ve-phase7c-TEST-tracking-v1:';
export const validRef=v=>typeof v==='string'&&/^VE-[0-9A-HJKMNP-TV-Z]{8}$/.test(v);
export const validToken=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const validProof=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
const iso=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const exact=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(v,k));
const amount=v=>Number.isSafeInteger(v)&&v>=0&&v<=100000000000;
const fail=code=>Object.assign(new Error(code),{code});
const root=/^\/Amitbhai-2152\/Vishwakarma-Enterprises\/[a-f0-9]{40}\/(cart|track-test)\.html$/;
export function testPage(page=location,kind){
  const m=root.exec(page.pathname);
  return page.origin==='https://raw.githack.com'&&!!m&&(!kind||m[1]===kind)&&new URLSearchParams(page.search).get('tracking-test')==='1';
}
export function trackingLink(token,page=location){
  if(!testPage(page)||!validToken(token))throw fail('UNAVAILABLE');
  const u=new URL('track-test.html',page.href);u.search='?tracking-test=1';u.hash=token;return u.href;
}
export function savedListLink(page=location){
  if(!testPage(page))throw fail('UNAVAILABLE');
  const u=new URL('track-test.html',page.href);u.search='?tracking-test=1';u.hash='';return u.href;
}
export async function sha256(value,random=globalThis.crypto){
  const b=await random.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
}
export function newToken(random=globalThis.crypto){
  return Array.from(random.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
}
function next(status,method){
  if(status==='UNCONFIRMED')return ['CONFIRMED','CANCELLED'];
  if(status==='CONFIRMED')return [method==='pickup'?'READY':'OUT_FOR_DELIVERY','CANCELLED'];
  if(status==='READY'||status==='OUT_FOR_DELIVERY')return ['COMPLETED','CANCELLED'];
  return [];
}
function envelope(data){
  if(!data||data.version!==1||data.mode!=='TEST')throw fail('RETRY');
  if(data.ok===false&&exact(data,['ok','version','mode','code']))throw fail(data.code==='UNAVAILABLE'?'UNAVAILABLE':'RETRY');
  if(data.ok!==true)throw fail('RETRY');
  return data;
}
export function validateEnrol(data,reference){
  envelope(data);
  if(!exact(data,['ok','version','mode','reference','expiresAt'])||data.reference!==reference||!validRef(data.reference)||!iso(data.expiresAt))throw fail('RETRY');
  return data;
}
export function validateLookup(data){
  envelope(data);
  if(!exact(data,['ok','version','mode','expiresAt','order'])||!iso(data.expiresAt))throw fail('RETRY');
  const o=data.order;
  if(!exact(o,['reference','method','status','registeredAt','updatedAt','milestones','confirmed'])||!validRef(o.reference)||!['pickup','delivery'].includes(o.method)||!iso(o.registeredAt)||!iso(o.updatedAt)||!Array.isArray(o.milestones)||!o.milestones.length||o.milestones.length>4)throw fail('RETRY');
  let prev=null,at=null;
  for(const m of o.milestones){
    if(!exact(m,['status','at'])||!iso(m.at)||(!prev?(m.status!=='UNCONFIRMED'||m.at!==o.registeredAt):(!next(prev,o.method).includes(m.status)||m.at<at)))throw fail('RETRY');
    prev=m.status;at=m.at;
  }
  if(o.status!==prev||o.updatedAt!==at||o.updatedAt>data.expiresAt)throw fail('RETRY');
  const c=o.confirmed;
  if(['UNCONFIRMED','CANCELLED'].includes(o.status)){if(c!==null)throw fail('RETRY');}
  else if(!exact(c,['itemsPaise','deliveryPaise','totalPaise'])||!amount(c.itemsPaise)||!amount(c.deliveryPaise)||!amount(c.totalPaise)||c.itemsPaise+c.deliveryPaise!==c.totalPaise||(o.method==='pickup'&&c.deliveryPaise!==0))throw fail('RETRY');
  return data;
}
export function createTransport({page=location,fetcher=fetch,timeout=12000}={}){
  return async body=>{
    if(!testPage(page))throw fail('UNAVAILABLE');
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
    try{
      const response=await fetcher(TEST_TRACKING_ENDPOINT,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body),credentials:'omit',redirect:'follow',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
      if(!response.ok)throw fail('RETRY');return await response.json();
    }catch(e){throw fail('RETRY');}finally{clearTimeout(timer);}
  };
}
export function validAck(ack,reference,proof){
  return validRef(reference)&&validProof(proof)&&ack?.ok===true&&ack.version===1&&ack.status==='registered'&&ack.reference===reference&&ack.requestId===proof;
}
// A dedicated lock coordinates reservation before any network call. IndexedDB
// fallback holds the mutex across a synchronous localStorage read/write.
export function storageLock(task){
  if(globalThis.navigator?.locks?.request)return navigator.locks.request('ve-phase7c-TEST-tracking-lock-v1',task);
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(fail('STORAGE'));return;}
    const req=indexedDB.open('ve-phase7c-TEST-tracking-lock-v1',1);let finished=false;
    const timer=setTimeout(()=>end(null,fail('STORAGE')),5000);
    function end(value,error){if(finished)return;finished=true;clearTimeout(timer);error?reject(error):resolve(value);}
    req.onupgradeneeded=()=>req.result.createObjectStore('mutex');
    req.onerror=req.onblocked=()=>end(null,fail('STORAGE'));
    req.onsuccess=()=>{
      const db=req.result;if(finished){db.close();return;}
      let tx;try{tx=db.transaction('mutex','readwrite');}catch{db.close();end(null,fail('STORAGE'));return;}
      const gate=tx.objectStore('mutex').get('lock');let result,error;
      gate.onsuccess=()=>{if(finished){tx.abort();return;}try{result=task();}catch(e){error=e;tx.abort();}};
      tx.oncomplete=()=>{db.close();end(result);};tx.onabort=tx.onerror=()=>{db.close();end(null,error||fail('STORAGE'));};
    };
  });
}
export function createTrackingStore({storage,transport,lock=storageLock,random=globalThis.crypto,now=()=>Date.now()}){
  const inFlight=new Map(),key=ref=>prefix+ref;
  function read(ref){
    if(!validRef(ref))return null;
    try{
      const raw=storage.getItem(key(ref));if(raw===null)return null;const v=JSON.parse(raw);
      if(!v||v.reference!==ref||!validToken(v.token)||!Number.isSafeInteger(v.createdAt)||v.createdAt<0)return null;
      if(v.state==='pending'&&validProof(v.proof)&&v.expiresAt===null&&exact(v,['reference','token','createdAt','state','proof','expiresAt']))return v;
      if(v.state==='ready'&&iso(v.expiresAt)&&exact(v,['reference','token','createdAt','state','expiresAt']))return v;
    }catch{}return null;
  }
  function put(v){storage.setItem(key(v.reference),JSON.stringify(v));const check=read(v.reference);if(!check||check.token!==v.token||check.state!==v.state)throw fail('STORAGE');return check;}
  async function reserve(ack,ref,proof){
    if(!validAck(ack,ref,proof))throw fail('UNAVAILABLE');
    return lock(()=>{
      const existing=read(ref);
      if(existing){if(existing.state==='pending'&&existing.proof!==proof)throw fail('UNAVAILABLE');return existing;}
      // Invalid/corrupt existing state must not silently replace a token.
      if(storage.getItem(key(ref))!==null)throw fail('STORAGE');
      return put({reference:ref,token:newToken(random),createdAt:now(),state:'pending',proof,expiresAt:null});
    });
  }
  function list(){
    try{
      const refs=[];for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k?.startsWith(prefix)){const v=read(k.slice(prefix.length));if(v)refs.push(v);}}
      return refs.sort((a,b)=>b.createdAt-a.createdAt);
    }catch{return [];}
  }
  async function activate(entry){
    const current=read(entry.reference);
    if(!current||current.token!==entry.token)throw fail('STORAGE');
    if(current.state==='ready')return current;
    if(inFlight.has(entry.reference))return inFlight.get(entry.reference);
    const work=(async()=>{
      const tokenHash=await sha256(current.token,random);
      const result=validateEnrol(await transport({version:1,action:'enrol',reference:current.reference,requestId:current.proof,tokenHash}),current.reference);
      return lock(()=>{
        const prior=read(current.reference);
        if(!prior||prior.token!==current.token)throw fail('STORAGE');
        if(prior.state==='ready')return prior;
        // Once acknowledged, discard the registration proof from storage.
        return put({reference:prior.reference,token:prior.token,createdAt:prior.createdAt,state:'ready',expiresAt:result.expiresAt});
      });
    })();
    inFlight.set(entry.reference,work);
    try{return await work;}finally{if(inFlight.get(entry.reference)===work)inFlight.delete(entry.reference);}
  }
  async function provision(ack,ref,proof){const entry=await reserve(ack,ref,proof);return activate(entry);}
  async function lookup(token){if(!validToken(token))throw fail('UNAVAILABLE');return validateLookup(await transport({version:1,action:'lookup',token}));}
  async function keep(token,result){
    const data=validateLookup(result),ref=data.order.reference;
    if(!validToken(token))throw fail('UNAVAILABLE');
    return lock(()=>{
      const existing=read(ref);
      if(existing?.token!==undefined&&existing.token!==token)throw fail('UNAVAILABLE');
      return put({reference:ref,token,createdAt:existing?.createdAt??now(),state:'ready',expiresAt:data.expiresAt});
    });
  }
  async function forget(ref){if(!validRef(ref))return;return lock(()=>storage.removeItem(key(ref)));}
  return {read,list,reserve,activate,provision,lookup,keep,forget};
}
