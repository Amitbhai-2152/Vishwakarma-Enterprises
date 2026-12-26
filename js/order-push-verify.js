// No OneSignal SDK, order token, or customer information on this page.
import {TRACKING_ENDPOINT,trackingEnabled} from './tracking-config.js';
const HOST='https://vishwakarma-enterprises.navodaya2152.workers.dev';
const validId=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v);
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
export async function verifyTap({page=location,storage,fetcher=fetch,endpoint=TRACKING_ENDPOINT,wait=ms=>new Promise(r=>setTimeout(r,ms)),now=()=>Date.now(),clearFragment=()=>history.replaceState(null,'',page.pathname),onRetry=()=>{}}={}){
 if(page.origin!==HOST||page.pathname!=='/order-notification-verify.html'||page.search||!trackingEnabled(page,'tap',endpoint))return 'UNAVAILABLE';
 const parts=page.hash.slice(1).split(':');if(parts.length!==2||!validId(parts[0])||!hex(parts[1]))return 'UNAVAILABLE';
 const [challengeId,tapProof]=parts,key='ve-order-push-ticket:'+challengeId;
 // Strip the one-use proof immediately, before any network request. It remains only in memory.
 try{clearFragment();}catch{return 'UNAVAILABLE';}
 let busy=false,finished=false;
 async function attempt(){
  if(busy||finished)return 'UNAVAILABLE';busy=true;
  try{
   // Parent may be resuming from suspension or waiting for the push_begin response.
   let record;for(let i=0;i<16;i++){try{record=JSON.parse(storage.getItem(key));}catch{}if(record)break;if(i<15)await wait(500);}
   if(!record||!hex(record.ticket)||!Number.isSafeInteger(record.expires)||now()>=record.expires||record.expires>now()+360000)return 'UNAVAILABLE';
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
   try{
    const response=await fetcher(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({version:1,mode:'PRODUCTION',action:'push_confirm_tap',challengeId,browserTicket:record.ticket,tapProof}),credentials:'omit',redirect:'follow',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
    if(!response.ok)return 'RETRY';const result=await response.json();
    if(result?.ok===true&&result.version===1&&result.mode==='PRODUCTION'&&result.state==='ACTIVE'){finished=true;try{storage.removeItem(key);}catch{}return 'ACTIVE';}
    return result?.code==='RETRY'?'RETRY':'UNAVAILABLE';
   }finally{clearTimeout(timer);}
  }catch{return 'RETRY';}finally{busy=false;}
 }
 onRetry(attempt);return attempt();
}
if(typeof document!=='undefined'){
 const heading=document.getElementById('title'),status=document.getElementById('status'),retry=document.getElementById('retry'),back=document.getElementById('back');
 function show(result){retry.hidden=!retry.onclick||(result!=='RETRY'&&result!=='UNAVAILABLE');back.hidden=false;
  if(result==='ACTIVE'){heading.textContent='ऑर्डर की सूचनाएँ चालू हैं / Order notifications enabled';status.textContent='फोन सत्यापित है। / Device verified.';}
  else{status.textContent='सत्यापन पूरा नहीं हुआ। उसी ब्राउज़र में मेरा ऑर्डर खोलें और सूचना का कोड डालें। / Open the original order in the same browser and enter the notification code if retry fails.';}
 }
 back.onclick=()=>location.assign(HOST+'/track.html');
 let storage;try{storage=window.localStorage;}catch{}
 verifyTap({storage,onRetry:attempt=>{retry.onclick=async()=>{retry.disabled=true;status.textContent='प्रतीक्षा करें… / Please wait…';show(await attempt());retry.disabled=false;};}}).then(show);
}
