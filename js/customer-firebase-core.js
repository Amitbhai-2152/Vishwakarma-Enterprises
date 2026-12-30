export const ORIGIN='https://vishwakarma-enterprises.navodaya2152.workers.dev';
export const ENDPOINT='https://ve-fcm-customer-enrollment.navodaya2152.workers.dev/api/customer-enrollment';
export const STORAGE='ve-customer-fid-consent-v1',CONSENT='shop-offers-fcm-v1';
export const SCOPE=ORIGIN+'/push/firebase/',WORKER=SCOPE+'firebase-messaging-sw.js';
const hex64=/^[a-f0-9]{64}$/,states=new Set(['not_registered','reserved','pending_verification','revoked','expired']);
export const validFid=s=>typeof s==='string'&&s.length>0&&new TextEncoder().encode(s).length<=1024&&!/[\s\u0000-\u001f\u007f]/u.test(s)&&!/[\ud800-\udfff]/u.test(s);
export const newRecord=()=>({capability:Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join(''),intent:'on',beginAt:0});
export const validRecord=r=>r&&Object.keys(r).length===3&&typeof r.capability==='string'&&hex64.test(r.capability)&&['on','off'].includes(r.intent)&&Number.isSafeInteger(r.beginAt)&&r.beginAt>=0;
export function readRecord(storage){const raw=storage.getItem(STORAGE);if(raw===null)return null;const r=JSON.parse(raw);if(!validRecord(r))throw Error('LOCAL_STATE');return r;}
export function writeRecord(storage,r){if(r===null)storage.removeItem(STORAGE);else{if(!validRecord(r))throw Error('LOCAL_STATE');storage.setItem(STORAGE,JSON.stringify(r));}}
export function canForgetAfterRevoke(record,state,now){
 if(!validRecord(record)||record.intent!=='off'||!Number.isSafeInteger(now))return false;
 // An unknown revoke cannot prove an in-flight BEGIN did not reserve a slot. Retain off
 // for > reservation TTL + API deadline, or until the backend reports revoked.
 return state==='revoked'||(state==='not_registered'&&(record.beginAt===0||now-record.beginAt>=660000));
}
const safeCodes=new Set(['CUSTOMER_ENROLLMENT_DISABLED','ENROLLMENT_PAUSED','RATE_LIMIT','RECONSENT_REQUIRED','REGISTRATION_UNAVAILABLE','CHALLENGE_REQUIRED','CHALLENGE_UNAVAILABLE','UNAVAILABLE','BAD_REQUEST','ORIGIN']);
export async function request({origin,action,record,captcha,fid,fetcher=fetch}){
 if(origin!==ORIGIN||!validRecord(record)||!['begin','register','status','revoke'].includes(action))throw Error('CONFIG');
 if(['begin','register'].includes(action)&&record.intent!=='on')throw Error('LOCAL_STATE');
 if(action==='revoke'&&record.intent!=='off')throw Error('LOCAL_STATE');
 if(action==='begin'&&(typeof captcha!=='string'||!captcha||captcha.length>2048||/[^\x21-\x7e]/.test(captcha)))throw Error('CHALLENGE_REQUIRED');
 if(action==='register'&&!validFid(fid))throw Error('FID_INVALID');
 const body={action,capability:record.capability,...(action==='begin'?{consent:CONSENT,captcha}:action==='register'?{consent:CONSENT,identifierKind:'fid',fid}:{})};
 const response=await fetcher(ENDPOINT,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
 let d;try{d=await response.json();}catch{throw Error('UNAVAILABLE');}
 if(!response.ok||d?.ok!==true)throw Error(safeCodes.has(d?.code)?d.code:'UNAVAILABLE');
 if(!states.has(d.state)||d.eligible!==false||typeof d.canBegin!=='boolean'||typeof d.canRegister!=='boolean')throw Error('UNAVAILABLE');
 if(d.canBegin&&d.state!=='not_registered'||d.canRegister&&d.state!=='reserved')throw Error('UNAVAILABLE');
 return {state:d.state,eligible:false,canBegin:d.canBegin,canRegister:d.canRegister};
}
export const hasFidApi=m=>['register','onRegistered','unregister','onUnregistered','onMessage','isSupported','getMessaging'].every(k=>typeof m?.[k]==='function');
export async function obtainFid(m,instance,reg,vapidKey,{timeoutMs=15000}={}){
 if(!hasFidApi(m)||reg?.scope!==SCOPE||reg.active?.scriptURL!==WORKER)throw Error('FID_UNSUPPORTED');
 let off,timer;try{
  const event=new Promise((resolve,reject)=>{off=m.onRegistered(instance,f=>validFid(f)?resolve(f):reject(Error('FID_INVALID')));});
  const initiated=Promise.resolve().then(()=>m.register(instance,{serviceWorkerRegistration:reg,vapidKey}));
  const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('FID_TIMEOUT')),timeoutMs);});
  const [fid]=await Promise.race([Promise.all([event,initiated]),deadline]);return fid;
 }finally{clearTimeout(timer);if(typeof off==='function')off();}
}
