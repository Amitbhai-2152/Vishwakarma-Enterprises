import assert from 'node:assert/strict';
import {blankPayment} from '../scripts/shop-payment-review.mjs';
import {validSaleAck,salePaymentPayload,saleFileNames,saleShareText,saleShareChoice,saleShareChatUrl} from '../scripts/staff-sale-live.mjs';
const p=blankPayment();p.mode='partial';p.amounts.cash='120.25';p.amounts.upi='79.75';p.note='Private\nNote';
assert.deepEqual(salePaymentPayload(100000,p),{mode:'partial',allocations:[{method:'CASH',amount:12025},{method:'UPI',amount:7975}],note:'Private Note'});
p.printNote=true;assert.equal(salePaymentPayload(100000,p).note,'Private Note');
p.amounts.bank='900';assert.equal(salePaymentPayload(100000,p),null);
const a={ok:true,reference:'VE-ABCDEFGH',totalPaise:100000,paidPaise:20000,duePaise:80000};
assert(validSaleAck(a,a.reference,100000,20000));
for(const bad of [{...a,ok:false},{...a,paidPaise:20001},{...a,duePaise:0},{...a,reference:'VE-ABCDEFGJ'}])assert(!validSaleAck(bad,a.reference,100000,20000));
assert.deepEqual(saleFileNames(a.reference,'jpg',2,false),['VE-ABCDEFGH-page-1.jpg','VE-ABCDEFGH-page-2.jpg']);
assert.deepEqual(saleFileNames(a.reference,'pdf',1,true),['VE-ABCDEFGH-DEMO.pdf']);
assert.throws(()=>saleFileNames('../bad','pdf',1,false));
console.log('PASS staff sale amount, note normalization, exact acknowledgement and live/sample file names.');

const en=(hi,en)=>en,hi=(hi,en)=>hi,link='https://vishwakarma-enterprises.navodaya2152.workers.dev/';
for(const translate of [en,hi]){
 const caption=saleShareText(translate);assert(caption.endsWith('\n'+link));assert(!caption.includes('DEMO'));assert(!caption.includes('VE-ABCDEFGH'));
 const chat=new URL(saleShareChatUrl('+919876543210',translate));assert.equal(chat.origin,'https://wa.me');assert.equal(chat.pathname,'/919876543210');assert.equal(chat.searchParams.get('text'),caption);assert.equal([...chat.searchParams.keys()].length,1);
 for(const format of ['pdf','jpg']){
  const files=[new File(['dummy'],'DEMO.'+format,{type:format==='pdf'?'application/pdf':'image/jpeg'})];
  let attempts=[];const nav={share(){throw Error('not called during capability checks');},canShare(payload){attempts.push(payload);return true;}};
  const full=saleShareChoice(nav,files,translate);assert.equal(full.text,caption);assert.equal(full.files,files);assert.equal(attempts.length,1);
  const fallback=saleShareChoice({...nav,canShare:p=>!p.text},files,translate);assert.equal(fallback.files,files);assert(!('text' in fallback));
  assert.equal(saleShareChoice({...nav,canShare:()=>false},files,translate),null);
  assert.equal(saleShareChoice({...nav,canShare:p=>{if(p.text)throw Error('unsupported');return true;}},files,translate).files,files);
  assert.equal(saleShareChoice(nav,files,translate,true).text,saleShareText(translate,true));
 }
}
assert.equal(saleShareChatUrl('https://evil.invalid',en),'');assert.equal(saleShareChatUrl('+911234567890',en),'');assert.match(saleShareText(en,true),/^SAMPLE BILL/);
assert.equal(saleShareChoice({},[{}],en),null);
console.log('PASS: bilingual fixed shop caption, PDF/JPG share payloads, file-only fallback and encoded WhatsApp draft; no automatic sending.');
