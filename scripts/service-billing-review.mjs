import {SERVICE_CATALOGUE,SAMPLE_PRODUCTS,unitsFor,parseServiceRate,quoteLine,createServiceReview,blankPayment,evaluatePayment} from './service-billing-review-model.mjs';
const $=id=>document.getElementById(id), review=createServiceReview();
const money=n=>'₹'+(n/100).toLocaleString('en-IN',{maximumFractionDigits:2});
const unitName={job:'कुल चार्ज / Fixed charge',foot:'फुट / Foot',day:'दिन / Day',hour:'घंटा / Hour',piece:'पीस / Piece'};
const option=(value,label)=>new Option(label,value);
function status(message){$('feedback').textContent=message;}
for(const s of SERVICE_CATALOGUE)$('service-id').add(option(s.id,s.name.hi+' / '+s.name.en));
for(const p of SAMPLE_PRODUCTS)$('product-id').add(option(p.id,p.hi+' / '+p.en));
function updateServiceUnits(unit){
 const allowed=unitsFor($('service-id').value);$('unit').replaceChildren(...allowed.map(x=>option(x,unitName[x])));
 $('unit').value=allowed.includes(unit)?unit:allowed[0];syncUnit();
}
function syncUnit(){const fixed=$('unit').value==='job';$('quantity').disabled=fixed;if(fixed)$('quantity').value='1';updateQuote();}
function productRate(){const p=SAMPLE_PRODUCTS.find(p=>p.id===$('product-id').value);$('product-rate').value=String(p.rate/100);}
function readLine(kind){
 const service=kind==='service';
 return {kind,id:$(service?'service-id':'product-id').value,unit:service?$('unit').value:'piece',
 quantity:Number($(service?'quantity':'product-qty').value),ratePaise:parseServiceRate($(service?'rate':'product-rate').value)};
}
function updateQuote(){try{$('service-quote').textContent=money(quoteLine(readLine('service')).amountPaise);}catch{$('service-quote').textContent='—';}}
function paymentDraft(){const p=blankPayment();p.mode=$('payment-mode').value;for(const method of ['cash','upi','bank'])p.amounts[method]=$(method).value;return p;}
function paymentUI(){
 const s=review.state(), mode=$('payment-mode').value, p=evaluatePayment(s.totalPaise,paymentDraft());
 $('methods').hidden=!['full','partial'].includes(mode);
 $('paid').textContent=p.ok?money(p.paid):'—';$('due').textContent=p.ok?money(p.due):'—';
 $('confirm').disabled=!s.unlocked||!!s.confirmed||!p.ok;
}
function clearPayment(){$('payment-mode').value='';for(const m of ['cash','upi','bank'])$(m).value='';paymentUI();}
function editLine(item){
 if(item.kind==='service'){$('service-id').value=item.id;updateServiceUnits(item.unit);$('quantity').value=String(item.quantity);$('rate').value=String(item.ratePaise/100);updateQuote();$('rate').focus();}
 else{$('product-id').value=item.id;$('product-qty').value=String(item.quantity);$('product-rate').value=String(item.ratePaise/100);$('product-rate').focus();}
}
function render(){
 const s=review.state();$('workspace').hidden=!s.unlocked;$('unlock').hidden=s.unlocked;
 const rows=$('rows');rows.replaceChildren();
 if(!s.items.length){const empty=document.createElement('p');empty.className='empty';empty.textContent='पर्ची खाली है। सेवा या सामान जोड़ें। / Start with a service or product.';rows.append(empty);}
 for(const item of s.items){
  const row=document.createElement('div');row.className='bill-row';
  const details=document.createElement('div'), name=document.createElement('strong'), meta=document.createElement('small'), amount=document.createElement('div');
  name.textContent=item.hi+' / '+item.en;meta.textContent=(item.kind==='service'?'सेवा · ':'सामान · ')+item.quantity+' × '+money(item.ratePaise)+' · '+unitName[item.unit];
  amount.className='amount';amount.textContent=money(item.amountPaise);details.append(name,meta);
  if(!s.confirmed){const controls=document.createElement('div');controls.className='row-actions';
   const edit=document.createElement('button'),remove=document.createElement('button');edit.type=remove.type='button';edit.textContent='बदलें / Edit';remove.textContent='हटाएँ / Remove';
   edit.addEventListener('click',()=>editLine(item));remove.addEventListener('click',()=>{review.remove(item.kind,item.id);clearPayment();render();status('हटा दिया / Removed');});
   controls.append(edit,remove);details.append(controls);}
  row.append(details,amount);rows.append(row);
 }
 $('products-total').textContent=money(s.productPaise);$('services-total').textContent=money(s.servicePaise);$('total').textContent=money(s.totalPaise);
 for(const form of ['service-form','product-form'])for(const el of $(form).elements)el.disabled=!!s.confirmed||(el.id==='quantity'&&$('unit').value==='job');
 for(const m of ['payment-mode','cash','upi','bank'])$(m).disabled=!!s.confirmed;
 $('receipt').hidden=!s.confirmed;$('print').hidden=!s.confirmed;
 if(s.confirmed)$('receipt').textContent='केवल नमूना — जमा / Paid '+money(s.confirmed.payment.paid)+' · बाकी / Due '+money(s.confirmed.payment.due);
 paymentUI();
}
function add(kind){try{review.put(readLine(kind));clearPayment();render();status('✓ पर्ची में सेव / Added or updated');}catch{status('सही मात्रा और दर भरें। / Enter a valid quantity and rate.');}}
$('unlock-form').addEventListener('submit',e=>{e.preventDefault();if(!review.unlock($('code').value.trim())){$('unlock-status').textContent='सही नमूना कोड डालें / Enter the displayed sample code';return;}$('code').value='';$('unlock-status').textContent='';render();$('service-id').focus();});
$('service-id').addEventListener('change',()=>updateServiceUnits());
$('unit').addEventListener('change',syncUnit);
for(const id of ['quantity','rate'])$(id).addEventListener('input',updateQuote);
$('product-id').addEventListener('change',productRate);
$('service-form').addEventListener('submit',e=>{e.preventDefault();add('service');});
$('product-form').addEventListener('submit',e=>{e.preventDefault();add('product');});
$('payment-mode').addEventListener('change',()=>{for(const m of ['cash','upi','bank'])$(m).value='';if($('payment-mode').value==='full')$('cash').value=String(review.state().totalPaise/100);paymentUI();});
for(const m of ['cash','upi','bank'])$(m).addEventListener('input',paymentUI);
$('confirm').addEventListener('click',()=>{try{review.confirm(paymentDraft());render();status('✓ केवल नमूना बिल पक्का हुआ / Sample confirmed. No real record created.');}catch{status('भुगतान राशि जाँचें / Check payment amounts.');}});
$('print').addEventListener('click',()=>{if(review.state().confirmed)window.print();});
$('reset').addEventListener('click',()=>{review.reset();$('rate').value='';$('quantity').value='1';$('product-qty').value='1';productRate();updateServiceUnits();clearPayment();status('');render();$('code').focus();});
updateServiceUnits();productRate();render();
