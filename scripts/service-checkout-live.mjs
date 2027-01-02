// Applied only to generated staff sale checkout. Production release intentionally blocked.
export const serviceCheckoutReleaseReady=()=>false;
export function enhanceServiceCheckout(source,once,{sample=false}={}){
 const replace=(a,b)=>{source=once(source,a,b);};
 source="import {SERVICE_CATALOGUE,serviceUnitsFor,parseServiceRate,cleanMeteredServiceLines,SERVICE_LIMITS} from './service-billing-model.mjs';\n"+source;
 const runtime=serviceRuntime.toString(),body=runtime.slice(runtime.indexOf('{')+1,runtime.lastIndexOf('}'));
 replace('\nload();','\n'+body+'\nload();');
 replace('function lockStaff(){handoff?.close();staff.lock();staffReference=null;clearSale();}','function lockStaff(){handoff?.close();staff.lock();staffReference=null;clearSale();clearServices();}');
 replace('staff.enable();saleCapable=r.paymentAvailable===true;','staff.enable();serviceCapable=r.serviceAvailable===true&&r.paymentAvailable===true;saleCapable=r.paymentAvailable===true;');
 replace('const info=estimateTotals(rows);','const info=estimateTotals(rows);\n  if(serviceDraft.length){const service=cleanMeteredServiceLines(serviceDraft,0);const sum=info.subtotalPaise===null?null:info.subtotalPaise+service.subtotalPaise;info.overflow=info.overflow||rows.length+serviceDraft.length>SERVICE_LIMITS.lines||sum===null||!Number.isSafeInteger(sum)||sum>SERVICE_LIMITS.subtotalPaise;info.subtotalPaise=info.overflow?null:sum;}');
 replace("const offer=evaluateOffers(","const offer=serviceDraft.length?evaluateOffers([], '',info,true):evaluateOffers(");
 replace("return {rows,...info,label,total,offer};","return {rows,...info,label:serviceDraft.length?t('सामान और सेवा की राशि','Products & services subtotal'):label,total,offer};");
 replace("const record=estimateRecord(estimate,info.rows,method,info.offer);","const record=estimateRecord(estimate,info.rows,method,info.offer);\n  if(serviceDraft.length){record.knownSubtotalPaise=info.subtotalPaise;record.netItemsPaise=info.subtotalPaise;record.discountPaise=0;record.offer=null;}");
 replace("function methodIssue(method,info=totals()){","function methodIssue(method,info=totals()){if(serviceDraft.length&&method==='delivery')return 'FULFILMENT_UNAVAILABLE';");
 replace("const canIssue=()=>list.length>0","const canIssue=()=>hasBill()");
 replace("const canProceed=info=>catalogueVerified","const canProceed=info=>(!serviceDraft.length||serviceCapable&&staff.active&&saleEnabled())&&catalogueVerified");
 replace("if(list.length && canProceed(totals())","if(hasBill() && canProceed(totals())");
 replace("...info, paymentLines:saleLines(), reference:record.reference,","...info, rows:[...info.rows,...servicePrintRows()], paymentLines:saleLines(), reference:record.reference,");
 replace("countText:t(\x60\${info.rows.length} तरह के सामान\x60,\x60\${info.rows.length} \${info.rows.length===1?'item':'items'}\x60),","countText:serviceDraft.length?t((info.rows.length+serviceDraft.length)+' लाइन',(info.rows.length+serviceDraft.length)+' lines'):t(\x60\${info.rows.length} तरह के सामान\x60,\x60\${info.rows.length} \${info.rows.length===1?'item':'items'}\x60),");
 replace("const unit = k => ({piece:","const unit = k => serviceUnitsFor('SVC-BOREWELL').includes(k)||['day','hour'].includes(k)?serviceUnitText(k):({piece:");
 replace("function line(r,i) {","function line(r,i) {\n  if(r.kind==='service')return serviceReceiptLine(r,i);");
 replace("return JSON.stringify(info.offer);","return JSON.stringify(serviceDraft.length?[info.offer,serviceDraft]:info.offer);");

 replace("},requestedCode,...(pricedDelivery?","},requestedCode:serviceDraft.length?'':requestedCode,...(pricedDelivery?");
 replace("overrides:staff.overrides(list)}:payload","overrides:staff.overrides(list),...(serviceDraft.length?{services:serviceDraft}:{})}:payload");
 replace("matchingAck(registration.ack,registrationPayload(registration.requestId));","matchingAck(registration.ack,registrationPayload(registration.requestId))&&(!serviceDraft.length||registration.ack.serviceBillingSaved===true);");
 replace("if(matchingAck(response,payload)){active.ack=response;}","if(matchingAck(response,payload)&&(!serviceDraft.length||response.serviceBillingSaved===true)){active.ack=response;}");
 replace("    \${offerPanel(info)}","    \${servicePanel()}\n    \${serviceDraft.length?'<p class=\"ve-store-notice\">'+t('सेवाओं पर ऑफर और डिलीवरी लागू नहीं हैं।','Service bills use pickup and no offers.')+'</p>':offerPanel(info)}");
 replace("data-stage=\"1\" \${ready?'':'disabled'}","data-stage=\"1\" \${ready&&hasBill()?'':'disabled'}");
 replace("$('#cart-description').textContent=!list.length?","$('#cart-description').textContent=!hasBill()&&!serviceEntry?");
 replace("$('#steps').innerHTML = list.length ?","$('#steps').innerHTML = (hasBill()||serviceEntry) ?");
 replace("$('#desk').hidden = !list.length;","$('#desk').hidden = !hasBill()&&!serviceEntry;");
 replace("$('#jump').hidden = !list.length || stage===1;","$('#jump').hidden = !hasBill() || stage===1;");
 replace("if(!list.length) {\n    document.body.classList.remove('below');","if(!hasBill()&&!serviceEntry) {\n    document.body.classList.remove('below');");
 replace("$('#paper').textContent='';\n    $('#actions').textContent='';","$('#steps').insertAdjacentHTML('beforeend','<button type=\"button\" class=\"plain\" data-service-start>'+t('केवल सेवा का बिल','Service-only bill')+'</button>');\n    $('#paper').textContent='';\n    $('#actions').textContent='';");
 replace("estimate=list.length?await ensureReference(refStorage):null;","estimate=(list.length||serviceEntry||serviceDraft.length)?await ensureReference(refStorage):null;");
 replace("if(!estimate || !list.length)","if(!estimate || !hasBill())");
 replace('write(next);\n    list = next;','write(next);\n    list = next;\n    if(!next.length)clearServices();');
 replace("if ('remove' in d) {","if ('remove' in d) {\n    if(list.length===1&&serviceDraft.length){notice(t('अंतिम सामान हटाने के लिए नई केवल सेवा पर्ची बनाएँ।','Start a new service-only bill to remove the last product.'));return;}");
 replace("if (busy||orderInFlight) return;","if (busy||orderInFlight) return;\n  if('serviceStart' in d){await startServiceEntry();return;}\n  if('serviceRemove' in d&&stage===0&&serviceCapable&&!saleAttempt){serviceDraft=serviceDraft.filter(i=>i.serviceId!==d.serviceRemove);show();return;}");
 replace("if(e.target.matches('[data-staff-line]')){","if(e.target.id==='service-form'){if(!busy&&!orderInFlight&&stage===0&&serviceCapable&&staff.active&&!saleAttempt){try{const data=new FormData(e.target),id=String(data.get('serviceId')),u=String(data.get('unit')),q=String(data.get('quantity')),rate=parseServiceRate(String(data.get('rate')));if(!/^[1-9]\\d{0,3}$/.test(q))throw Error();const line={kind:'service',serviceId:id,unit:u,quantity:Number(q),unitPricePaise:rate};const next=[...serviceDraft.filter(i=>i.serviceId!==id),line];cleanMeteredServiceLines(next,list.length);serviceDraft=next;requestedCode='';details.method='pickup';clearInactiveAddress(details);show();notice(t('सेवा सेव हुई।','Service saved.'));}catch{notice(t('सेवा का सही यूनिट, मात्रा और दाम भरें।','Check service unit, quantity and rate.'));}}return;}\n  if(e.target.matches('[data-staff-line]')){");
 replace("if (f.matches('[data-qty]') && f.isConnected","if(f.id==='service-type'){syncServiceUnits();return;}\n  if(f.id==='service-unit'){const q=$('#service-quantity');q.value=f.value==='job'?'1':q.value;q.readOnly=f.value==='job';return;}\n  if (f.matches('[data-qty]') && f.isConnected");
 // Make the existing service-only prompt start an empty draft without inventing a product row.
 // Callers must still be code-authorized; no service data is persisted to public product storage.
 if(sample){
  replace("servicePanel()}","servicePanel()}"+'\${list.length&&stage===0?\'<button type="button" class="plain" data-service-sample-start>Service-only sample</button>\':\'\'}');
  replace("if('serviceStart' in d){await startServiceEntry();return;}","if('serviceSampleStart' in d&&stage===0){if(!window.confirm(t('नमूना सामान हटाएँ?','Clear sample products?')))return;write([]);list=[];lockStaff();await startServiceEntry();return;}\n  if('serviceStart' in d){await startServiceEntry();return;}");
  replace("paymentAvailable:code==='STAFF-23456789'}),close()","paymentAvailable:code==='STAFF-23456789',serviceAvailable:code==='STAFF-23456789',walkInAvailable:code==='STAFF-23456789'}),close()");
  replace("response=await demoRegistration(payload,sampleCatalogue,rules,deliverySettings,(storeControls?.minDelivery??0)*100);","response=serviceDraft.length?sampleServiceAck(payload,serviceDraft):await demoRegistration(payload,sampleCatalogue,rules,deliverySettings,(storeControls?.minDelivery??0)*100);");
 }else{
  replace("staff.active?await handoff.submit(payload,staff.overrides(list),walkInSale()?saleAttempt?.payment:undefined)","staff.active?serviceDraft.length?await handoff.submitService(payload,staff.overrides(list),serviceDraft,walkInSale()?saleAttempt?.payment:undefined):await handoff.submit(payload,staff.overrides(list),walkInSale()?saleAttempt?.payment:undefined)");
 }
 return source;
}
function serviceRuntime(){
 let serviceDraft=[],serviceCapable=false,serviceEntry=false;
 const serviceAttempts=new Map();
 function clearServices(){serviceDraft=[];serviceCapable=false;serviceEntry=false;}
 function hasBill(){return list.length>0||serviceDraft.length>0;}
 const serviceUnitText=k=>({job:t('काम','job'),foot:t('फीट','ft'),day:t('दिन','day'),hour:t('घंटा','hr')})[k];
 function servicePrintRows(){return serviceDraft.map(i=>{const s=SERVICE_CATALOGUE.find(v=>v.id===i.serviceId);return {kind:'service',title:s.name[lang()]||s.name.en,brand:t('सेवा','Service'),size:'',id:'',qty:i.quantity,unit:i.unit,rate:i.unitPricePaise,amount:i.quantity*i.unitPricePaise};});}
 function serviceReceiptLine(r,i){const item=serviceDraft[i-list.length];return '<div class="line service-line"><span class="serial">'+(i+1)+'</span><div class="item"><strong>'+esc(r.title)+'</strong><small>'+t('सेवा','Service')+'</small></div><span class="rate">'+money(r.rate)+'</span><span class="count">'+r.qty+' '+serviceUnitText(r.unit)+'</span><strong class="amount">'+money(r.amount)+'</strong>'+(stage===0&&!saleAttempt?'<div class="adjust"><button type="button" data-service-remove="'+esc(item.serviceId)+'">'+t('हटाएँ','Remove')+'</button></div>':'')+'</div>';}
 function servicePanel(){if(!staff.active||!serviceCapable||saleAttempt)return '';return '<section class="staff-panel service-panel"><h3>'+t('सेवा जोड़ें','Add service')+'</h3><form id="service-form"><div class="service-field service-field-wide"><label for="service-type">'+t('सेवा','Service')+'</label><select id="service-type" name="serviceId">'+SERVICE_CATALOGUE.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name[lang()]||s.name.en)+'</option>').join('')+'</select></div><div class="service-field"><label for="service-unit">'+t('यूनिट','Unit')+'</label><select name="unit" id="service-unit">'+serviceUnitsFor(SERVICE_CATALOGUE[0].id).map(u=>'<option value="'+u+'">'+serviceUnitText(u)+'</option>').join('')+'</select></div><div class="service-field"><label for="service-quantity">'+t('मात्रा','Quantity')+'</label><input name="quantity" id="service-quantity" inputmode="numeric" maxlength="4" value="1" readonly required></div><div class="service-field service-field-wide"><label for="service-rate">'+t('प्रति यूनिट दाम ₹','Unit rate ₹')+'</label><input name="rate" id="service-rate" inputmode="decimal" maxlength="9" required></div><button type="submit" class="plain service-save">'+t('सेवा सेव करें','Save service')+'</button><small>'+t('उसी सेवा को फिर सेव करने पर उसकी राशि बदल जाएगी।','Saving the same service again replaces its charge.')+'</small></form></section>';}
 function syncServiceUnits(){const type=$('#service-type'),u=$('#service-unit'),q=$('#service-quantity');if(!type||!u||!q)return;u.innerHTML=serviceUnitsFor(type.value).map(k=>'<option value="'+k+'">'+serviceUnitText(k)+'</option>').join('');q.value='1';q.readOnly=u.value==='job';}
 async function startServiceEntry(){if(list.length||busy||orderInFlight)return;busy=true;try{estimate=await ensureReference(refStorage);serviceEntry=true;const [snapshot,promos,fees]=await Promise.all([fetchCatalogue(),fetchRules(),fetchDeliverySettings()]);catalogue=snapshot.products;storeControls=snapshot.controls;rules=promos.rules;offerVerified=promos.verified;deliverySettings=fees;catalogueVerified=true;stage=0;show();notice(t('सेवा जोड़ने के लिए दुकान कोड लगाएँ।','Enter the shop code to add services.'));}catch{serviceEntry=false;notice(t('फिर कोशिश करें।','Please retry.'));}finally{busy=false;}}
 function sampleServiceAck(payload,services){
  if(!demo)throw Error('SAMPLE_ONLY');const checked=cleanMeteredServiceLines(services,payload.estimate.items.length),e=payload.estimate;
  const sum=e.items.reduce((n,i)=>n+i.amountPaise,0)+checked.subtotalPaise;
  if(sum!==e.netItemsPaise||sum!==e.knownSubtotalPaise||e.delivery.method!=='pickup'||e.delivery.feePaise!==0||e.discountPaise!==0||e.offer!==null||e.unpricedItems)throw Error('BAD_REQUEST');
  const fingerprint=JSON.stringify([payload,services]),prior=serviceAttempts.get(e.reference);
  if(prior&&prior!==fingerprint)throw Error('REQUEST_CONFLICT');serviceAttempts.set(e.reference,fingerprint);
  return {ok:true,version:1,status:'registered',reference:e.reference,requestId:payload.requestId,serviceBillingSaved:true,...(payload.version===2?{pickupAddressSaved:true}:{}),...(payload.version===4?{walkInSaved:true}:{})};
 }
}
