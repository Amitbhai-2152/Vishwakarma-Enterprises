// Owner-only production pilot. No OneSignal SDK in the private tracking page; never accept a device ID from the browser.
const HOST='https://vishwakarma-enterprises.navodaya2152.workers.dev';
const validToken=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const copy={
 hi:{title:'ऑर्डर सूचना — प्रारंभिक परीक्षण',intro:'अपने पहले से जुड़े फोन पर सत्यापन कोड पाने के लिए दबाएँ। अभी स्थिति की सूचनाएँ शुरू नहीं हुई हैं।',begin:'सत्यापन कोड भेजें',code:'8 अक्षर का कोड',confirm:'सत्यापित करें',stop:'इस ऑर्डर की सूचनाएँ रोकें',pending:'फोन पर आया कोड दर्ज करें। कोड 5 मिनट तक मान्य है।',active:'इस ऑर्डर के लिए फोन सत्यापित है। स्वचालित सूचनाएँ अभी शुरू नहीं हैं।',stopped:'इस ऑर्डर की सूचनाएँ बंद हैं।',error:'अभी पूरा नहीं हुआ। कोड नहीं आया तो 5 मिनट बाद फिर प्रयास करें।',wait:'प्रतीक्षा करें…'},
 en:{title:'Order notifications — owner pilot',intro:'Request a verification code on your already subscribed phone. Automatic status notifications are not enabled yet.',begin:'Send verification code',code:'8-character code',confirm:'Verify',stop:'Stop notifications for this order',pending:'Enter the code shown on your phone. It expires after five minutes.',active:'Phone verified for this order. Automatic notifications are not enabled yet.',stopped:'Notifications for this order are off.',error:'Could not complete the request. If no code arrives, try again after five minutes.',wait:'Please wait…'}
};
export function createOrderPilot({page=location,doc=document,transport}={}){
 const noop={update(){}};
 if(page.origin!==HOST||page.pathname!=='/track.html'||page.search||typeof transport!=='function')return noop;
 const $=id=>doc.getElementById(id),panel=$('orderPushPilot'),title=$('orderPushTitle'),intro=$('orderPushIntro'),begin=$('orderPushBegin'),form=$('orderPushForm'),code=$('orderPushCode'),label=$('orderPushCodeLabel'),confirm=$('orderPushConfirm'),stop=$('orderPushStop'),msg=$('orderPushMessage');
 if(![panel,title,intro,begin,form,code,label,confirm,stop,msg].every(Boolean))return noop;
 let token='',revision=0,state='',busy=false,err=false;
 function render(){
  const t=copy[doc.documentElement.lang==='en'?'en':'hi'];panel.hidden=!token||!state;
  title.textContent=t.title;intro.textContent=t.intro;begin.textContent=t.begin;label.textContent=t.code;confirm.textContent=t.confirm;stop.textContent=t.stop;
  begin.hidden=state==='ACTIVE'||state==='PENDING';form.hidden=state!=='PENDING';stop.hidden=!['PENDING','ACTIVE'].includes(state);
  for(const el of [begin,code,confirm,stop])el.disabled=busy;
  msg.textContent=busy?t.wait:err?t.error:state==='PENDING'?t.pending:state==='ACTIVE'?t.active:state==='STOPPED'?t.stopped:'';
 }
 async function request(action,extra={}){
  const rev=revision,current=token;if(!current||busy)return;
  busy=true;err=false;render();
  try{
   const reply=await transport({version:1,mode:'PRODUCTION',action,token:current,...extra});
   if(rev!==revision)return;
   if(!reply||reply.ok!==true||reply.version!==1||reply.mode!=='PRODUCTION'||!['INACTIVE','PENDING','ACTIVE','STOPPED'].includes(reply.state))throw Error('Unavailable');
   if(reply.state==='PENDING'&&(!Number.isFinite(Date.parse(reply.expiresAt))||typeof reply.expiresAt!=='string'))throw Error('Unavailable');
   state=reply.state;code.value='';
  }catch{if(rev===revision&&action!=='push_status')err=true;}
  finally{if(rev===revision){busy=false;render();}}
 }
 begin.onclick=()=>request('push_begin');
 stop.onclick=()=>request('push_stop');
 form.onsubmit=e=>{e.preventDefault();const v=code.value.trim().toLowerCase();if(/^[a-f0-9]{8}$/.test(v))request('push_confirm',{code:v});};
 return {update(next,eligible){
  const wanted=eligible&&validToken(next)?next:'';
  if(wanted===token){render();return;}
  revision++;token=wanted;state='';busy=false;err=false;code.value='';render();if(token)request('push_status');
 }};
}
