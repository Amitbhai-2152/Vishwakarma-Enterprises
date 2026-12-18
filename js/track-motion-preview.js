import {showOrderScene,clearOrderScene} from './order-scenes.js?v=7f';
'use strict';
// Phase 7A: isolated design preview. No API calls, customer data, credentials,
// persistent storage, or writes. Only an explicit demo=1 can render sample data.
const $=id=>document.getElementById(id);
const qs=new URLSearchParams(location.search);
const demo=qs.get('demo')==='1' && !location.hash;
const COPY={
 hi:{
 location:'कजपा, औरंगाबाद · बिहार',heading:'मेरा ऑर्डर',subheading:'अपने ऑर्डर की जानकारी आसानी से देखें।',myOrders:'मेरे ऑर्डर',
 notLive:'ऑर्डर ट्रैकिंग अभी शुरू नहीं हुई है।',notLiveText:'यह सुविधा अभी तैयार हो रही है। उपलब्ध होने पर दुकान से मिला निजी लिंक खोलें।',viewDemo:'नमूना देखें',
 preview:'डिज़ाइन नमूना · वास्तविक ऑर्डर नहीं',previewText:'सभी विवरण काल्पनिक हैं। कोई जानकारी Google Sheets या WhatsApp पर नहीं भेजी जाएगी।',tryDemo:'नमूना बदलें',reset:'फिर से शुरू करें',methodLabel:'सामान प्राप्त करने का तरीका',methodLabelShort:'प्राप्त करने का तरीका',stateLabel:'ऑर्डर की स्थिति',
 current:'अभी की स्थिति',lastUpdate:'आखिरी बदलाव',refresh:'फिर से देखें',refreshing:'देख रहे हैं…',progress:'ऑर्डर की यात्रा',details:'ऑर्डर की जानकारी',reference:'ऑर्डर रेफरेंस',copy:'कॉपी',registered:'अनुरोध दर्ज हुआ',
 saveTitle:'बाद में भी स्थिति देखें',saveText:'लिंक अपने फोन में रख लें। दोबारा देखने के लिए खाते की जरूरत नहीं होगी।',saveButton:'नमूना लिंक कॉपी करें',saveDevice:'मेरे ऑर्डर में रखें',savedDevice:'मेरे ऑर्डर में रखा गया',privateNote:'असली निजी लिंक किसी अनजान व्यक्ति को न भेजें।',
 helpTitle:'कोई सहायता चाहिए?',helpText:'ऑर्डर रेफरेंस बताकर दुकान से स्थिति पूछ सकेंगे।',support:'सहायता का नमूना',retry:'दोबारा कोशिश करें',returnSample:'नमूना ऑर्डर देखें',footerNote:'ऑर्डर की स्थिति, भुगतान की रसीद नहीं है।',
 delivery:'होम डिलीवरी',pickup:'दुकान से प्राप्त करें', UNCONFIRMED:'दुकान की पुष्टि बाकी',CONFIRMED:'ऑर्डर पक्का हुआ',READY:'सामान तैयार है',OUT_FOR_DELIVERY:'सामान भेज दिया गया',COMPLETED:'ऑर्डर पूरा हुआ',CANCELLED:'ऑर्डर रद्द हुआ',
 unconfirmedMsg:'आपका अनुरोध दर्ज हो गया है। दुकान कीमत और उपलब्धता देखकर ऑर्डर की पुष्टि करेगी। अगर WhatsApp संदेश अभी नहीं भेजा है, तो पहले उसे भेजें।',
 confirmedMsg:'दुकान ने आपके ऑर्डर की पुष्टि कर दी है। अब सामान तैयार किया जा रहा है।',
 readyMsg:'आपका सामान तैयार है। दुकान से प्राप्त करने के लिए संपर्क करें।',
 dispatchedMsg:'आपका सामान डिलीवरी के लिए निकल चुका है। समय की जानकारी के लिए दुकान से संपर्क करें।',
 completedMsg:'दुकान ने ऑर्डर को पूरा दर्ज किया है। खरीदारी के लिए धन्यवाद!',cancelledMsg:'दुकान ने इस ऑर्डर को रद्द दर्ज किया है। अधिक जानकारी के लिए दुकान से संपर्क करें।',
 notYet:'अभी बाकी है।',requestedStep:'अनुरोध दर्ज',requestedDesc:'आपकी सामान की सूची दर्ज हुई।',confirmedStep:'ऑर्डर पक्का',confirmedDesc:'कीमत और उपलब्धता की पुष्टि।',
 pickupStep:'सामान तैयार',pickupDesc:'दुकान से लेने के लिए तैयार।',deliveryStep:'डिलीवरी के लिए निकला',deliveryDesc:'सामान आपके पते की ओर।',completedStep:'ऑर्डर पूरा',completedDesc:'दुकान ने पूरा दर्ज किया।',cancelledStep:'ऑर्डर रद्द',cancelledDesc:'अब यह ऑर्डर आगे नहीं बढ़ेगा।',
 done:'पूरा',step:'चरण',amountTitle:'पक्का किया गया मूल्य',itemsAmount:'सामान (छूट के बाद)',deliveryFee:'डिलीवरी शुल्क',total:'कुल राशि',amountNote:'यह तय राशि है, भुगतान की रसीद नहीं।',amountPending:'कीमत की पुष्टि बाकी',amountPendingText:'दुकान कीमत तय करने के बाद कुल राशि यहाँ दिखेगी।',amountCancelled:'ऑर्डर रद्द है',amountCancelledText:'इस नमूने में कोई देय राशि नहीं दिखाई जा रही है।',
 LOADING:'लोड हो रहा है',ERROR:'कनेक्शन में समस्या',INVALID:'लिंक उपलब्ध नहीं',loadingTitle:'ऑर्डर की जानकारी देख रहे हैं…',loadingText:'थोड़ी देर प्रतीक्षा करें।',errorTitle:'अभी जानकारी नहीं मिल सकी',errorText:'इंटरनेट कनेक्शन देखकर फिर से कोशिश करें। इससे आपका ऑर्डर नहीं बदलेगा।',invalidTitle:'यह लिंक उपलब्ध नहीं है',invalidText:'दुकान से मिला निजी लिंक फिर से खोलें। जरूरत हो तो दुकान से संपर्क करें।',
 copied:'नमूना रेफरेंस कॉपी हुआ।',copiedLink:'नमूना लिंक कॉपी हुआ।',copyFallback:'नीचे दिया नमूना टेक्स्ट चुनकर कॉपी करें।',copyTitle:'कॉपी करें',saved:'नमूना इस पेज की सूची में रखा गया।',refreshDone:'नमूना स्थिति देख ली गई।',removed:'नमूना सूची साफ हो गई।',
 savedTitle:'मेरे ऑर्डर',savedText:'यह नमूना सूची केवल इस पेज के खुले रहने तक है। असली सुविधा में निजी लिंक अपने फोन पर रख सकेंगे।',savedEmpty:'अभी कोई नमूना नहीं रखा गया है।',viewSaved:'नमूना ऑर्डर खोलें',clearSaved:'नमूना सूची साफ करें',supportTitle:'दुकान से सहायता',supportText:'असली सुविधा में अपना ऑर्डर रेफरेंस बताकर दुकान से संपर्क कर पाएँगे। यह नमूना किसी को संदेश नहीं भेजता।',supportCopied:'नमूना संदेश कॉपी हुआ।',sampleMessage:'नमस्ते, मुझे नमूना ऑर्डर VE-DEMO7A01 की स्थिति जाननी है।',close:'बंद करें',savedOpenLabel:'मेरे ऑर्डर खोलें',
 },
 en:{
 location:'Kajpa, Aurangabad · Bihar',heading:'My order',subheading:'Check your order status without an account.',myOrders:'My orders',
 notLive:'Order tracking is not live yet.',notLiveText:'This feature is being prepared. When available, open the private link provided by the shop.',viewDemo:'View sample',
 preview:'Design preview · Not a real order',previewText:'All details are fictional. Nothing is sent to Google Sheets or WhatsApp.',tryDemo:'Try sample states',reset:'Reset sample',methodLabel:'Fulfilment method',methodLabelShort:'Fulfilment',stateLabel:'Order status',
 current:'Current status',lastUpdate:'Last change',refresh:'Refresh',refreshing:'Checking…',progress:'Order progress',details:'Order details',reference:'Order reference',copy:'Copy',registered:'Request registered',
 saveTitle:'Check again later',saveText:'Keep the link on your phone. You will not need an account to view it again.',saveButton:'Copy sample link',saveDevice:'Keep in My orders',savedDevice:'Kept in My orders',privateNote:'Do not share an actual private link with strangers.',
 helpTitle:'Need some help?',helpText:'You will be able to contact the shop with your order reference.',support:'Preview help',retry:'Try again',returnSample:'View sample order',footerNote:'Order status is not a payment receipt.',
 delivery:'Home delivery',pickup:'Store pickup',UNCONFIRMED:'Awaiting confirmation',CONFIRMED:'Order confirmed',READY:'Ready for pickup',OUT_FOR_DELIVERY:'Out for delivery',COMPLETED:'Order completed',CANCELLED:'Order cancelled',
 unconfirmedMsg:'Your request has been registered. The shop will check prices and availability before confirming. Send your WhatsApp message if you have not already done so.',
 confirmedMsg:'The shop has confirmed your order. Your items are being prepared.',readyMsg:'Your items are ready. Contact the shop to arrange pickup.',dispatchedMsg:'Your items are out for delivery. Contact the shop for timing.',completedMsg:'The shop has marked your order completed. Thank you for shopping with us!',cancelledMsg:'The shop has marked this order cancelled. Contact the shop for more information.',
 notYet:'Not yet reached.',requestedStep:'Request registered',requestedDesc:'Your item list was registered.',confirmedStep:'Order confirmed',confirmedDesc:'Prices and availability confirmed.',pickupStep:'Ready for pickup',pickupDesc:'Items ready to collect from the shop.',deliveryStep:'Out for delivery',deliveryDesc:'Items dispatched for delivery.',completedStep:'Order completed',completedDesc:'Marked completed by the shop.',cancelledStep:'Order cancelled',cancelledDesc:'This order will not progress further.',
 done:'Complete',step:'Step',amountTitle:'Confirmed amount',itemsAmount:'Items (after discount)',deliveryFee:'Delivery fee',total:'Total amount',amountNote:'This is the agreed amount, not a payment receipt.',amountPending:'Price confirmation pending',amountPendingText:'The total will appear after the shop confirms the price.',amountCancelled:'Order cancelled',amountCancelledText:'No amount due is shown for this sample.',
 LOADING:'Loading',ERROR:'Connection problem',INVALID:'Link unavailable',loadingTitle:'Checking your order…',loadingText:'Please wait a moment.',errorTitle:'Could not load your order',errorText:'Check your connection and try again. This will not change your order.',invalidTitle:'This link is unavailable',invalidText:'Open the private link provided by the shop again, or contact the shop for help.',
 copied:'Sample reference copied.',copiedLink:'Sample link copied.',copyFallback:'Select and copy the sample text below.',copyTitle:'Copy text',saved:'Sample kept in this page’s list.',refreshDone:'Sample status checked.',removed:'Sample list cleared.',
 savedTitle:'My orders',savedText:'This sample list lasts only while this page is open. In the live feature, you will be able to keep private links on your device.',savedEmpty:'No sample orders saved yet.',viewSaved:'Open sample order',clearSaved:'Clear sample list',supportTitle:'Contact the shop',supportText:'In the live feature, you can contact the shop using your order reference. This preview does not send any message.',supportCopied:'Sample message copied.',sampleMessage:'Hello, I would like to check the status of sample order VE-DEMO7A01.',close:'Close',savedOpenLabel:'Open My orders',
 }
};
const ref='VE-DEMO7A01'; // intentionally not a valid production reference
const validMethods=['delivery','pickup'];
const statesFor=m=>['UNCONFIRMED','CONFIRMED',m==='pickup'?'READY':'OUT_FOR_DELIVERY','COMPLETED','CANCELLED','LOADING','ERROR','INVALID'];
let lang=qs.get('lang')==='en'?'en':'hi',method=validMethods.includes(qs.get('method'))?qs.get('method'):'delivery';
let state=statesFor(method).includes(qs.get('state'))?qs.get('state'):'CONFIRMED';
let saved=null,checking=false,refreshTimer=0,toastTimer=0,returnFocus=null;
const t=k=>COPY[lang][k]||k;
const text=(id,value)=>{$(id).textContent=value};
const el=(tag,txt='',cls='')=>{const n=document.createElement(tag);n.textContent=txt;if(cls)n.className=cls;return n;};
const replace=(node,...children)=>{node.textContent='';for(const child of children)node.appendChild(child);};
const money=paise=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2,minimumFractionDigits:2}).format(paise/100);
const iso=['2026-12-18T04:30:00Z','2026-12-18T04:45:00Z','2026-12-18T05:15:00Z','2026-12-18T06:15:00Z'];
function formatDate(value){return new Intl.DateTimeFormat(lang==='hi'?'hi-IN':'en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(new Date(value))+' IST';}
const tone={UNCONFIRMED:'amber',CONFIRMED:'green',READY:'violet',OUT_FOR_DELIVERY:'blue',COMPLETED:'green',CANCELLED:'red'};
const message={UNCONFIRMED:'unconfirmedMsg',CONFIRMED:'confirmedMsg',READY:'readyMsg',OUT_FOR_DELIVERY:'dispatchedMsg',COMPLETED:'completedMsg',CANCELLED:'cancelledMsg'};
const paths={
 UNCONFIRMED:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 CONFIRMED:'<path d="M4 12.5l5 5L20 6.5"/><circle cx="12" cy="12" r="10"/>',
 READY:'<path d="M3 8l9-5 9 5v10l-9 5-9-5zM3 8l9 5 9-5M12 13v10M8 5l9 5"/>',
 OUT_FOR_DELIVERY:'<path d="M2 5h12v12H2zM14 9h4l4 4v4h-8M2 17h2m5 0h7m5 0h1"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="18.5" cy="18" r="2.5"/>',
 COMPLETED:'<circle cx="12" cy="12" r="10"/><path d="m7 12 3.5 3.5L17 8"/>',
 CANCELLED:'<circle cx="12" cy="12" r="10"/><path d="m8 8 8 8m0-8-8 8"/>'
};
function syncText(){
 document.documentElement.lang=lang;document.title=t('heading')+' · Vishwakarma Enterprises';
 for(const n of document.querySelectorAll('[data-t]'))n.textContent=t(n.dataset.t);
 $('language').querySelector('b').textContent=lang==='hi'?'English':'हिन्दी';
 $('language').setAttribute('aria-label',lang==='hi'?'Switch to English':'हिन्दी में देखें');
 $('savedOpen').setAttribute('aria-label',t('savedOpenLabel'));$('copyRef').setAttribute('aria-label',t('copy')+' · '+t('reference'));
 $('closeModal').setAttribute('aria-label',t('close'));
}
function syncControls(){
 for(const option of $('method').options)option.textContent=t(option.value);
 $('method').value=method;
 replace($('state'),...statesFor(method).map(s=>{const o=el('option',t(s));o.value=s;return o;}));$('state').value=state;
 updateSave();
}
function renderTimeline(){
 const steps=[
 ['UNCONFIRMED','requestedStep','requestedDesc'],
 ['CONFIRMED','confirmedStep','confirmedDesc'],
 method==='pickup'?['READY','pickupStep','pickupDesc']:['OUT_FOR_DELIVERY','deliveryStep','deliveryDesc'],
 ['COMPLETED','completedStep','completedDesc']
 ];
 // The sample cancellation represents cancellation directly after registration.
 // Do not fabricate intermediate completed milestones for cancelled orders.
 const active=steps.findIndex(s=>s[0]===state);
 const list=state==='CANCELLED'?[steps[0],['CANCELLED','cancelledStep','cancelledDesc']]:steps;
 text('stepCount',state==='CANCELLED'?'':state==='COMPLETED'?t('done'):t('step')+' '+(active+1)+' / 4');
 replace($('timeline'),...list.map(([key,title,desc],i)=>{
  const current=key===state,done=state==='CANCELLED'?i===0:i<active||state==='COMPLETED';
  const li=el('li','', 'step '+(current?'current ':done?'done ':'pending ')+(key==='CANCELLED'?'cancel':''));
  if(current)li.setAttribute('aria-current','step');
  const dot=el('span',key==='CANCELLED'?'×':done?'✓':String(i+1),'step-dot');dot.setAttribute('aria-hidden','true');
  const body=el('div');body.append(el('h3',t(title)),el('p',t(desc)));
  if(!current&&!done){body.querySelector('p').textContent=t('notYet');}if(current||done){const time=el('time',formatDate(iso[i]));time.dateTime=iso[i];body.append(time);}
  li.append(dot,body);return li;
 }));
}
function renderAmount(){
 const area=$('amountArea');replace(area);
 if(state==='UNCONFIRMED'||state==='CANCELLED'){
  const card=el('div','','pending-amount');card.append(el('strong',t(state==='CANCELLED'?'amountCancelled':'amountPending')),el('p',t(state==='CANCELLED'?'amountCancelledText':'amountPendingText')));area.append(card);return;
 }
 const item=245000,fee=method==='delivery'?15000:0;
 area.append(el('h3',t('amountTitle'),'amount-title'));
 for(const [key,value] of [['itemsAmount',item],['deliveryFee',fee]]){const row=el('div','','fee-row');row.append(el('span',t(key)),el('strong',money(value)));area.append(row);}
 const total=el('div','','total');total.append(el('span',t('total')),el('strong',money(item+fee)));area.append(total,el('p',t('amountNote'),'hint'));
}
function render({animate=false}={}){
 syncText();
 if(!demo)return;
 syncControls();
 if(checking)$('refresh').querySelector('[data-t]').textContent=t('refreshing');
 const isProblem=['LOADING','ERROR','INVALID'].includes(state);
 $('workspace').hidden=isProblem;$('problem').hidden=!isProblem;
 if(isProblem){clearOrderScene();
  const prefix=state.toLowerCase();text('problemIcon',state==='LOADING'?'…':state==='ERROR'?'↻':'!');
  text('problemTitle',t(prefix+'Title'));text('problemMessage',t(prefix+'Text'));
  $('retry').hidden=state!=='ERROR';$('problemReset').hidden=state==='LOADING';
  $('problem').setAttribute('aria-busy',String(state==='LOADING'));
  text('announce',t(prefix+'Title'));return;
 }
 $('statusCard').dataset.tone=tone[state];$('statusIcon').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[state]+'</svg>';
 text('statusPill',t(method));text('statusTitle',t(state));text('statusMessage',t(message[state]));
 const index=state==='CANCELLED'?1:['UNCONFIRMED','CONFIRMED',method==='pickup'?'READY':'OUT_FOR_DELIVERY','COMPLETED'].indexOf(state);
 text('updatedAt',formatDate(iso[index]));text('registeredAt',formatDate(iso[0]));text('methodValue',t(method));
 renderTimeline();renderAmount();updateSave();showOrderScene(state,$('orderScene'));
 $('workspace').dataset.status=state;
 if(animate){const w=$('workspace');w.classList.remove('status-changed');void w.offsetWidth;w.classList.add('status-changed');}
 text('announce',t(state));
}
function change(next,m=method){
 clearTimeout(refreshTimer);checking=false;$('refresh').disabled=false;$('refresh').setAttribute('aria-busy','false');
 method=m;state=statesFor(method).includes(next)?next:'CONFIRMED';render({animate:true});
 if(state==='LOADING')refreshTimer=setTimeout(()=>change('CONFIRMED'),1200);
}
function notify(value){
 clearTimeout(toastTimer);text('toast',value);$('toast').classList.add('on');toastTimer=setTimeout(()=>$('toast').classList.remove('on'),3200);
}
function openModal(kind,title,message){
 if(!$('modal').open)returnFocus=document.activeElement;
 text('modalTitle',title);text('modalText',message);replace($('modalContent'));
 if(!$('modal').open)$('modal').showModal();
}
function makeButton(label,callback,style='outline'){const b=el('button',label,'btn '+style+' wide');b.type='button';b.addEventListener('click',callback);return b;}
function manualCopy(value){
 openModal('copy',t('copyTitle'),t('copyFallback'));const input=document.createElement('input');input.className='modal-link';input.readOnly=true;input.value=value;input.setAttribute('aria-label',t('copyTitle'));$('modalContent').append(input);input.focus();input.select();
}
async function copy(value,success){
 try{
  if(!navigator.clipboard?.writeText)throw Error('clipboard unavailable');
  await navigator.clipboard.writeText(value);notify(t(success));
 }catch{manualCopy(value);}
}
function sampleLink(){
 const url=new URL(location.pathname,location.origin);
 url.search=new URLSearchParams({demo:'1',method,state,lang}).toString();return url.href;
}
function updateSave(){
 const isSaved=saved?.method===method&&saved?.state===state;
 $('saveDevice').disabled=false;$('saveDevice').setAttribute('aria-pressed',String(isSaved));$('saveDevice').querySelector('span').textContent=t(isSaved?'savedDevice':'saveDevice');
}
function showSaved(){
 openModal('saved',t('savedTitle'),t('savedText'));
 const target=$('modalContent');
 if(!saved){target.append(el('p',t('savedEmpty')));return;}
 const card=el('div','','sample-saved');card.append(el('strong',ref),el('p',t(saved.method)+' · '+t(saved.state)),makeButton(t('viewSaved'),()=>{const data=saved;change(data.state,data.method);$('statusTitle').tabIndex=-1;returnFocus=$('statusTitle');$('modal').close();},'primary'));target.append(card,makeButton(t('clearSaved'),()=>{saved=null;updateSave();showSaved();notify(t('removed'));}));
}
$('language').addEventListener('click',()=>{lang=lang==='hi'?'en':'hi';render();});
$('closeModal').addEventListener('click',()=>$('modal').close());
$('modal').addEventListener('close',()=>{if(returnFocus?.isConnected&&!returnFocus.hidden)returnFocus.focus();});
if(demo){
 $('unavailable').hidden=true;$('demo').hidden=false;$('savedOpen').hidden=false;
 $('method').addEventListener('change',e=>{const next=e.target.value;change(state==='READY'||state==='OUT_FOR_DELIVERY'?(next==='pickup'?'READY':'OUT_FOR_DELIVERY'):state,next);});
 $('state').addEventListener('change',e=>change(e.target.value));
 $('reset').addEventListener('click',()=>{saved=null;change('CONFIRMED','delivery');});
 $('refresh').addEventListener('click',()=>{
  if(checking)return;checking=true;$('refresh').disabled=true;$('refresh').setAttribute('aria-busy','true');$('refresh').querySelector('[data-t]').textContent=t('refreshing');
  refreshTimer=setTimeout(()=>{checking=false;$('refresh').disabled=false;$('refresh').setAttribute('aria-busy','false');render({animate:true});notify(t('refreshDone'));},650);
 });
 $('copyRef').addEventListener('click',()=>copy(ref,'copied'));
 $('saveLink').addEventListener('click',()=>copy(sampleLink(),'copiedLink'));
 $('saveDevice').addEventListener('click',()=>{saved={method,state};updateSave();notify(t('saved'));});
 $('savedOpen').addEventListener('click',showSaved);
 $('support').addEventListener('click',()=>{openModal('support',t('supportTitle'),t('supportText'));$('modalContent').append(el('p',t('sampleMessage'),'sample-saved'),makeButton(t('copy'),()=>copy(t('sampleMessage'),'supportCopied')));});
 $('retry').addEventListener('click',()=>change('LOADING'));
 $('problemReset').addEventListener('click',()=>change('CONFIRMED'));
 change(state);
}else render();
