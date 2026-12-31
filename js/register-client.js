import {cleanRegistration,publicAck,verifyRegistration,registerDecision,makeRegisterRow,REG_LIMITS} from './register-core.js?v=phase12a3b';
export const demoRegisterKey='ve-private-register-demo-v1';
export const validRegisterEndpoint=v=>typeof v==='string'&&/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(v);
export const requestId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
export function matchingAck(ack,payload){
  return ack?.ok===true&&ack.version===1&&(payload.version!==2||ack.pickupAddressSaved===true)&&(payload.version!==3||ack.deliveryPricingSaved===true)&&(payload.version!==4||ack.walkInSaved===true)&&ack.status==='registered'&&ack.reference===payload.estimate.reference&&ack.requestId===payload.requestId;
}
export async function sendRegistration(endpoint,payload){
  if(!validRegisterEndpoint(endpoint))throw Error('REGISTER_UNAVAILABLE');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),25000);
  try{
    const body=JSON.stringify(payload);
    if(body.length>REG_LIMITS.body)throw Error('BAD_REQUEST');
    const response=await fetch(endpoint,{method:'POST',body,headers:{'Content-Type':'text/plain;charset=UTF-8'},credentials:'omit',redirect:'follow',cache:'no-store',signal:controller.signal});
    if(!response.ok)throw Error('RETRY');
    const data=await response.json();
    if(matchingAck(data,payload))return data;
    if(data?.ok===false&&typeof data.code==='string')return data;
    throw Error('RETRY');
  }finally{clearTimeout(timer);}
}
export async function digest(value){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
}
// The sample register deliberately uses session storage, no Google or network.
export async function demoRegistration(payload,products,rules,deliverySettings,globalMinPaise){
  const request=cleanRegistration(payload);
  const key=await digest(request.requestId),hash=await digest(JSON.stringify(request));
  const rows=JSON.parse(sessionStorage.getItem(demoRegisterKey)||'[]');
  const now=Date.now(),decision=registerDecision(rows,request,key,hash,now);
  if(!decision.existing){
    const verified=verifyRegistration(request,products,rules,now,deliverySettings,globalMinPaise);
    rows.push(makeRegisterRow(verified,decision.sequence,key,hash,now));
    sessionStorage.setItem(demoRegisterKey,JSON.stringify(rows));
  }
  return publicAck(request);
}
