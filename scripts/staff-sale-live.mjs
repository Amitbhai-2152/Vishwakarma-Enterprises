// Only the guarded Cloudflare build emits this checkout runtime.
// It never holds an admin grant or payment ticket in the storefront.
import {blankPayment,evaluatePayment,parsePaymentAmount,paymentMethods} from './shop-payment-review.mjs';
import {enhanceSharePDF,shareCustomerNumber} from './shop-share-review.mjs';
export function validSaleAck(a,reference,total,paid){
 return a?.ok===true&&a.reference===reference&&Number.isSafeInteger(total)&&Number.isSafeInteger(paid)&&paid>=0&&paid<=total&&
 a.totalPaise===total&&a.paidPaise===paid&&a.duePaise===total-paid;
}
export function salePaymentPayload(total,draft){
 const r=evaluatePayment(total,draft);if(!r.ok)return null;
 return {mode:draft.mode,allocations:r.entries.map(e=>({method:e.method.toUpperCase(),amount:e.paise})),note:draft.note.trim().replace(/[\r\n\t]/g,' ')};
}
export function saleFileNames(ref,format,count,sample){
 if(!/^VE-[0-9A-HJKMNP-TV-Z]{8}$/.test(ref)||!Number.isSafeInteger(count)||count<1||count>100)throw Error('FILE');
 const stem=ref+(sample?'-DEMO':'');
 if(format==='pdf'&&count===1)return [stem+'.pdf'];
 if(format==='jpg')return Array.from({length:count},(_,i)=>stem+(count>1?'-page-'+(i+1):'')+'.jpg');
 throw Error('FILE');
}
// Fixed public shop address only: no private reference, prices, contact details or tracking tokens.
export function saleShareText(t,sample=false){
 const message=t('विश्वकर्मा एंटरप्राइजेज में खरीदारी के लिए धन्यवाद!\nनए सामान और ऑफ़र के लिए हमारी वेबसाइट देखें:', 'Thank you for shopping at Vishwakarma Enterprises!\nVisit our website for products and offers:');
 return (sample?t('नमूना बिल — ','SAMPLE BILL — '):'')+message+'\nhttps://vishwakarma-enterprises.navodaya2152.workers.dev/';
}
export function saleShareChoice(nav,files,t,sample=false){
 if(!files?.length||typeof nav?.share!=='function'||typeof nav.canShare!=='function')return null;
 const title=sample?'Vishwakarma Enterprises — DEMO':'Vishwakarma Enterprises',full={files,title,text:saleShareText(t,sample)},fileOnly={files,title};
 try{if(nav.canShare(full))return full;}catch{}
 try{if(nav.canShare(fileOnly))return fileOnly;}catch{}
 return null;
}
export function saleShareChatUrl(number,t){
 if(typeof number!=='string'||!/^\+91[6-9]\d{9}$/.test(number))return '';
 return 'https://wa.me/'+number.slice(1)+'?text='+encodeURIComponent(saleShareText(t));
}
function saleRuntime(){
 let saleCapable=false,walkInCapable=false,saleDraft=blankPayment(),saleAttempt=null,saleAck=null,saleBusy=false,saleKey='',saleMessage='',shareReady=null,shareBusy=false,shareMessage='';
 function clearSale(){saleCapable=false;walkInCapable=false;saleDraft=blankPayment();saleAttempt=null;saleAck=null;saleKey='';saleMessage='';shareReady=null;shareMessage='';}
 function saleEnabled(){return staff.active&&staffAllowed&&saleCapable;}
 function walkInAllowed(){return saleEnabled()&&walkInCapable&&!delivery();}
 function walkInSale(){return walkInAllowed()&&!details.name.trim()&&!String(details.mobile||'').trim()&&!details.pickupAddress.trim();}
 function syncWalkInFields(){if(stage!==1)return;const optional=walkInAllowed();for(const id of ['customer-name','customer-mobile']){const el=$('#'+id);if(el)el.required=!optional;}for(const el of document.querySelectorAll('[data-walk-in-required]'))el.hidden=optional;const hint=$('#walk-in-hint');if(hint)hint.hidden=!optional;}
 function saleTotal(info=totals()){
  const fee=currentDeliveryQuote(info).feePaise,total=info.offer.netPaise+fee;
  return canProceed(info)&&!info.missing&&Number.isSafeInteger(fee)&&Number.isSafeInteger(total)&&total>0?total:null;
 }
 function saleFingerprint(){return saleEnabled()&&stage===2&&estimate?registrationFingerprint():'';}
 function sameCart(){try{return readReference(refStorage)?.number===estimate?.number&&JSON.stringify(read())===JSON.stringify(list);}catch{return false;}}
 function saleConfirmed(){return !!saleAck&&saleAttempt?.key===saleFingerprint()&&registered()&&sameCart();}
 function syncSale(){
  const key=saleFingerprint();
  if(key!==saleKey&&!saleAttempt){saleDraft=blankPayment();saleMessage='';shareReady=null;}
  saleKey=key;
  if(shareReady&&shareReady.key!==shareSnapshot())shareReady=null;
 }
 function saleLines(){
  if(!saleConfirmed())return [];
  const p=saleAttempt.payment,n={CASH:t('नकद','Cash'),UPI:'UPI',BANK:t('बैंक','Bank')};
  return [demo?t('नमूना भुगतान — असली रसीद नहीं','SAMPLE PAYMENT — NOT A REAL RECEIPT'):t('दुकान में दर्ज भुगतान','Payment recorded by shop'),
    t('कुल','Total')+' '+money(saleAck.totalPaise)+' · '+t('जमा','Paid')+' '+money(saleAck.paidPaise)+' · '+t('बाकी','Due')+' '+money(saleAck.duePaise),
    ...(p.allocations.length?[p.allocations.map(a=>n[a.method]+' '+money(a.amount)).join(' · ')]:[]),
    ...(saleDraft.printNote&&p.note?[t('नोट: ','Note: ')+p.note]:[])];
 }
 function salePanel(info){
  if(!saleEnabled()||stage!==2)return '';
  const total=saleTotal(info),locked=!!saleAttempt||saleBusy,confirmed=saleConfirmed(),r=evaluatePayment(total,saleDraft);
  if(total===null)return '<p class="ve-store-notice">'+t('पहले सभी दाम व डिलीवरी शुल्क तय करें।','Complete all prices and delivery charges first.')+'</p>';
  const dis=locked?' disabled':'',names={cash:t('नकद','Cash'),upi:'UPI',bank:t('बैंक','Bank')};
  return '<section class="payment-review" aria-label="'+t('भुगतान','Payment')+'">'+
   '<div class="payment-head"><span class="payment-mark" aria-hidden="true">₹</span><div><h3>'+t('भुगतान','Payment')+'</h3><p>'+(confirmed?t('✓ बिक्री और भुगतान दर्ज','✓ Sale and payment recorded'):demo?t('केवल नमूना','Sample only'):t('ग्राहक की सहमति और वास्तविक जमा राशि','Customer agreement and actual amount received'))+'</p></div></div>'+
   (walkInSale()?'<p class="payment-private">'+t('बिना ग्राहक विवरण केवल पूरा भुगतान। उधार के लिए नाम और मोबाइल भरें।','Walk-in sale: full payment only. For credit, enter name and mobile.')+'</p>':'')+'<label for="sale-mode">'+t('भुगतान की स्थिति','Payment status')+'</label><select id="sale-mode"'+dis+'><option value="">'+t('चुनें','Choose')+'</option>'+
   [['full',t('पूरा भुगतान','Fully paid')],['partial',t('कुछ भुगतान','Partially paid')],['unpaid',t('पूरा बाकी','Unpaid')]].filter(([v])=>!walkInSale()||v==='full').map(([v,label])=>'<option value="'+v+'" '+(saleDraft.mode===v?'selected':'')+'>'+label+'</option>').join('')+'</select>'+
   '<div id="payment-methods" '+(['full','partial'].includes(saleDraft.mode)?'':'hidden')+'><p>'+t('एक या अधिक तरीकों से जमा राशि भरें।','Enter actual amounts by method.')+'</p>'+
   paymentMethods.map(m=>'<label class="payment-method">'+names[m]+'<input data-sale-method="'+m+'" inputmode="decimal" maxlength="12" placeholder="₹ 0" value="'+esc(saleDraft.amounts[m])+'"'+dis+'></label>').join('')+'</div>'+
   '<div class="payment-totals"><div><small>'+t('कुल राशि','Total')+'</small><strong>'+money(total)+'</strong></div><div><small>'+t('जमा','Paid')+'</small><strong id="sale-paid">'+(r.ok?money(r.paid):'—')+'</strong></div><div><small>'+t('बाकी','Due')+'</small><strong id="sale-due">'+(r.ok?money(r.due):'—')+'</strong></div></div>'+
   '<label for="sale-note">'+t('नोट (वैकल्पिक)','Note (optional)')+'</label><textarea id="sale-note" maxlength="180" rows="2"'+dis+'>'+esc(saleDraft.note)+'</textarea>'+
   '<label class="payment-print-choice"><input id="sale-print-note" type="checkbox" '+(saleDraft.printNote?'checked':'')+(saleBusy?' disabled':'')+'>'+t('नोट बिल पर भी छापें','Print note on bill')+'</label>'+
   '<p class="payment-private">'+t('नोट बिना चुने बिल पर नहीं छपेगा। बिना भुगतान का नोट सिर्फ बिल के लिए है।','Note is not printed unless selected. An unpaid note is bill-only.')+'</p>'+
   '<p id="sale-feedback" role="status">'+esc(saleMessage)+'</p>'+
   (confirmed?'':'<button type="button" class="primary" data-sale-submit '+(saleBusy||!r.ok?'disabled':'')+'>'+(saleBusy?t('दर्ज हो रहा है…','Recording…'):saleAttempt?t('वही भुगतान फिर जाँचें','Retry the same sale'):t('बिक्री पक्की करें और भुगतान दर्ज करें','Confirm sale & record payment'))+'</button>')+
   '</section>';
 }
 function updateSaleUI(){
  if(!saleEnabled()||stage!==2)return;
  const r=evaluatePayment(saleTotal(),saleDraft);
  if($('#sale-paid'))$('#sale-paid').textContent=r.ok?money(r.paid):'—';
  if($('#sale-due'))$('#sale-due').textContent=r.ok?money(r.due):'—';
  const btn=$('[data-sale-submit]');if(btn)btn.disabled=saleBusy||!r.ok||(walkInSale()&&saleDraft.mode!=='full');
  const feedback=$('#sale-feedback');if(feedback)feedback.textContent=saleMessage||(!r.ok&&saleDraft.mode?t('भुगतान की स्थिति और राशि जाँचें।','Check payment status and amount.'):'');
  const paper=$('#sale-paper');if(paper){const lines=saleLines();paper.replaceChildren(...lines.map(line=>{const p=document.createElement('p');p.textContent=line;return p;}));paper.hidden=!lines.length;}
  updateShareUI();
 }
 async function saveSale(){
  if(saleBusy||!saleEnabled()||stage!==2||saleConfirmed()||!canIssue()||!sameCart())return;
  const key=saleFingerprint(),total=saleTotal(),payload=salePaymentPayload(total,saleDraft);
  if(!key||!payload||walkInSale()&&payload.mode!=='full')return;
  if(saleAttempt&&(saleAttempt.key!==key||JSON.stringify(saleAttempt.payment)!==JSON.stringify(payload))){saleMessage=t('पहली बिक्री रजिस्टर में जाँचें।','Check the earlier sale in Orders and Payments.');updateSaleUI();return;}
  if(!saleAttempt&&!window.confirm(saleDraft.mode==='unpaid'?t('ग्राहक सहमत है और कोई भुगतान नहीं मिला है?','Confirm customer agreement and that no payment was received.'):t('ग्राहक सहमत है और आपने दिखाई गई जमा राशि वास्तव में प्राप्त की है?','Confirm that the customer agrees and the shown amount has actually been received.')))return;
  saleAttempt={key,payment:payload,total};saleBusy=true;orderInFlight=true;saleMessage=t('वही बिक्री दर्ज की जा रही है…','Recording the same sale…');show();
  try{
   if(!registered()&&!await registerCurrent($('[data-sale-submit]'),false))throw Error('REGISTER_RETRY');
   if(saleFingerprint()!==key||!registered()||!sameCart())throw Error('STALE');
   const paid=payload.allocations.reduce((n,a)=>n+a.amount,0);
   const result=await handoff.completeSale(estimate.number,payload);
   if(saleFingerprint()!==key||!sameCart())throw Error('STALE');
   if(!validSaleAck(result,estimate.number,total,paid))throw Error(result?.code||'PAYMENT_RETRY');
   saleAck={ok:true,reference:result.reference,totalPaise:result.totalPaise,paidPaise:result.paidPaise,duePaise:result.duePaise};saleMessage=t('✓ बिक्री दर्ज है। अब बिल भेजें या प्रिंट करें।','✓ Sale recorded. You can now share or print the bill.');
  }catch(error){
   const message=error?.message;
   saleMessage=(message==='INITIAL_CONFLICT'||message==='TOTAL_CHANGED')?t('रजिस्टर में पहले की रकम जाँचें। नया भुगतान न बनाएँ।','Review the existing order and payments. Do not create another payment.'):
    t('पुष्टि नहीं मिली। वही बिक्री फिर जाँचें; नया बिल बनाने से पहले रजिस्टर देखें।','Not acknowledged. Retry the same sale; check Orders and Payments before starting a new bill.');
  }finally{saleBusy=false;orderInFlight=false;show();}
 }
 function shareSnapshot(){
  const number=shareCustomerNumber(normalizeMobile(details.mobile));
  if(!saleConfirmed()||!number||!canIssue())return '';
  return JSON.stringify([saleFingerprint(),number,saleLines()]);
 }
 function saleSharePanel(){
  if(!saleConfirmed())return '';
  const number=shareCustomerNumber(normalizeMobile(details.mobile));
  if(!number)return '';
  return '<section class="payment-review bill-share"><div class="payment-head"><span class="payment-mark" aria-hidden="true">↗</span><div><h3>'+t('बिल भेजें','Send bill')+'</h3><p>'+t('ग्राहक का मोबाइल','Customer mobile')+': <strong>'+esc(number)+'</strong></p></div></div>'+
   '<div class="bill-share-actions"><button class="plain" type="button" data-sale-format="pdf">PDF</button><button class="plain" type="button" data-sale-format="jpg">'+t('तस्वीर (JPG)','Image (JPG)')+'</button></div>'+
   '<p id="sale-share-status" role="status"></p><div id="sale-share-files" hidden><button type="button" class="primary" data-sale-share>'+t('फ़ाइल शेयर करें','Share file')+'</button><div id="sale-downloads"></div></div>'+
   (demo?'<button type="button" class="plain" disabled>'+t('ग्राहक का WhatsApp · TEST में बंद','Customer WhatsApp · disabled in TEST')+'</button>':'<a class="plain" target="_blank" rel="noopener noreferrer" href="'+esc(saleShareChatUrl(number,t))+'">'+t('ग्राहक का WhatsApp खोलें','Open customer WhatsApp')+'</a>')+
   '<details class="bill-share-caption"><summary>'+t('बिल के साथ भेजा जाने वाला संदेश','Message with the bill')+'</summary><textarea id="sale-caption" rows="4" readonly aria-label="'+t('बिल का संदेश','Bill message')+'">'+esc(saleShareText(t,demo))+'</textarea><button class="plain" type="button" data-sale-copy-caption>'+t('संदेश कॉपी करें','Copy message')+'</button><p id="sale-caption-status" role="status"></p></details>'+
   '<p>'+t('शेयर में ग्राहक चुनें। यदि संदेश न दिखे, उसे कॉपी करके बिल के साथ भेजें।','Choose the customer in Share. If the message is missing, copy it and send with the bill.')+'</p></section>';
 }
 function updateShareUI(){
  const key=shareSnapshot();if(shareReady&&shareReady.key!==key){shareReady=null;shareMessage='';}
  const status=$('#sale-share-status'),files=$('#sale-share-files');if(!status||!files)return;
  for(const b of document.querySelectorAll('[data-sale-format]'))b.disabled=shareBusy||!key;
  status.textContent=shareMessage;files.hidden=!shareReady;
  if(!shareReady)return;
  const native=$('[data-sale-share]'),payload=saleShareChoice(navigator,shareReady.files,t,demo);native.disabled=!payload;
  native.textContent=payload?.text?t('बिल और संदेश शेयर करें','Share bill & message'):t('फ़ाइल शेयर करें','Share file');
  if(native.disabled)status.textContent=t('फ़ाइल डाउनलोड करके भेजें।','Download the file to send it.');
  else if(!payload.text)status.textContent=t('इस डिवाइस पर संदेश अलग से कॉपी करें।','Copy the message separately on this device.');
  $('#sale-downloads').replaceChildren(...shareReady.files.map((file,i)=>{const b=document.createElement('button');b.type='button';b.className='plain';b.dataset.saleDownload=String(i);b.textContent=t('डाउनलोड ','Download ')+file.name;return b;}));
 }
 async function makeSaleShare(format){
  const key=shareSnapshot();if(!key||shareBusy||!['pdf','jpg'].includes(format))return;
  shareBusy=true;shareReady=null;shareMessage=t('बिल बन रहा है…','Preparing bill…');updateShareUI();
  try{
   if(!await refresh()||shareSnapshot()!==key)return;
   const data=billData(totals());data.buyer=deliveryLines(true);data.rows=data.rows.map(r=>({...r,qtyText:r.qty+' '+unit(r.unit),priceText:r.rate?money(r.rate):'—',amountText:r.rate?money(r.amount):data.ask}));
   const {makePDF}=await import('./bill-sale-pdf.js');
   const output=await makePDF(data,$('.brand img'),format),blobs=format==='pdf'?[output]:output,names=saleFileNames(data.reference,format,blobs.length,demo);
   if(shareSnapshot()!==key)return;
   shareReady={key,files:blobs.map((b,i)=>new File([b],names[i],{type:b.type}))};shareMessage=t('बिल तैयार है।','Bill ready.');
  }catch{shareMessage=t('बिल नहीं बना। फिर कोशिश करें।','Could not prepare bill. Try again.');}
  finally{shareBusy=false;updateShareUI();}
 }
 document.addEventListener('input',e=>{
  if(!saleEnabled()||stage!==2||saleAttempt||saleBusy)return;
  const m=e.target.dataset?.saleMethod;
  if(paymentMethods.includes(m))saleDraft.amounts[m]=e.target.value;
  else if(e.target.id==='sale-note')saleDraft.note=e.target.value;else return;
  updateSaleUI();
 });
 document.addEventListener('change',e=>{
  if(!saleEnabled()||stage!==2||saleBusy)return;
  if(e.target.id==='sale-print-note'){saleDraft.printNote=e.target.checked;updateSaleUI();return;}
  if(saleAttempt||e.target.id!=='sale-mode')return;
  saleDraft.mode=e.target.value;saleDraft.amounts={cash:'',upi:'',bank:''};
  if(saleDraft.mode==='full')saleDraft.amounts.cash=(saleTotal()/100).toFixed(2);
  $('#payment-methods').hidden=!['full','partial'].includes(saleDraft.mode);
  for(const m of paymentMethods)$('[data-sale-method="'+m+'"]').value=saleDraft.amounts[m];
  updateSaleUI();
 });
 document.addEventListener('click',async e=>{
  const b=e.target.closest?.('button');if(!b||b.disabled)return;
  if('saleSubmit' in b.dataset){e.stopImmediatePropagation();await saveSale();return;}
  if(saleBusy||(saleAttempt&&stage===2&&'stage' in b.dataset)){
   e.stopImmediatePropagation();notice(t('इस बिक्री को पहले रजिस्टर में जाँचें या नई पर्ची बनाएँ।','Check this sale in the register or start a new bill.'));return;
  }
  if(saleAttempt&&!saleAck&&'confirmNew' in b.dataset&&!window.confirm(t('क्या आपने पुराने ऑर्डर और जमा राशि रजिस्टर में जाँच ली है?','Have you checked the previous order and collection in the register?'))){e.stopImmediatePropagation();return;}
  if(b.dataset.saleFormat){e.stopImmediatePropagation();await makeSaleShare(b.dataset.saleFormat);return;}
  if('saleCopyCaption' in b.dataset){
   e.stopImmediatePropagation();if(!shareSnapshot())return;
   const field=$('#sale-caption'),feedback=$('#sale-caption-status');
   try{await navigator.clipboard.writeText(saleShareText(t,demo));if(feedback)feedback.textContent=t('संदेश कॉपी हो गया।','Message copied.');}
   catch{if(field){field.focus();field.select();}if(feedback)feedback.textContent=t('चुना गया संदेश कॉपी करें।','Copy the selected message.');}
   return;
  }
  if(!('saleShare' in b.dataset)&&!('saleDownload' in b.dataset))return;
  e.stopImmediatePropagation();if(!shareReady||shareReady.key!==shareSnapshot()){updateShareUI();return;}
  if('saleShare' in b.dataset){
   const payload=saleShareChoice(navigator,shareReady.files,t,demo);if(!payload){updateShareUI();return;}
   try{await navigator.share(payload);shareMessage=payload.text?t('यदि ऐप में संदेश न दिखे, उसे अलग से कॉपी करें।','If the app omits the message, copy it separately.'):t('संदेश अलग से कॉपी करके भेजें।','Copy the message to send separately.');}
   catch(error){if(error.name!=='AbortError')shareMessage=t('फ़ाइल डाउनलोड करके भेजें।','Download the file to send it.');}
   updateShareUI();return;
  }
  const file=shareReady.files[Number(b.dataset.saleDownload)];if(!file)return;
  const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 },true);
}
export function enhanceSaleCheckout(source,once,{sample=false}={}){
 // Insert after all existing lexical declarations are initialized, before load().
 const runtime=saleRuntime.toString(),body=runtime.slice(runtime.indexOf('{')+1,runtime.lastIndexOf('}'));
 const model='const paymentMethods='+JSON.stringify(paymentMethods)+';\n'+[blankPayment,parsePaymentAmount,evaluatePayment,salePaymentPayload,validSaleAck,saleFileNames,shareCustomerNumber,saleShareText,saleShareChoice,...(sample?[]:[saleShareChatUrl])].map(f=>f.toString()).join('\n');
 source=once(source,'\nload();','\n'+model+'\n'+body+'\nload();');
 source=once(source,'function lockStaff(){handoff?.close();staff.lock();staffReference=null;}','function lockStaff(){handoff?.close();staff.lock();staffReference=null;clearSale();}');
 source=once(source,'staff.enable();staffReference=reference;','staff.enable();saleCapable=r.paymentAvailable===true;walkInCapable=r.walkInAvailable===true;staffReference=reference;');
 source=once(source,'handoff.unlock(code).then','handoff.unlock(code,reference).then');
 source=once(source,"const base=contactIssues(details);","const base=walkInSale()?[]:contactIssues(details);");
 source=once(source,"version:pricedDelivery?3:registrationVersion(details)","version:walkInSale()?4:pricedDelivery?3:registrationVersion(details)");
 source=once(source,"mobile:normalizeMobile(details.mobile),address:deliveryAddress(details)","mobile:walkInSale()?'':normalizeMobile(details.mobile),address:walkInSale()?'':deliveryAddress(details)");
 source=once(source,"details.mobile=normalizeMobile(details.mobile);","details.mobile=normalizeMobile(details.mobile)||'';");
 // Preview checkout already uses a fictional registration adapter; never rewrite it to use a live handoff.
 if(!sample)source=once(source,"staff.active?await handoff.submit(payload,staff.overrides(list))","staff.active?await handoff.submit(payload,staff.overrides(list),walkInSale()?saleAttempt?.payment:undefined)");
 source=once(source,"function deliveryLines(compact=false) {","function deliveryLines(compact=false) {\n  if(walkInSale())return [t('ग्राहक','Billed to'),t('दुकान ग्राहक','Walk-in Customer'),...(details.note.trim()?[t('खास बात – ','Note – ')+details.note.trim()]:[])];");
 source=once(source,"<p class=\"required-hint\">${t('* ज़रूरी जानकारी','* Required information')}</p>","<p data-walk-in-required class=\"required-hint\">${t('* ज़रूरी जानकारी','* Required information')}</p><p id=\"walk-in-hint\" class=\"field-hint\" hidden>${t('पूरा भुगतान और दुकान से सामान लेने पर नाम और मोबाइल दोनों खाली छोड़ सकते हैं। उधार या डिलीवरी के लिए दोनों भरें।','For fully paid walk-in sales, leave both name and mobile blank. For delivery or credit, enter both.')}</p>");
 source=once(source,"<label for=\"customer-name\">${t('पूरा नाम','Full name')} <span class=\"required-mark\"","<label for=\"customer-name\">${t('पूरा नाम','Full name')} <span data-walk-in-required class=\"required-mark\"");
 source=once(source,"<label for=\"customer-mobile\">${t('मोबाइल नंबर','Mobile number')} <span class=\"required-mark\"","<label for=\"customer-mobile\">${t('मोबाइल नंबर','Mobile number')} <span data-walk-in-required class=\"required-mark\"");
 source=once(source,"    $('#place').hidden = !delivery();","    syncWalkInFields();\n    $('#place').hidden = !delivery();");
 source=once(source,'function canExport(){return canIssue()','function canExport(){return (!saleEnabled()||saleConfirmed())&&canIssue()');
 source=once(source,'function orderButton(){','function orderButton(){\n  if(saleEnabled())return "";');
 source=once(source,'    ${orderButton()}','    ${salePanel(info)}\n    ${orderButton()}');
 source=once(source,'    ${printButton()}<button','    ${saleSharePanel()}\n    ${saleEnabled()&&!saleConfirmed()?\'<p class="ve-store-notice">\'+t(\'भुगतान दर्ज होने पर बिल उपलब्ध होगा।\',\'Bill export is available after acknowledgement.\')+\'</p>\':printButton()}<button');
 source=once(source,'...info, reference:record.reference,','...info, paymentLines:saleLines(), reference:record.reference,');
 source=once(source,"status:demo?t('केवल नमूना — असली ऑफर नहीं'","status:saleConfirmed()?t('बिक्री पक्की · भुगतान दर्ज','Sale confirmed · payment recorded'):demo?t('केवल नमूना — असली ऑफर नहीं'");
 source=once(source,"legal:demo?t('केवल नमूना — खरीदारी के लिए मान्य नहीं।'","legal:saleConfirmed()&&!demo?t('दुकान में दर्ज बिक्री का विवरण। यह टैक्स इनवॉइस नहीं है।','Shop-recorded sale statement. Not a tax invoice.'):demo?t('केवल नमूना — खरीदारी के लिए मान्य नहीं।'");
 source=once(source,'<div id="price-breakdown">${priceBreakdown(b)}</div>','<div id="price-breakdown">${priceBreakdown(b)}</div><section id="sale-paper" class="payment-paper" ${b.paymentLines.length?\'\':\'hidden\'}>${b.paymentLines.map(line=>\'<p>\'+esc(line)+\'</p>\').join(\'\')}</section>');
 source=once(source,"  const info = totals();\n  $('#paper').innerHTML","  const info = totals();\n  syncSale();\n  $('#paper').innerHTML");
 source=once(source,'}\n// The mobile shortcut only moves focus.','  syncWalkInFields();\n  updateSaleUI();\n}\n// The mobile shortcut only moves focus.');
 source=once(source,'async function prepareExportReference(button){','async function prepareExportReference(button){\n  if(saleEnabled()&&!saleConfirmed()){notice(t(\'पहले बिक्री और भुगतान दर्ज करें।\',\'Record the sale and payment first.\'));return false;}');
 source=once(source,'      const snapshot=JSON.stringify(list);','      const snapshot=JSON.stringify(list),salePrintKey=JSON.stringify(saleLines());');
 source=once(source,'if (!button.isConnected || !canExport() || offerFingerprint(totals())!==displayedOffer','if (!button.isConnected || salePrintKey!==JSON.stringify(saleLines()) || !canExport() || offerFingerprint(totals())!==displayedOffer');
 source=once(source,"import('./bill-pdf.js?v=23a2')","import('./bill-sale-pdf.js')");
 if(sample){
  source=once(source,'const staffAllowed=false;','const staffAllowed=true; // sample only');
  source=once(source,"import {createStaffHandoff} from './staff-price-handoff.js?v=24e1';","const createStaffHandoff=()=>({unlock:async code=>({ok:code==='STAFF-23456789',paymentAvailable:code==='STAFF-23456789'}),close(){},completeSale:async(reference,payment)=>{const total=saleTotal(),paid=payment.allocations.reduce((n,a)=>n+a.amount,0);return {ok:true,reference,totalPaise:total,paidPaise:paid,duePaise:total-paid};}});");
  source=once(source,'response=await demoRegistration(payload,catalogue,rules,deliverySettings,(storeControls?.minDelivery??0)*100);','const sampleCatalogue=catalogue.map(p=>({...p,sizes:p.sizes.map((s,i)=>{const occurrence=p.sizes.slice(0,i).filter(x=>x.name===s.name).length;const v=staff.overrides(list).find(x=>x.productId===p.id&&x.brand===p.brand&&x.size===s.name&&x.occurrence===occurrence&&x.unit===p.unit);return v?{...s,mrp:v.sellingPaise/100}:s;})}));\n    response=await demoRegistration(payload,sampleCatalogue,rules,deliverySettings,(storeControls?.minDelivery??0)*100);');
  // The generated sample must not contain a destination WhatsApp link at all.
  source=once(source,"'<a class=\"plain\" target=\"_blank\" rel=\"noopener noreferrer\" href=\"'+esc(saleShareChatUrl(number,t))+'\">'+t('ग्राहक का WhatsApp खोलें','Open customer WhatsApp')+'</a>'","''");
 }else{
  source=once(source,"./staff-price-handoff.js?v=24e1","./staff-price-handoff.js?v=selfclose2");
  source=once(source,"./register-client.js?v=phase12a3b","./register-client.js?v=walkin1");
 }
 return source;
}
export function enhanceSalePDF(source,once){
 source=enhanceSharePDF(source,once);
 return once(source,'  const terms=b.terms.map(term=>wrap(term,WIDTH-27,14));','  for(const line of b.paymentLines||[]){for(const part of wrap(line,WIDTH-14,14)){await space(19);text(part,PAD+6,y+10,14,ink,false,false,WIDTH-14);y+=19;}}\n  const terms=b.terms.map(term=>wrap(term,WIDTH-27,14));');
}
export function enhanceSaleHandoff(source,once){
 if(!source.includes("returnOffer")||!source.includes("completeSale(reference,payment)"))throw Error('Expected self-closing staff handoff missing');
 return source;
}
