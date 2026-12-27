import {createOrderPilot} from './order-push-pilot.js?v=17c5';
import {showOrderScene,clearOrderScene} from './order-scenes.js?v=16c1';
import {createTrackingStore,createTransport,validToken,trackingLink,savedListLink} from './tracking-client.js';
const $=id=>document.getElementById(id);
import {trackingEnabled} from './tracking-config.js';
const enabled=trackingEnabled(location,'track');
let token=enabled?location.hash.slice(1):'';
let routeRevision=0;
// Lookup remains available even if persistent browser storage is blocked.
let storage;try{storage=localStorage;}catch{storage={getItem(){throw Error('STORAGE')},setItem(){throw Error('STORAGE')},removeItem(){throw Error('STORAGE')},get length(){return 0;}};}
const store=enabled?createTrackingStore({storage,transport:createTransport()}):null;
const orderPilot=enabled?createOrderPilot({transport:createTransport()}):{update(){}};
const COPY={
 hi:{
 location:'कजपा, औरंगाबाद · बिहार',heading:'मेरे ऑर्डर',subheading:'अपने ऑर्डर की जानकारी आसानी से देखें।',myOrders:'मेरे ऑर्डर',
 notLive:'ऑर्डर ट्रैकिंग अभी शुरू नहीं हुई है।',notLiveText:'यह सुविधा अभी तैयार हो रही है। उपलब्ध होने पर दुकान से मिला निजी लिंक खोलें।',viewDemo:'नमूना देखें',
 tryDemo:'नमूना बदलें',reset:'फिर से शुरू करें',methodLabel:'सामान प्राप्त करने का तरीका',methodLabelShort:'प्राप्त करने का तरीका',stateLabel:'ऑर्डर की स्थिति',
 current:'अभी की स्थिति',lastUpdate:'आखिरी बदलाव',refresh:'फिर से देखें',refreshing:'देख रहे हैं…',progress:'ऑर्डर की यात्रा',details:'ऑर्डर की जानकारी',reference:'ऑर्डर रेफरेंस',copy:'कॉपी',registered:'अनुरोध दर्ज हुआ',
 saveTitle:'बाद में भी स्थिति देखें',saveText:'लिंक अपने फोन में रख लें। दोबारा देखने के लिए खाते की जरूरत नहीं होगी।',saveButton:'नमूना लिंक कॉपी करें',saveDevice:'मेरे ऑर्डर में रखें',savedDevice:'मेरे ऑर्डर में रखा गया',privateNote:'असली निजी लिंक किसी अनजान व्यक्ति को न भेजें।',
 helpTitle:'कोई सहायता चाहिए?',helpText:'ऑर्डर रेफरेंस बताकर दुकान से स्थिति पूछ सकेंगे।',support:'सहायता का नमूना',retry:'दोबारा कोशिश करें',returnSample:'नमूना ऑर्डर देखें',footerNote:'ऑर्डर की स्थिति, भुगतान की रसीद नहीं है।',
 delivery:'होम डिलीवरी',pickup:'दुकान से प्राप्त करें', UNCONFIRMED:'दुकान की पुष्टि बाकी',CONFIRMED:'ऑर्डर पक्का हुआ',READY:'सामान तैयार है',OUT_FOR_DELIVERY:'सामान भेज दिया गया',COMPLETED:'ऑर्डर पूरा हुआ',CANCELLED:'ऑर्डर रद्द हुआ',
 unconfirmedMsg:'आपका अनुरोध दर्ज हो गया है। दुकान कीमत और उपलब्धता देखकर पुष्टि करेगी। अगर WhatsApp संदेश अभी नहीं भेजा है, तो उसे भेजें।',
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
 location:'Kajpa, Aurangabad · Bihar',heading:'My orders',subheading:'Check your order status without an account.',myOrders:'My orders',
 notLive:'Order tracking is not live yet.',notLiveText:'This feature is being prepared. When available, open the private link provided by the shop.',viewDemo:'View sample',
 tryDemo:'Try sample states',reset:'Reset sample',methodLabel:'Fulfilment method',methodLabelShort:'Fulfilment',stateLabel:'Order status',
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

Object.assign(COPY.hi,{savedText:'इस फोन में आपके निजी ऑर्डर लिंक सेव हैं। इन्हें किसी से साझा न करें।',savedEmpty:'इस फोन में कोई ऑर्डर सेव नहीं है। अपना निजी लिंक खोलें या ऑर्डर करें।',viewSaved:'ऑर्डर देखें',saveButton:'निजी लिंक कॉपी करें',support:'रेफरेंस कॉपी करें',copyFallback:'नीचे दिया टेक्स्ट चुनकर कॉपी करें।',copied:'रेफरेंस कॉपी हुआ।',copiedLink:'निजी लिंक कॉपी हो गया।',saved:'लिंक इस ब्राउज़र में रखा गया।',refreshDone:'स्थिति अपडेट हुई।',returnSample:'मेरे ऑर्डर',backCart:'पर्ची देखें',pendingLink:'लिंक की पुष्टि बाकी',retryLink:'लिंक फिर बनाएँ',forget:'इस फोन से हटाएँ',forgetConfirm:'इस फोन से निजी लिंक हटाना है? अगर कॉपी नहीं है, तो दोबारा स्थिति नहीं देख पाएँगे। ऑर्डर रद्द नहीं होगा।',forgetYes:'लिंक हटाएँ',forgetNo:'रहने दें',removed:'इस फोन से लिंक हट गया।',linkFailed:'लिंक नहीं बन सका। बाद में फिर कोशिश करें।',keepFailed:'लिंक इस ब्राउज़र में नहीं रख पाए। इसे कॉपी करके सुरक्षित रखें।',amountCancelledText:'रद्द ऑर्डर की कोई देय राशि यहाँ नहीं दिखाई जाती।',helpText:'सहायता के लिए दुकान को अपना ऑर्डर रेफरेंस बताएं। कॉल: 90060 73802।',privateNote:'निजी लिंक रखने वाला व्यक्ति सीमित ऑर्डर स्थिति देख सकता है। निजी रूप से रखें।'});
Object.assign(COPY.en,{savedText:'Your private order links are saved in this browser. Do not share them.',savedEmpty:'No orders saved on this device. Open your private link or place an order.',viewSaved:'View order',saveButton:'Copy private link',support:'Copy reference',copyFallback:'Select and copy the text below.',copied:'Reference copied.',copiedLink:'Private link copied.',saved:'Link kept in this browser.',refreshDone:'Status refreshed.',returnSample:'My orders',backCart:'View estimate',pendingLink:'Tracking setup pending',retryLink:'Retry tracking setup',forget:'Remove from this device',forgetConfirm:'Remove this private link from this device? Without a copy, you may lose tracking access. This does not cancel the order.',forgetYes:'Remove link',forgetNo:'Keep link',removed:'Link removed from this device.',linkFailed:'Tracking setup could not be confirmed. Try again later.',keepFailed:'Could not save the link in this browser. Copy it and keep it private.',amountCancelledText:'No amount due is shown for a cancelled order.',helpText:'Tell the shop your order reference if you need help. Call 90060 73802.',privateNote:'Anyone with the private link can see limited order status. Keep it private.'});
Object.assign(COPY.hi,{backHome:'दुकान देखें',notLive:'ऑर्डर ट्रैकिंग अभी उपलब्ध नहीं है।',notLiveText:'अपनी पर्ची या ऑर्डर रेफरेंस के साथ दुकान से संपर्क करें।'});
Object.assign(COPY.en,{backHome:'Browse shop',notLive:'Order tracking is not available yet.',notLiveText:'Contact the shop with your estimate or order reference.'});
Object.assign(COPY.hi,{savedOrders:'इस फोन के ऑर्डर',savedOn:'इस फोन में रखा गया',latest:'सबसे नया',openOrder:'स्थिति देखें',savedReady:'निजी ट्रैकिंग लिंक उपलब्ध',emptyHeading:'अभी कोई ऑर्डर नहीं',continueShopping:'और सामान देखें',callShop:'दुकान को कॉल करें',nextTitle:'आगे क्या होगा?',nextPending:'WhatsApp पर संदेश भेजना बाकी है तो भेजें। दुकान कीमत और उपलब्धता देखकर पुष्टि करेगी।',nextConfirmed:'दुकान अगली स्थिति दर्ज करेगी। अभी आपको कुछ करने की जरूरत नहीं है।',nextReady:'दुकान से सामान लेने का समय तय करें।',nextDispatch:'सामान डिलीवरी के लिए निकल चुका है। सटीक समय के लिए दुकान को कॉल करें।',nextDone:'खरीदारी के लिए धन्यवाद! आप फिर से दुकान के उत्पाद देख सकते हैं।',nextCancelled:'मदद के लिए दुकान से संपर्क करें या नया ऑर्डर करें।',lastChecked:'स्थिति देखी',stale:'नई स्थिति नहीं मिल सकी। नीचे अंतिम बार सफलतापूर्वक मिली जानकारी है।',checking:'नई स्थिति देख रहे हैं…',offline:'इंटरनेट उपलब्ध नहीं है। फिर से जुड़ने पर स्थिति देखें।',savedUnavailable:'निजी लिंक की वैधता समाप्त हो सकती है। दुकान से संपर्क करें।',savedText:'इस फोन पर रखे निजी लिंक से बिना खाते के स्थिति देखें।',unconfirmedMsg:'आपका अनुरोध दर्ज हो गया है।',confirmedMsg:'दुकान ने कीमत और उपलब्धता की पुष्टि कर दी है।',readyMsg:'सामान दुकान से लेने के लिए तैयार है।',dispatchedMsg:'दुकान ने सामान डिलीवरी के लिए भेज दिया है।',completedMsg:'दुकान ने ऑर्डर पूरा दर्ज किया है।',cancelledMsg:'दुकान ने ऑर्डर रद्द दर्ज किया है।'});
Object.assign(COPY.en,{savedOrders:'Orders on this device',savedOn:'Saved on this device',latest:'Most recent',openOrder:'View status',savedReady:'Private tracking link saved',emptyHeading:'No saved orders yet',continueShopping:'Continue shopping',callShop:'Call the shop',nextTitle:'What happens next?',nextPending:'Send the WhatsApp message if you have not already. The shop will check prices and availability before confirming.',nextConfirmed:'The shop will record the next update. There is nothing you need to do right now.',nextReady:'Contact the shop to arrange a convenient pickup time.',nextDispatch:'Your items are out for delivery. Call the shop for the expected timing.',nextDone:'Thank you for shopping with us! Browse the shop whenever you need something else.',nextCancelled:'Contact the shop for help or place a new order.',lastChecked:'Last checked',stale:'Could not refresh. Showing the last successfully retrieved information.',checking:'Checking for updates…',offline:'You are offline. Reconnect to check the latest status.',savedUnavailable:'This private link may have expired. Contact the shop.',savedText:'Use private links saved on this device to check your orders without an account.',unconfirmedMsg:'Your request has been registered.',confirmedMsg:'The shop has confirmed the price and availability.',readyMsg:'Your items are ready to collect from the shop.',dispatchedMsg:'The shop has dispatched your items for delivery.',completedMsg:'The shop has marked the order completed.',cancelledMsg:'The shop has marked this order cancelled.'});
Object.assign(COPY.hi,{subheading:'अपने ऑर्डर की स्थिति और जानकारी देखें।',savedText:'इस फोन में रखे निजी लिंक से ऑर्डर देखें।',savedReady:'स्थिति देखने के लिए तैयार',emptyHeading:'अभी कोई ऑर्डर नहीं',savedEmpty:'ऑर्डर करने पर उसका निजी लिंक यहाँ रख सकते हैं।',guideLink:'ऑर्डर कैसे करें?',nextPending:'WhatsApp संदेश अभी नहीं भेजा है, तो भेजें। फिर दुकान की पुष्टि का इंतजार करें।',nextConfirmed:'अब दुकान सामान तैयार करेगी।',nextReady:'सामान लेने का समय दुकान से तय करें।',nextDispatch:'सटीक समय जानने के लिए दुकान से संपर्क करें।',nextDone:'खरीदारी के लिए धन्यवाद!',nextCancelled:'मदद चाहिए तो दुकान से संपर्क करें।',privateNote:'निजी लिंक किसी अनजान व्यक्ति से साझा न करें।',cancelledProgress:'रद्द'});
Object.assign(COPY.en,{subheading:'Check your order status and details.',savedText:'Open an order using a private link saved on this device.',savedReady:'Ready to view status',savedEmpty:'After placing an order, you can save its private link here.',guideLink:'How to order?',nextPending:'If you have not sent the WhatsApp message, send it. Then wait for the shop to confirm.',nextConfirmed:'The shop will prepare your items next.',nextReady:'Arrange your pickup time with the shop.',nextDispatch:'Contact the shop for the exact timing.',nextDone:'Thank you for shopping with us!',nextCancelled:'Contact the shop if you need help.',privateNote:'Do not share your private link with strangers.',cancelledProgress:'Cancelled'});
const nextCopy={UNCONFIRMED:'nextPending',CONFIRMED:'nextConfirmed',READY:'nextReady',OUT_FOR_DELIVERY:'nextDispatch',COMPLETED:'nextDone',CANCELLED:'nextCancelled'};
let lastVisualState='', stale=false;
let lang='hi',record=null,busy=false,refreshTimer=0,toastTimer=0,returnFocus=null,problem='LOADING',lastCheck=0;
try{lang=localStorage.getItem('ve-language')==='en'?'en':'hi';}catch{}
const t=k=>COPY[lang][k]||k;
const text=(id,v)=>{$(id).textContent=v};
const el=(tag,txt='',cls='')=>{const n=document.createElement(tag);n.textContent=txt;if(cls)n.className=cls;return n;};
const replace=(node,...children)=>{node.textContent='';for(const c of children)node.appendChild(c);};
const money=paise=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2,minimumFractionDigits:2}).format(paise/100);
const formatDate=v=>new Intl.DateTimeFormat(lang==='hi'?'hi-IN':'en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(new Date(v))+' IST';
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
 $('savedOpen').setAttribute('aria-label',t('savedOpenLabel'));
 $('copyRef').setAttribute('aria-label',t('copy')+' · '+t('reference'));
 $('closeModal').setAttribute('aria-label',t('close'));
}
function notify(v){clearTimeout(toastTimer);text('toast',v);$('toast').classList.add('on');toastTimer=setTimeout(()=>$('toast').classList.remove('on'),3200);}
function goList(){location.assign(savedListLink());}
function button(label,cb,style='outline'){const b=el('button',label,'btn '+style+' wide');b.type='button';b.onclick=cb;return b;}
function openModal(title,description){
 if(!$('modal').open)returnFocus=document.activeElement;
 text('modalTitle',title);text('modalText',description);replace($('modalContent'));
 if(!$('modal').open)$('modal').showModal();
}
async function copy(value,success){
 try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(value);notify(t(success));}
 catch{openModal(t('copyTitle'),t('copyFallback'));const input=document.createElement('input');input.className='modal-link';input.readOnly=true;input.value=value;input.setAttribute('aria-label',t('copyTitle'));$('modalContent').append(input);input.focus();input.select();}
}
function renderSaved(){
 const dest=$('saved-list');replace(dest);
 const entries=store.list();
 if(!entries.length){
  const empty=el('div','','panel saved-empty');const link=el('a',t('continueShopping'),'btn primary');link.href='products.html';
  const guide=el('a',t('guideLink'),'btn outline');guide.href='user-guide.html#order';
  const artwork=el('span','▤','empty-icon');artwork.setAttribute('aria-hidden','true');
  const actions=el('div','','empty-actions');actions.append(link,guide);
  empty.append(artwork,el('h3',t('emptyHeading')),el('p',t('savedEmpty')),actions);dest.append(empty);return;
 }
 entries.forEach((entry,index)=>{
  const card=el('article','','saved-card');const header=el('div','','saved-card-header');
  const label=el('div');label.append(el('p',t('reference'),'saved-kicker'),el('strong',entry.reference));
  header.append(label);if(index===0)header.append(el('span',t('latest'),'recent-badge'));
  const expired=entry.state==='ready'&&Date.parse(entry.expiresAt)<=Date.now();
  const state=el('p',t(expired?'savedUnavailable':entry.state==='ready'?'savedReady':'pendingLink'),'saved-state');
  state.dataset.state=expired?'expired':entry.state;
  card.append(header,state,el('p',t('savedOn')+' · '+formatDate(new Date(entry.createdAt).toISOString()),'saved-date'));
  if(entry.state==='ready')card.append(button(t('openOrder'),()=>location.assign(trackingLink(entry.token)),'primary'));
  else card.append(button(t('retryLink'),async()=>{
   const b=card.querySelector('button');b.disabled=true;
   try{await store.activate(entry);renderSaved();}
   catch{notify(t('linkFailed'));b.disabled=false;}
  },'primary'));
  const forgetButton=button(t('forget'),()=>{
   openModal(t('forget'),t('forgetConfirm'));
   $('modalContent').append(button(t('forgetYes'),async()=>{try{await store.forget(entry.reference);$('modal').close();renderSaved();notify(t('removed'));}catch{notify(t('keepFailed'));}},'primary'),button(t('forgetNo'),()=>$('modal').close()));
  });forgetButton.className='saved-forget';card.append(forgetButton);
  dest.append(card);
 });
}
function renderTimeline(o){
 const steps=[
  ['UNCONFIRMED','requestedStep','requestedDesc'],
  ['CONFIRMED','confirmedStep','confirmedDesc'],
  o.method==='pickup'?['READY','pickupStep','pickupDesc']:['OUT_FOR_DELIVERY','deliveryStep','deliveryDesc'],
  ['COMPLETED','completedStep','completedDesc']
 ];
 const map=new Map(o.milestones.map(m=>[m.status,m.at]));
 const items=o.status==='CANCELLED'?o.milestones.map(m=>m.status==='CANCELLED'?['CANCELLED','cancelledStep','cancelledDesc']:steps.find(s=>s[0]===m.status)):steps;
 text('stepCount',o.status==='CANCELLED'?t('cancelledProgress'):o.status==='COMPLETED'?t('done'):t('step')+' '+o.milestones.length+' / 4');
 // Decorative segments reflect only the milestones returned by the validated order record.
 replace($('journeyMeter'),...items.map(([key])=>{
  const segment=el('span','','journey-segment');
  segment.dataset.state=key==='CANCELLED'?'cancelled':key===o.status?'current':map.has(key)?'done':'pending';
  return segment;
 }));
 replace($('timeline'),...items.map(([key,title,desc],i)=>{
  const current=key===o.status,reached=map.has(key),li=el('li','','step '+(current?'current ':reached?'done ':'pending ')+(key==='CANCELLED'?'cancel':''));
  if(current)li.setAttribute('aria-current','step');
  const dot=el('span',key==='CANCELLED'?'×':reached&&(!current||o.status==='COMPLETED')?'✓':String(i+1),'step-dot');dot.setAttribute('aria-hidden','true');
  const body=el('div');body.append(el('h3',t(title)),el('p',t(reached?desc:'notYet')));
  if(reached){const at=el('time',formatDate(map.get(key)));at.dateTime=map.get(key);body.append(at);}
  li.append(dot,body);return li;
 }));
}
function renderAmount(o){
 const area=$('amountArea');replace(area);
 if(!o.confirmed){
  const cancelled=o.status==='CANCELLED',card=el('div','','pending-amount');
  card.append(el('strong',t(cancelled?'amountCancelled':'amountPending')),el('p',t(cancelled?'amountCancelledText':'amountPendingText')));area.append(card);return;
 }
 area.append(el('h3',t('amountTitle'),'amount-title'));
 for(const [k,v] of [['itemsAmount',o.confirmed.itemsPaise],['deliveryFee',o.confirmed.deliveryPaise]]){const row=el('div','','fee-row');row.append(el('span',t(k)),el('strong',money(v)));area.append(row);}
 const total=el('div','','total');total.append(el('span',t('total')),el('strong',money(o.confirmed.totalPaise)));area.append(total,el('p',t('amountNote'),'hint'));
}
function render(){
 syncText();if(!enabled)return;
 $('unavailable').hidden=true;$('demo').hidden=false;$('savedOpen').hidden=false;
 const listMode=!token;
 $('savedOpen').hidden=listMode;
 $('saved-page').hidden=!listMode;$('problem').hidden=listMode||!!record;$('workspace').hidden=listMode||!record;
 if(listMode){orderPilot.update('',false);clearOrderScene();lastVisualState='';renderSaved();return;}
 if(!record){
  orderPilot.update('',false);clearOrderScene();lastVisualState='';
  const p=problem.toLowerCase();text('problemIcon',problem==='LOADING'?'…':problem==='ERROR'?'↻':'!');text('problemTitle',t(p+'Title'));text('problemMessage',t(p+'Text'));
  $('problem').setAttribute('aria-busy',String(busy));$('retry').hidden=problem!=='ERROR';$('problemReset').hidden=false;text('announce',t(p+'Title'));return;
 }
 const o=record.order;
 const offline=navigator.onLine===false;
 orderPilot.update(token,!stale&&!offline);
 $('staleNotice').hidden=!stale&&!offline;
 text('staleNotice',t(offline?'offline':'stale'));
 text('checkedAt',busy?t('checking'):lastCheck?t('lastChecked')+' · '+formatDate(new Date(lastCheck).toISOString()):'');
 text('nextText',t(nextCopy[o.status]));
 $('nextShop').hidden=!['COMPLETED','CANCELLED'].includes(o.status);
 $('nextCall').hidden=!['READY','OUT_FOR_DELIVERY','CANCELLED'].includes(o.status);
 const workspace=$('workspace'), visualState=token+':'+o.status;
 const visualChanged=lastVisualState!==visualState;lastVisualState=visualState;workspace.dataset.status=o.status;
 workspace.classList.remove('status-changed');
 $('statusCard').dataset.tone=tone[o.status];$('statusIcon').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[o.status]+'</svg>';
 text('statusPill',t(o.method));text('statusTitle',t(o.status));text('statusMessage',t(message[o.status]));text('reference',o.reference);
 text('updatedAt',formatDate(o.updatedAt));text('registeredAt',formatDate(o.registeredAt));text('methodValue',t(o.method));
 $('refresh').disabled=busy||offline;$('refresh').setAttribute('aria-busy',String(busy));if(busy)$('refresh').querySelector('[data-t]').textContent=t('refreshing');
 renderTimeline(o);renderAmount(o);
 showOrderScene(o.status,$('orderScene'),o.method);
 if(visualChanged&&!matchMedia('(prefers-reduced-motion: reduce)').matches){void workspace.offsetWidth;workspace.classList.add('status-changed');}
 const saved=store.read(o.reference)?.token===token;
 $('saveDevice').setAttribute('aria-pressed',String(saved));$('saveDevice').querySelector('span').textContent=t(saved?'savedDevice':'saveDevice');
 text('announce',t(o.status));
}
function schedule(){
 clearTimeout(refreshTimer);
 if(record&&!['COMPLETED','CANCELLED'].includes(record.order.status)&&!document.hidden&&navigator.onLine!==false)refreshTimer=setTimeout(()=>load(),60000);
}
async function load(user=false){
 if(!enabled||busy||!validToken(token))return;
 if(navigator.onLine===false){if(record)stale=true;else problem='ERROR';render();return;}
 const revision=routeRevision,currentToken=token;
 busy=true;problem='LOADING';render();
 try{const data=await store.lookup(currentToken);if(revision!==routeRevision)return;record=data;stale=false;lastCheck=Date.now();if(user)notify(t('refreshDone'));}
 catch(e){if(revision!==routeRevision)return;if(e.code==='UNAVAILABLE'){record=null;stale=false;problem='INVALID';}else if(record){stale=true;problem='ERROR';}else{problem='ERROR';}}
 finally{if(revision===routeRevision){busy=false;render();schedule();}}
}
$('language').onclick=()=>{lang=lang==='hi'?'en':'hi';try{storage.setItem('ve-language',lang);}catch{}render();};
$('closeModal').onclick=()=>$('modal').close();
$('modal').addEventListener('close',()=>{if(returnFocus?.isConnected&&!returnFocus.hidden)returnFocus.focus();});
if(enabled){
 $('savedOpen').onclick=goList;$('problemReset').onclick=goList;$('retry').onclick=()=>load(true);$('refresh').onclick=()=>load(true);
 $('copyRef').onclick=()=>{if(record)copy(record.order.reference,'copied');};$('support').onclick=$('copyRef').onclick;
 $('saveLink').onclick=()=>{if(record)copy(trackingLink(token),'copiedLink');};
 $('saveDevice').onclick=async()=>{try{if(record){await store.keep(token,record);render();notify(t('saved'));}}catch{notify(t('keepFailed'));}};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(refreshTimer);else if(record&&!['COMPLETED','CANCELLED'].includes(record.order.status)){if(Date.now()-lastCheck>=60000)load();else schedule();}});
 window.addEventListener('pagehide',()=>clearTimeout(refreshTimer));
 window.addEventListener('offline',()=>{clearTimeout(refreshTimer);if(record)stale=true;render();});
 window.addEventListener('online',()=>{if(validToken(token))load();});
 window.addEventListener('storage',e=>{if(!token&&(!e.key||e.key.startsWith('ve-order-tracking-v1:')))renderSaved();});
 window.addEventListener('pageshow',e=>{if(e.persisted){if(!token)renderSaved();else if(!record||!['COMPLETED','CANCELLED'].includes(record.order.status))load();}});
 function route(){
  routeRevision++;clearTimeout(refreshTimer);token=location.hash.slice(1);record=null;stale=false;busy=false;lastCheck=0;problem=token&&!validToken(token)?'INVALID':'LOADING';render();if(validToken(token))load();
 }
 window.addEventListener('hashchange',route);route();
}else render();
