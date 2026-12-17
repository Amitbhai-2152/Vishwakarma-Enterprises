import {demoRegisterKey} from './register-client.js';
const box=document.querySelector('#records'),count=document.querySelector('#count');
let rows=[];try{rows=JSON.parse(sessionStorage.getItem(demoRegisterKey)||'[]');if(!Array.isArray(rows))rows=[];}catch{}
const create=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e;};
const string=v=>String(v??'').replace(/^'/,'');
const money=v=>typeof v==='number'?'₹'+v.toLocaleString('en-IN',{maximumFractionDigits:2}):String(v||'Pending');
count.textContent=rows.length+' sample '+(rows.length===1?'record':'records');
if(!rows.length)box.append(create('p','empty','No estimates registered yet. Return to the preview, enter fictional buyer details and register the estimate.'));
for(const r of [...rows].reverse()){
  if(!Array.isArray(r)||r.length<21)continue;
  const card=create('article','record'),head=create('div','recordhead'),identity=create('div');
  identity.append(create('div','private',r[0]),create('div','public','Customer reference: '+r[2]));
  let date='';try{date=new Date(r[3]).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'});}catch{}
  head.append(identity,create('div','recordtime',date+' IST · '+r[17]));card.append(head);
  const grid=create('div','recordgrid');
  for(const [label,value,cls] of [['Buyer / ग्राहक',string(r[5])],['Mobile',string(r[6])],['Fulfilment',r[7]==='delivery'?'Home delivery':'Store pickup'],['Address',string(r[8])||'—'],['Items MRP',money(r[10])],['Discount',money(r[12]),'money'],['Net items',money(r[13]),'money'],['Delivery / final',money(r[15])],['Offer',r[16]||'—'],['Instructions',string(r[9])||'—']]){
    const field=create('div','field');field.append(create('small','',label),create('b',cls||'',value));grid.append(field);
  }
  card.append(grid);
  const details=create('details'),summary=create('summary','','View item details'),list=create('ul');details.append(summary,list);
  try{for(const item of JSON.parse(r[18]))list.append(create('li','',item.name+' · '+item.brand+' · '+item.size+' × '+item.quantity+' — '+money(item.amountPaise===null?null:item.amountPaise/100)));}catch{}
  card.append(details);box.append(card);
}
