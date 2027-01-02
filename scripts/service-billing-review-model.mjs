// REVIEW ONLY: no registration, authorization, persistence or network.
import {SERVICE_CATALOGUE,SERVICE_LIMITS,parseServiceRate,cleanServiceLine} from './service-billing-model.mjs';
import {blankPayment,evaluatePayment} from './shop-payment-review.mjs';
export {SERVICE_CATALOGUE,parseServiceRate,blankPayment,evaluatePayment};
const unitMap=Object.freeze({'SVC-BOREWELL':['job','foot'],'SVC-RENTAL':['job','day','hour'],'SVC-PLUMBING':['job','hour'],'SVC-LABOUR':['job','day','hour'],'SVC-OTHER':['job']});
export const unitsFor=id=>Object.hasOwn(unitMap,id)?[...unitMap[id]]:[];
export const SAMPLE_PRODUCTS=Object.freeze([
 Object.freeze({id:'DEMO-PIPE',hi:'यूपीवीसी पाइप',en:'UPVC pipe',rate:45000}),
 Object.freeze({id:'DEMO-ELBOW',hi:'यूपीवीसी एल्बो',en:'UPVC elbow',rate:4500})
]);
const fail=code=>{throw Error(code)};
const exact=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export function quoteLine(raw){
 if(!exact(raw,['kind','id','unit','quantity','ratePaise'])||
    !Number.isInteger(raw.quantity)||raw.quantity<1||raw.quantity>9999||
    !Number.isSafeInteger(raw.ratePaise)||raw.ratePaise<1||raw.ratePaise>SERVICE_LIMITS.ratePaise)fail('INVALID_LINE');
 const service=raw.kind==='service'?SERVICE_CATALOGUE.find(s=>s.id===raw.id):null;
 const product=raw.kind==='product'?SAMPLE_PRODUCTS.find(p=>p.id===raw.id):null;
 if(!service&&!product)fail('INVALID_LINE');
 if(service&&!unitsFor(service.id).includes(raw.unit)||product&&raw.unit!=='piece'||raw.unit==='job'&&raw.quantity!==1)fail('INVALID_UNIT');
 // Reuse the Phase 1 contract for fixed charges; metered quotes are preview only.
 if(service&&raw.unit==='job')cleanServiceLine({kind:'service',serviceId:raw.id,unit:'job',quantity:1,unitPricePaise:raw.ratePaise});
 const amountPaise=raw.quantity*raw.ratePaise;
 if(!Number.isSafeInteger(amountPaise)||amountPaise>SERVICE_LIMITS.subtotalPaise)fail('TOTAL_LIMIT');
 return {...raw,amountPaise,hi:service?.name.hi??product.hi,en:service?.name.en??product.en};
}
export function billSummary(lines){
 if(!Array.isArray(lines)||lines.length>SERVICE_LIMITS.lines)fail('LINE_LIMIT');
 let productPaise=0,servicePaise=0;const seen=new Set();
 const items=lines.map(raw=>{
  const item=quoteLine(raw),key=item.kind+':'+item.id;
  if(seen.has(key))fail('DUPLICATE_LINE');seen.add(key);
  if(item.kind==='service')servicePaise+=item.amountPaise;else productPaise+=item.amountPaise;
  return item;
 });
 const totalPaise=productPaise+servicePaise;
 if(!Number.isSafeInteger(totalPaise)||totalPaise>SERVICE_LIMITS.subtotalPaise)fail('TOTAL_LIMIT');
 return {items,productPaise,servicePaise,totalPaise};
}
export function createServiceReview(){
 let unlocked=false,lines=[],confirmed=null;
 const editable=()=>{if(!unlocked||confirmed)fail('LOCKED');};
 const snapshot=()=>({unlocked,confirmed:confirmed?structuredClone(confirmed):null,...billSummary(lines)});
 return {
  unlock(code){if(code!=='STAFF-23456789')return false;unlocked=true;return true;},
  state:snapshot,
  put(raw){editable();const clean=quoteLine(raw);const next=lines.filter(x=>x.kind!==clean.kind||x.id!==clean.id);
   next.push({...raw});billSummary(next);lines=next;return snapshot();},
  remove(kind,id){editable();lines=lines.filter(x=>x.kind!==kind||x.id!==id);return snapshot();},
  confirm(draft){editable();const bill=billSummary(lines),payment=evaluatePayment(bill.totalPaise,draft);
   if(!payment.ok)fail('INVALID_PAYMENT');confirmed={bill,payment};return snapshot();},
  reset(){unlocked=false;lines=[];confirmed=null;return snapshot();}
 };
}
