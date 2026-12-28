// Generated-review-only payment calculator. No network, storage or real payment writes.
export const paymentMethods=['cash','upi','bank'];
export function blankPayment(){return {mode:'',amounts:{cash:'',upi:'',bank:''},note:'',printNote:false};}
export function parsePaymentAmount(raw){
  if(typeof raw!=='string')return null;
  const s=raw.trim();if(s==='')return 0;
  if(!/^\d{1,9}(?:\.\d{1,2})?$/.test(s))return null;
  const [whole,fraction='']=s.split('.');
  const value=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  return Number.isSafeInteger(value)?value:null;
}
export function evaluatePayment(total,draft){
  if(!Number.isSafeInteger(total)||total<=0)return {ok:false,error:'total'};
  if(!['full','partial','unpaid'].includes(draft.mode))return {ok:false,error:'mode'};
  const entries=paymentMethods.map(method=>({method,paise:parsePaymentAmount(draft.amounts[method])}));
  if(entries.some(e=>e.paise===null))return {ok:false,error:'amount'};
  const paid=entries.reduce((s,e)=>s+e.paise,0);
  if(!Number.isSafeInteger(paid)||paid>total)return {ok:false,error:'excess'};
  if(draft.mode==='unpaid'&&paid!==0||draft.mode==='full'&&paid!==total||draft.mode==='partial'&&(paid<=0||paid>=total))return {ok:false,error:'modeAmount'};
  const note=typeof draft.note==='string'?draft.note.trim():'';
  if(note.length>180||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(note))return {ok:false,error:'note'};
  return {ok:true,paid,due:total-paid,entries:entries.filter(e=>e.paise>0),printNote:draft.printNote===true?note:''};
}
export function paymentPrintLines(total,draft,t,money){
  const r=evaluatePayment(total,draft);if(!r.ok)return [];
  const names={cash:t('नकद','Cash'),upi:'UPI',bank:t('बैंक','Bank')};
  return [t('नमूना भुगतान — रसीद नहीं','SAMPLE PAYMENT — NOT A RECEIPT'),
    t('कुल','Total')+' '+money(total)+' · '+t('जमा','Paid')+' '+money(r.paid)+' · '+t('बाकी','Due')+' '+money(r.due),
    ...(r.entries.length?[r.entries.map(e=>names[e.method]+' '+money(e.paise)).join(' · ')]:[]),
    ...(r.printNote?[t('नोट: ','Note: ')+r.printNote]:[])];
}
export function enhancePaymentReview(source,once){
  source=once(source,'const staffAllowed=false;','const staffAllowed=true; // fictional review only');
  source=once(source,'import {createStaffHandoff} from \'./staff-price-handoff.js?v=24e1\';',`import {blankPayment,evaluatePayment,paymentPrintLines,paymentMethods} from './shop-payment-review.js';
const createStaffHandoff=()=>({unlock:async code=>({ok:code==='STAFF-23456789'}),close(){}});
let payment=blankPayment(),paymentKey='';
`);
  source=once(source,'function lockStaff(){handoff?.close();staff.lock();staffReference=null;}','function lockStaff(){handoff?.close();staff.lock();staffReference=null;payment=blankPayment();paymentKey=\'\';}');
  source=once(source,'response=await demoRegistration(payload,catalogue,rules,deliverySettings,(storeControls?.minDelivery??0)*100);',`const sampleCatalogue=catalogue.map(p=>({...p,sizes:p.sizes.map((s,i)=>{
      const occurrence=p.sizes.slice(0,i).filter(x=>x.name===s.name).length;
      const v=staff.overrides(list).find(x=>x.productId===p.id&&x.brand===p.brand&&x.size===s.name&&x.occurrence===occurrence&&x.unit===p.unit);
      return v?{...s,mrp:v.sellingPaise/100}:s;
    })}));
    response=await demoRegistration(payload,sampleCatalogue,rules,deliverySettings,(storeControls?.minDelivery??0)*100);`);
  source=once(source,'function billData(info) {',`
function paymentTotal(info=totals()){
  const fee=currentDeliveryQuote(info).feePaise;
  return canProceed(info)&&!info.missing&&Number.isSafeInteger(fee)&&Number.isSafeInteger(info.offer.netPaise+fee)?info.offer.netPaise+fee:null;
}
function syncPayment(){
  const key=staff.active&&stage===2&&estimate?registrationFingerprint():'';
  if(key!==paymentKey){payment=blankPayment();paymentKey=key;}
}
function paymentLines(info=totals()){
  return staff.active&&stage===2&&registered()?paymentPrintLines(paymentTotal(info),payment,t,money):[];
}
function paymentPanel(info){
  if(!staff.active||stage!==2)return '';
  const total=paymentTotal(info);
  if(total===null)return '<p class="ve-store-notice">'+t('पहले सभी दाम व डिलीवरी शुल्क तय करें।','Complete prices and delivery charges first.')+'</p>';
  const methods={cash:t('नकद','Cash'),upi:'UPI',bank:t('बैंक','Bank')};
  return \`<section class="payment-review" aria-label="\${t('भुगतान','Payment')}">
    <div class="payment-head"><span class="payment-mark" aria-hidden="true">₹</span><div><h3>\${t('भुगतान','Payment')}</h3><p>\${t('केवल नमूना · असली लेन-देन नहीं','Review only · no real transaction')}</p></div></div>
    <label for="payment-mode">\${t('भुगतान की स्थिति','Payment status')}</label>
    <select id="payment-mode"><option value="">\${t('चुनें','Choose')}</option>\${[['full',t('पूरा भुगतान','Fully paid')],['partial',t('कुछ भुगतान','Partially paid')],['unpaid',t('पूरा बाकी','Unpaid')]].map(([v,label])=>'<option value="'+v+'" '+(payment.mode===v?'selected':'')+'>'+label+'</option>').join('')}</select>
    <div id="payment-methods" \${['partial','full'].includes(payment.mode)?'':'hidden'}>
      <p>\${t('एक या अधिक तरीकों से जमा राशि भरें।','Enter amounts for one or more methods.')}</p>
      \${paymentMethods.map(m=>'<label class="payment-method">'+methods[m]+'<input data-payment-method="'+m+'" inputmode="decimal" maxlength="12" placeholder="₹ 0" value="'+esc(payment.amounts[m])+'"></label>').join('')}
    </div>
    <div class="payment-totals"><div><small>\${t('कुल राशि','Total')}</small><strong>\${money(total)}</strong></div><div><small>\${t('जमा','Paid')}</small><strong id="payment-paid">—</strong></div><div><small>\${t('बाकी','Due')}</small><strong id="payment-due">—</strong></div></div>
    <p id="payment-feedback" role="status"></p>
    <label for="payment-note">\${t('नोट (वैकल्पिक)','Note (optional)')}</label><textarea id="payment-note" maxlength="180" rows="2" placeholder="\${t('जैसे, बाकी रकम सोमवार को','Example: balance due Monday')}">\${esc(payment.note)}</textarea>
    <label class="payment-print-choice"><input id="payment-print-note" type="checkbox" \${payment.printNote?'checked':''}>\${t('नोट बिल पर भी छापें','Print note on bill')}</label>
    <p class="payment-private">\${t('नोट सामान्यतः निजी है। यहाँ केवल काल्पनिक जानकारी भरें।','Note is private by default. Use fictional information only.')}</p>
  </section>\`;
}
function updatePayment(){
  if(!staff.active||stage!==2||!$('#payment-mode'))return;
  const r=evaluatePayment(paymentTotal(),payment);
  $('#payment-paid').textContent=r.ok?money(r.paid):'—';
  $('#payment-due').textContent=r.ok?money(r.due):'—';
  const errors={total:t('कुल राशि तय करें।','Complete the total.'),mode:'',amount:t('सही राशि भरें।','Enter valid amounts.'),excess:t('जमा राशि कुल से अधिक है।','Payment exceeds the total.'),modeAmount:t('रकम और स्थिति मिलाएँ।','Amounts must match the selected status.'),note:t('सही नोट भरें।','Enter a valid note.')};
  $('#payment-feedback').textContent=r.ok?t('✓ नमूना भुगतान तैयार है','✓ Sample payment ready'):errors[r.error];
  const paper=$('#payment-paper');
  if(paper){const lines=paymentLines();paper.replaceChildren(...lines.map(line=>{const p=document.createElement('p');p.textContent=line;return p;}));paper.hidden=!lines.length;}
}
document.addEventListener('input',e=>{
  if(!staff.active||stage!==2)return;
  const m=e.target.dataset?.paymentMethod;
  if(paymentMethods.includes(m))payment.amounts[m]=e.target.value;
  else if(e.target.id==='payment-note')payment.note=e.target.value;
  else return;
  updatePayment();
});
document.addEventListener('change',e=>{
  if(!staff.active||stage!==2)return;
  if(e.target.id==='payment-mode'){
    payment.mode=e.target.value;payment.amounts={cash:'',upi:'',bank:''};
    if(payment.mode==='full')payment.amounts.cash=(paymentTotal()/100).toFixed(2);
    $('#payment-methods').hidden=!['full','partial'].includes(payment.mode);
    for(const m of paymentMethods)$('[data-payment-method="'+m+'"]').value=payment.amounts[m];
  }else if(e.target.id==='payment-print-note')payment.printNote=e.target.checked;else return;
  updatePayment();
});
function billData(info) {`);
  source=once(source,'...info, reference:record.reference,','...info, paymentLines:paymentLines(info), reference:record.reference,');
  source=once(source,'<div id="price-breakdown">\${priceBreakdown(b)}</div>','<div id="price-breakdown">\${priceBreakdown(b)}</div><section id="payment-paper" class="payment-paper" \${b.paymentLines.length?\'\':\'hidden\'}>\${b.paymentLines.map(line=>\'<p>\'+esc(line)+\'</p>\').join(\'\')}</section>');
  source=once(source,'    \${orderButton()}','    \${paymentPanel(info)}\n    \${orderButton()}');
  source=once(source,'  const info = totals();\n  $(\'#paper\').innerHTML','  const info = totals();\n  syncPayment();\n  $(\'#paper\').innerHTML');
  source=once(source,"}\n// The mobile shortcut only moves focus.","  updatePayment();\n}\n// The mobile shortcut only moves focus.");
  source=once(source,"async function prepareExportReference(button){",`async function prepareExportReference(button){
  if(staff.active&&payment.mode&&!evaluatePayment(paymentTotal(),payment).ok){notice(t('पहले भुगतान की राशि ठीक करें।','Correct the payment amounts before printing.'));return false;}`);
  source=once(source,"import('./bill-pdf.js?v=23a2')","import('./bill-payment-review-pdf.js')");
  return source;
}
