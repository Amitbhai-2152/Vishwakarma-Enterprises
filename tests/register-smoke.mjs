import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
execFileSync(process.execPath,['scripts/build-register.mjs','--check'],{cwd:root});
const bundle=fs.readFileSync(new URL('../apps-script/Code.gs',import.meta.url),'utf8');
let now=Date.parse("2026-12-20T06:00:00Z");
class TestDate extends Date {constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
const rows=[];
const props=new Map([['PRIVATE_REGISTER_SPREADSHEET_ID','TEST_SHEET']]);
let held=false,locks=0,flushes=0,external=0,failAppend=false,failProperty=false,available=true;
let mrp=450,controlMode='inquire',operational=null;
const defaultFees={schemaVersion:1,enabled:false,unknownVillage:'request',freeDeliveryEnabled:false,freeDeliveryMinPaise:null,villages:[]};let deliverySettings=defaultFees,feeAvailable=true;const feeFetches=[];
const formats=[];
function range(row,col,n=1,m=1,data=rows){
  return {getValues(){return Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>data[row+i-1]?.[col+j-1]??''))},
    setNumberFormat(v){formats.push(v);return this;},setValues(values){
      assert.equal(values.length,n);if(row>1){assert.equal(held,true,'writes must hold script lock');if(failAppend){failAppend=false;throw Error('append failed');}}
      for(let i=0;i<n;i++){if(!data[row+i-1])data[row+i-1]=[];for(let j=0;j<m;j++)data[row+i-1][col+j-1]=values[i][j];}return this;},
    setBackground(){return this},setFontColor(){return this},setFontWeight(){return this}};
}
const sheet={getLastRow:()=>rows.length,getRange:range,getMaxRows:()=>1000,setFrozenRows(){},setColumnWidth(){},setColumnWidths(){},hideColumns(){},insertRowsAfter(){}};
const restrictionRows=[];let restrictionCreated=false;
const restrictionSheet={getLastRow:()=>restrictionRows.length,getRange:(r,c,n=1,m=1)=>range(r,c,n,m,restrictionRows),getMaxRows:()=>1000,getSheetId:()=>42,setFrozenRows(){},setColumnWidths(){},hideColumns(){},insertRowsAfter(){}};
let bookName='Vishwakarma Enterprises – Estimate Register (TEST)';
const spreadsheet={getSheetByName:name=>name==='Order Restrictions'?(restrictionCreated?restrictionSheet:null):sheet,getName:()=>bookName,insertSheet(name){assert.equal(name,'Order Restrictions');restrictionCreated=true;return restrictionSheet;},getId:()=>'TEST_SHEET',setSpreadsheetTimeZone(v){assert.equal(v,'Asia/Kolkata')}};
const rawProducts=()=>[{id:'P001',brand:'Prince',name:{hi:'पाइप',en:'Pipe'},unit:'piece',availability:'available',sizes:[{name:'1 inch',mrp}]}];
const offerConfig={schemaVersion:1,offers:[]};
const ctx=vm.createContext({console,Date:TestDate,JSON,Math,Set,Map,Number,String,Array,Error,
  SpreadsheetApp:{openById:()=>spreadsheet,getActiveSpreadsheet:()=>spreadsheet,flush(){assert(held||rows.length===1);flushes++}},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k)??null,setProperty(k,v){if(failProperty&&k==='PRIVATE_REGISTER_HIGH_WATER'){failProperty=false;throw Error('ack lost');}props.set(k,v)}})},
  LockService:{getScriptLock(){return {tryLock(){assert(!held);held=true;locks++;return true},releaseLock(){assert(held);held=false}}}},
  Utilities:{DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'UTF-8'},computeDigest:(_,s)=>[...crypto.createHash('sha256').update(s).digest()],computeHmacSha256Signature:(s,k)=>[...crypto.createHmac('sha256',k).update(s).digest()]},
  UrlFetchApp:{fetch(url){feeFetches.push(url);assert.match(url,/^https:\/\/raw\.githubusercontent\.com\/Amitbhai-2152\/Vishwakarma-Enterprises\/(main|ve-test-customer)\/data\/delivery-settings\.json\?v=/);return {getResponseCode:()=>feeAvailable?200:503,getContentText:()=>JSON.stringify(deliverySettings)}},fetchAll(){external++;return [rawProducts(),offerConfig,operational??{schemaVersion:1,mrpMode:controlMode}].map(v=>({getResponseCode:()=>available?200:503,getContentText:()=>JSON.stringify(v)}))}},
  ContentService:{MimeType:{JSON:'json'},createTextOutput(s){return{setMimeType(){return JSON.parse(s)}}}}
});
vm.runInContext(bundle,ctx);
vm.runInContext('setupRegister()',ctx);
assert.equal(rows.length,1);
const raw=JSON.stringify({version:1,requestId:'1'.repeat(32),estimate:{schemaVersion:2,reference:'VE-AAAAAAAA',createdAt:'2026-12-17T12:00:00.000Z',currency:'INR',
  items:[{productId:'P001',brand:'Prince',size:'1 inch',occurrence:0,unit:'piece',quantity:4,unitMrpPaise:45000,amountPaise:180000}],
  knownSubtotalPaise:180000,unpricedItems:0,discountPaise:0,netItemsPaise:180000,offer:null,delivery:{method:'pickup',feePaise:0},status:'unconfirmed'},
  contact:{name:'=HYPERLINK("https://example.invalid")',mobile:'9876543210',address:'',note:'@note'},requestedCode:''});
const request=JSON.parse(raw);
const post=(v)=>{ctx.event={postData:{contents:typeof v==='string'?v:JSON.stringify(v)}};return vm.runInContext('doPost(event)',ctx)};
const clone=v=>JSON.parse(JSON.stringify(v));
const next=(ch,id)=>({...clone(request),requestId:ch.repeat(32),estimate:{...clone(request.estimate),reference:'VE-'+id.repeat(8)}});
const a=post(request);assert(a.ok);assert.equal(a.reference,'VE-AAAAAAAA');assert.equal(Object.keys(a).length,5);assert(!JSON.stringify(a).includes('VE-000001'));
assert.equal(rows[1][0],'VE-000001');assert.equal(rows[1][5][0],"'");assert.equal(rows[1][9][0],"'");assert.equal(rows[1][6],"'9876543210");assert.equal(rows[1][10],1800);assert.equal(rows[1][15],1800);
assert.equal(rows[1][19].length,64);assert.equal(rows[1][20].length,64);assert.notEqual(rows[1][19],request.requestId);
mrp=475;assert.deepEqual(post(request),a,'exact retry after price change returns same acknowledgment');assert.equal(rows.length,2);assert.equal(external,1);
const b=next('2','B');assert.equal(post(b).code,'PRICE_CHANGED');assert.equal(rows.length,2);mrp=450;
const altered=clone(request);altered.contact.note='Changed';assert.equal(post(altered).code,'REQUEST_CONFLICT');
const collision={...clone(request),requestId:'3'.repeat(32)};assert.equal(post(collision).code,'REFERENCE_CONFLICT');
const invalid=next('4','C');invalid.contact.mobile='1234';assert.equal(post(invalid).code,'BAD_CONTACT');
const forged=next('5','D');forged.estimate.discountPaise=10000;forged.estimate.netItemsPaise=170000;assert.equal(post(forged).code,'PRICE_CHANGED');
const delivery=next('6','E');delivery.estimate.delivery={method:'delivery',feePaise:null};assert.equal(post(delivery).code,'BAD_CONTACT');delivery.contact.address='नमूना गाँव';assert(post(delivery).ok);assert.equal(rows[2][0],'VE-000002');assert.equal(rows[2][14],'Pending confirmation');assert.equal(rows[2][15],'Pending confirmation');
const failed=next('7','F');failAppend=true;assert.equal(post(failed).code,'REGISTER_UNAVAILABLE');assert.equal(rows.length,3);assert(post(failed).ok);assert.equal(rows[3][0],'VE-000003');
const blocked=next('8','G');
const beforeBlockedFetch=external;
assert.equal(post(blocked).code,'RATE_LIMIT');
assert.equal(external,beforeBlockedFetch,'blocked orders must not fetch catalogue');
assert.equal(rows.length,4);
assert.deepEqual(post(request),a,'retry allowed after burst limit');
now+=300001;
const lost=next('8','G');failProperty=true;assert.equal(post(lost).code,'REGISTER_UNAVAILABLE');assert.equal(rows[4][0],'VE-000004');assert(post(lost).ok);assert.equal(rows.length,5);
const after=next('9','H');assert(post(after).ok);assert.equal(rows[5][0],'VE-000005');
rows.pop();const deleted=next('a','J');assert(post(deleted).ok);assert.equal(rows[5][0],'VE-000006','previous high water survives deleted row');
now+=300001;
const bad=next('b','K');available=false;assert.equal(post(bad).code,'DATA_UNAVAILABLE');available=true;
assert.equal(post('{bad').code,'BAD_REQUEST');
assert.equal(post('x'.repeat(66000)).code,'BAD_REQUEST');
const duplicate=next('c','M');duplicate.estimate.items.push(duplicate.estimate.items[0]);assert.equal(post(duplicate).code,'BAD_REQUEST');
const invalidItems=next('d','N');invalidItems.estimate.items[0].quantity=10000;assert.equal(post(invalidItems).code,'BAD_REQUEST');
const code=next('e','P');code.estimate.offer={id:'FAKE',mode:'code',code:'FAKE',kind:'percent',value:1000};assert.equal(post(code).code,'PRICE_CHANGED');
const get=vm.runInContext('doGet()',ctx);assert.deepEqual(get,{ok:true,version:1,service:'estimate-register'});
assert(!held);assert(locks>5);assert(flushes>=6);
console.log('Apps Script adapter: locked writes, 6 unique private numbers, retry after lost acknowledgement, collision, independent price checks, formula safety, validation and high-water protection passed.');

// Pure policy checks, independent of the existing fixture records.
const decision=(records,phone,time=now)=>{
  ctx.policyRows=records;ctx.policyRequest={contact:{mobile:phone},estimate:{reference:'VE-ZZZZZZZZ'}};
  ctx.policyNow=time;
  try{return vm.runInContext("registerDecision(policyRows,policyRequest,'fresh-key','fresh-payload',policyNow,0)",ctx);}
  catch(e){return e.code;}
};
const mk=(i,phone,time)=>['VE-'+String(i+1).padStart(6,'0'),i+1,'fixture-'+i,new Date(time),null,null,"'"+phone];
const phone='9876543210', other='9876543211';
const burst=Array.from({length:3},(_,i)=>mk(i,phone,now-i*60000));
assert.equal(decision(burst,phone),'RATE_LIMIT');
assert.equal(decision(burst,other).sequence,4);
assert.equal(decision(burst,phone,now+300001).sequence,4);
const hourly=Array.from({length:8},(_,i)=>mk(i,phone,now-600000-i*300000));
assert.equal(decision(hourly,phone),'RATE_LIMIT');
const daily=Array.from({length:20},(_,i)=>mk(i,phone,now-7200000-i*60000));
assert.equal(decision(daily,phone),'RATE_LIMIT');
const globalBurst=Array.from({length:30},(_,i)=>mk(i,String(8000000000+i),now-1000));
assert.equal(decision(globalBurst,other),'RATE_LIMIT');
assert.equal(decision(globalBurst,other,now+300001).sequence,31);
const globalDaily=Array.from({length:300},(_,i)=>mk(i,String(8000000000+i),now-7200000));
assert.equal(decision(globalDaily,other),'RATE_LIMIT');
console.log('Anti-abuse: short burst, hourly/daily, global limits, other mobile, expiry and retry passed.');

// Phase 11A.2: exercise the actual bundled order handler, not just UI flags.
now+=86400000;mrp=0;
const pending=next('f','Q');pending.estimate.items[0].unitMrpPaise=null;pending.estimate.items[0].amountPaise=null;
pending.estimate.knownSubtotalPaise=0;pending.estimate.netItemsPaise=0;pending.estimate.unpricedItems=1;
const before=rows.length;
for(const mode of ['disable','hide']){
  controlMode=mode;assert.equal(post(pending).code,'PRICE_CHANGED');assert.equal(rows.length,before);
}
controlMode='invalid';assert.equal(post(pending).code,'DATA_UNAVAILABLE');assert.equal(rows.length,before);
controlMode='inquire';assert(post(pending).ok);assert.equal(rows.length,before+1);
controlMode='disable';assert(post(pending).ok,'exact retry remains valid after disabling');assert.equal(rows.length,before+1);
mrp=450;
const restored=next('0','R');assert(post(restored).ok);assert.equal(rows.length,before+2);
console.log('MRP availability: disable/hide block pending orders, invalid policy fails closed, inquiry accepted, exact retry safe, published price resumes ordering.');

// Restriction actions are signed and serialized with the order append.
const secret='b'.repeat(64);
props.set('RESTRICTIONS_MODE','TEST');props.set('RESTRICTIONS_API_KEY',secret);
vm.runInContext('setupRestrictions()',ctx);
assert.equal(restrictionRows.length,1);
vm.runInContext('setupRestrictions()',ctx);assert.equal(restrictionRows.length,1);
let seq=0;
const envelope=(payload,mode='TEST',time=now)=>{const nonce=(++seq).toString(16).padStart(32,'0'),body=JSON.stringify(payload);return {bridge:'restrictions',mode,issuedAt:time,nonce,payload:body,signature:crypto.createHmac('sha256',secret).update('RESTRICTIONS\n'+mode+'\n'+time+'\n'+nonce+'\n'+body).digest('hex')};};
const list={action:'list',query:'',status:'ALL',page:1};
const restrictedPhone='9876543210';
const restrict={action:'restrict',mobile:restrictedPhone,reason:'spam',duration:'1'};
const count=rows.length;
assert.equal(post({...envelope(list),signature:'0'.repeat(64)}).code,'DENIED');
assert.equal(post(envelope(list,'PRODUCTION')).code,'DENIED');
assert.equal(post(envelope(list,'TEST',now-120001)).code,'DENIED');
assert.equal(post(envelope({...restrict,mobile:'1234'})).code,'BAD_REQUEST');
const e=envelope(restrict);assert(post(e).ok);assert.equal(post(e).code,'REPLAY');assert.equal(restrictionRows.length,2);
assert.equal(post(envelope(restrict)).code,'ALREADY_RESTRICTED');
assert.equal(post(envelope(list)).active,1);
const denied=next('1','S');denied.requestId='10'.repeat(16);
now+=300001;assert.equal(post(denied).code,'ORDER_UNAVAILABLE');assert.equal(rows.length,count);
assert(post(restored).ok,'previous exact order retry stays acknowledged');assert.equal(rows.length,count);
const otherOrder=next('2','T');otherOrder.requestId='20'.repeat(16);otherOrder.contact.mobile='9876543211';assert(post(otherOrder).ok);
assert.equal(post(envelope({action:'remove',mobile:restrictedPhone,revision:99})).code,'STALE');
assert(post(envelope({action:'remove',mobile:restrictedPhone,revision:1})).ok);assert.equal(post(envelope(list)).active,0);
assert(post(denied).ok,'order accepted after lift');
assert(post(envelope(restrict)).ok);now+=86400000;
assert.equal(post(envelope(list)).expired,1);const expiryOrder=next('3','V');expiryOrder.requestId='30'.repeat(16);assert(post(expiryOrder).ok,'expiry automatically restores access');
assert(post(envelope({...restrict,duration:'permanent'})).ok);now+=86400000*365;
const permanentOrder=next('4','W');permanentOrder.requestId='40'.repeat(16);assert.equal(post(permanentOrder).code,'ORDER_UNAVAILABLE');
assert.equal(post(envelope(list)).active,1);
props.set('RESTRICTIONS_BOUND_MODE','PRODUCTION');assert.equal(post(permanentOrder).code,'REGISTER_UNAVAILABLE');props.set('RESTRICTIONS_BOUND_MODE','TEST');
assert(!held);console.log('Restrictions: signed access, replay, context, setup, blocked/new/other phone/exact retry, stale revision, lift, expiry, permanent and fail-closed schema passed.');

// Operational settings are authoritative for new orders, never exact retries.
now+=86400000;
const defaults=JSON.parse(vm.runInContext('JSON.stringify(STORE_DEFAULTS)',ctx));
const opOrder=next('5','X');opOrder.requestId='50'.repeat(16);opOrder.contact.mobile='9876543212';
const beforeOp=rows.length;
operational={...defaults,orders:false};assert.equal(post(opOrder).code,'ORDER_UNAVAILABLE');
operational={...defaults,maxQuantity:3};assert.equal(post(opOrder).code,'QUANTITY_LIMIT');
operational={...defaults,pickup:false};assert.equal(post(opOrder).code,'FULFILMENT_UNAVAILABLE');
const deliveryOrder=clone(opOrder);deliveryOrder.estimate.delivery={method:'delivery',feePaise:null};deliveryOrder.contact.address='Fictional test address';
operational={...defaults,delivery:false};assert.equal(post(deliveryOrder).code,'FULFILMENT_UNAVAILABLE');
operational={...defaults,minDelivery:1801};assert.equal(post(deliveryOrder).code,'DELIVERY_MINIMUM');
operational={...defaults,maxQuantity:10000};assert.equal(post(deliveryOrder).code,'DATA_UNAVAILABLE');
assert.equal(rows.length,beforeOp);
operational={...defaults,minDelivery:1800,offers:false};assert(post(deliveryOrder).ok);assert.equal(rows.length,beforeOp+1);
operational={...defaults,orders:false};assert(post(deliveryOrder).ok);assert.equal(rows.length,beforeOp+1);
console.log('Operational controls: pause, quantity cap, pickup/delivery, exact minimum, malformed settings, and exact retry validated on bundled order handler.');

// The established live register has no (PRODUCTION) suffix. Keep existing
// tracking/orders title checks compatible and reject cross-environment books.
const beforeProd=rows.length;
props.set('RESTRICTIONS_MODE','PRODUCTION');
assert.throws(()=>vm.runInContext('rstBook(rstConfig())',ctx),e=>e.code==='UNCONFIGURED');
bookName='Vishwakarma Enterprises – Estimate Register';
assert.equal(vm.runInContext('rstBook(rstConfig()).getName()',ctx),bookName);
assert.throws(()=>vm.runInContext('rstSheet(rstConfig())',ctx),e=>e.code==='UNCONFIGURED');
props.set('RESTRICTIONS_MODE','TEST');
assert.throws(()=>vm.runInContext('rstBook(rstConfig())',ctx),e=>e.code==='UNCONFIGURED');
props.set('RESTRICTIONS_MODE','PRODUCTION');
for(const k of ['RESTRICTIONS_BOUND_ID','RESTRICTIONS_BOUND_MODE','RESTRICTIONS_BOUND_TAB'])props.delete(k);
restrictionRows.length=0;restrictionCreated=false;
vm.runInContext('setupRestrictions()',ctx);
assert.equal(props.get('RESTRICTIONS_BOUND_MODE'),'PRODUCTION');
assert.equal(rows.length,beforeProd);assert.equal(restrictionRows.length,1);
assert(post(envelope(list,'PRODUCTION')).ok);
assert.equal(post(envelope(list,'TEST')).code,'DENIED');
console.log('PASS: existing production register title, TEST isolation and production setup without altering existing orders.');


// Version 2 is accepted only for a new pickup address, and does not change
// version 1 fingerprints or the existing 21-column register contract.
operational=defaults;now+=86400000;
const pickupAddress=next('d','Y');pickupAddress.version=2;pickupAddress.contact.mobile='9876543213';pickupAddress.contact.address='=Fictional pickup address';
const beforePickup=rows.length;
const legacy=clone(pickupAddress);legacy.version=1;
ctx.legacy=legacy;
assert.equal(vm.runInContext('cleanRegistration(legacy).contact.address',ctx),'');
const v2ack=post(pickupAddress);assert(v2ack.ok);assert.equal(v2ack.version,1);assert.equal(v2ack.pickupAddressSaved,true);assert.equal(rows.length,beforePickup+1);
assert.equal(rows.at(-1)[8],"'=Fictional pickup address");assert.equal(rows.at(-1)[7],'pickup');assert.equal(rows.at(-1)[14],0);assert.equal(rows.at(-1).length,21);
assert.deepEqual(post(pickupAddress),v2ack);assert.equal(rows.length,beforePickup+1);
const changedAddress=clone(pickupAddress);changedAddress.contact.address='Another address';assert.equal(post(changedAddress).code,'REQUEST_CONFLICT');
for(const bad of ['', 'x'.repeat(281), '\u0000']){const p=clone(pickupAddress);p.contact.address=bad;assert.equal(post(p).code,'BAD_REQUEST')}
const wrongMethod=clone(pickupAddress);wrongMethod.estimate.delivery={method:'delivery',feePaise:null};assert.equal(post(wrongMethod).code,'BAD_REQUEST');
assert.equal(rows.length,beforePickup+1);
console.log('PASS: pickup address stored in existing safe literal cell, v2 exact retry, v1 compatibility, bad requests rejected, zero pickup fee.');

// Authoritative delivery v3: exact price, legacy bypass rejection and retries.
now+=86400000;operational=defaults;
deliverySettings={...defaultFees,enabled:true,freeDeliveryEnabled:true,freeDeliveryMinPaise:200000,villages:[{id:'v-'+'a'.repeat(32),nameEn:'Fictional village',nameHi:'काल्पनिक गाँव',pin:'123456',available:true,pricing:'fixed',feePaise:5000,minPaise:0}]};
const priced=next('e','Z');priced.version=3;priced.contact.mobile='9876543214';priced.deliveryLocation={village:'Fictional village',pin:'123456',address:'Fictional address'};priced.contact.address='Village: Fictional village | PIN: 123456 | Address: Fictional address';priced.estimate.delivery={method:'delivery',feePaise:5000};const beforeV3=rows.length;
const legacyDelivery=clone(priced);legacyDelivery.version=1;delete legacyDelivery.deliveryLocation;legacyDelivery.estimate.delivery.feePaise=null;assert.equal(post(legacyDelivery).code,'DELIVERY_CHANGED');
const forgedFee=clone(priced);forgedFee.estimate.delivery.feePaise=0;assert.equal(post(forgedFee).code,'DELIVERY_CHANGED');assert.equal(rows.length,beforeV3);
const badPin=clone(priced);badPin.deliveryLocation.pin='654321';badPin.contact.address='Village: Fictional village | PIN: 654321 | Address: Fictional address';assert.equal(post(badPin).code,'PIN_MISMATCH');
const spoof=clone(priced);spoof.contact.address='Other address';assert.equal(post(spoof).code,'BAD_REQUEST');
feeAvailable=false;assert.equal(post(priced).code,'DATA_UNAVAILABLE');feeAvailable=true;
const ackV3=post(priced);assert(ackV3.ok);assert.equal(ackV3.version,1);assert.equal(ackV3.deliveryPricingSaved,true);assert.equal(rows.length,beforeV3+1);assert.equal(rows.at(-1)[14],50);assert.equal(rows.at(-1)[15],1850);assert.equal(rows.at(-1).length,21);
assert(feeFetches.some(u=>u.includes('/ve-test-customer/')));assert(feeFetches.at(-1).includes('/main/'));
feeAvailable=false;assert.deepEqual(post(priced),ackV3);feeAvailable=true;assert.equal(rows.length,beforeV3+1);
const free=clone(priced);free.requestId='ef'.repeat(16);free.estimate.reference='VE-22222222';free.contact.mobile='9876543215';free.estimate.delivery.feePaise=0;deliverySettings={...deliverySettings,freeDeliveryMinPaise:180000};assert(post(free).ok);assert.equal(rows.at(-1)[14],0);assert.equal(rows.at(-1)[15],1800);
const pendingV3=clone(priced);pendingV3.requestId='9a'.repeat(16);pendingV3.estimate.reference='VE-33333333';pendingV3.contact.mobile='9876543216';pendingV3.deliveryLocation={village:'Unlisted fictional village',pin:'123456',address:'Fictional address'};pendingV3.contact.address='Village: Unlisted fictional village | PIN: 123456 | Address: Fictional address';pendingV3.estimate.delivery.feePaise=null;assert(post(pendingV3).ok);assert.equal(rows.at(-1)[14],'Pending confirmation');assert.equal(rows.at(-1)[15],'Pending confirmation');
console.log('PASS: authoritative v3 fixed/free/manual rates, forged fee and legacy bypass denied, exact address/PIN, fixed environment URL, outage and exact retry, original Sheet schema.');

// Phase 24E production signer: all orders below are in the in-memory VM fixture only.
now+=86400000;operational=defaults;mrp=450;
const productionKey='d'.repeat(64),productionEpoch='e'.repeat(32);
const staffRequest=clone(request);staffRequest.requestId='bb'.repeat(16);staffRequest.estimate.reference='VE-44444444';
staffRequest.contact={name:'Mock customer',mobile:'9876543217',address:'',note:''};
staffRequest.estimate.items[0].unitMrpPaise=40000;staffRequest.estimate.items[0].amountPaise=160000;staffRequest.estimate.knownSubtotalPaise=160000;staffRequest.estimate.discountPaise=16000;staffRequest.estimate.netItemsPaise=144000;
const staffOffer={id:'MOCK-TEN',mode:'code',code:'MOCK10',kind:'percent',value:1000};
staffRequest.estimate.offer=staffOffer;staffRequest.requestedCode='MOCK10';
offerConfig.offers=[{...staffOffer,active:true,minSubtotalPaise:100000,maxDiscountPaise:null,startAt:null,endAt:null}];
const staffBody={actor:'Amitbhai-2152',request:staffRequest,overrides:[{productId:'P001',brand:'Prince',size:'1 inch',occurrence:0,unit:'piece',expectedMrpPaise:45000,sellingPaise:40000}]};
let staffNonce=0;
function prodEnvelope(payload=staffBody,time=now,epoch=productionEpoch,bridge='staff-price-prod'){
 const nonce=(++staffNonce).toString(16).padStart(32,'0'),text=JSON.stringify(payload);
 return {bridge,epoch,issuedAt:time,nonce,payload:text,signature:crypto.createHmac('sha256',productionKey).update(['STAFF_PRICE_PROD_V1',bridge,epoch,time,nonce,text].join('\n')).digest('hex')};
}
const beforeStaff=rows.length;
const seqBefore=Number(props.get('PRIVATE_REGISTER_HIGH_WATER'));
assert.equal(post(prodEnvelope()).code,'STAFF_DENIED','disabled default');
props.set('STAFF_PRICE_PROD_BRIDGE_KEY',productionKey);props.set('STAFF_PRICE_PROD_EPOCH',productionEpoch);
vm.runInContext('bindStaffPriceProduction()',ctx);assert.equal(props.get('STAFF_PRICE_PROD_BOUND_ID'),'TEST_SHEET');
assert.equal(rows.length,beforeStaff);
props.set('STAFF_PRICE_PROD_REGISTER_ENABLED','true');
bookName='Vishwakarma Enterprises – Estimate Register (TEST)';assert.equal(post(prodEnvelope()).code,'STAFF_DENIED');bookName='Vishwakarma Enterprises – Estimate Register';
props.set('STAFF_PRICE_TEST_ENABLED','true');assert.equal(post(prodEnvelope()).code,'STAFF_DENIED');props.delete('STAFF_PRICE_TEST_ENABLED');
const probe=post(prodEnvelope({actor:'Amitbhai-2152'},now,productionEpoch,'staff-price-prod-probe'));assert.deepEqual(probe,{ok:true,service:'staff-price-prod',version:1,walkInAvailable:true});assert.equal(rows.length,beforeStaff);
assert.equal(post(staffRequest).code,'PRICE_CHANGED','unsigned price rejected');
assert.equal(post({...prodEnvelope(),signature:'0'.repeat(64)}).code,'STAFF_DENIED');
assert.equal(post(prodEnvelope(staffBody,now-120001)).code,'STAFF_DENIED');
const tampered=prodEnvelope();tampered.payload=tampered.payload.replace('40000','39000');assert.equal(post(tampered).code,'STAFF_DENIED');
assert.equal(post(prodEnvelope({...staffBody,actor:'not-owner'})).code,'BAD_REQUEST');
const fictional=clone(staffBody);fictional.request.contact.name='TEST STAFF';assert.equal(post(prodEnvelope(fictional)).code,'BAD_REQUEST');
const stale=clone(staffBody);stale.overrides[0].expectedMrpPaise=45100;assert.equal(post(prodEnvelope(stale)).code,'PRICE_CHANGED');
const forgedDiscount=clone(staffBody);forgedDiscount.request.estimate.discountPaise=99999;forgedDiscount.request.estimate.netItemsPaise=60001;assert.equal(post(prodEnvelope(forgedDiscount)).code,'PRICE_CHANGED');
operational={...defaults,offers:false};assert.equal(post(prodEnvelope()).code,'PRICE_CHANGED');operational=defaults;
assert.equal(rows.length,beforeStaff);
const staffAck=post(prodEnvelope());assert(staffAck.ok,JSON.stringify(staffAck));assert.equal(rows.length,beforeStaff+1);
const row=rows.at(-1),audit=JSON.parse(row[18])[0];assert.equal(row[1],seqBefore+1);assert.equal(row[10],1600);assert.equal(row[12],160);assert.equal(row[15],1440);assert.equal(row.length,21);
assert.equal(audit.catalogueMrpPaise,45000);assert.equal(audit.sellingPricePaise,40000);assert.equal(audit.priceSource,'STAFF_OVERRIDE');assert.equal(audit.staffActor,'Amitbhai-2152');
assert.deepEqual(post(prodEnvelope()),staffAck);assert.equal(rows.length,beforeStaff+1);
const changed=clone(staffBody);changed.request.contact.note='Changed';assert.equal(post(prodEnvelope(changed)).code,'REQUEST_CONFLICT');
const noOverride=clone(staffBody);noOverride.request.requestId='ab'.repeat(16);noOverride.request.estimate.reference='VE-55555555';noOverride.request.estimate.items[0].unitMrpPaise=45000;noOverride.request.estimate.items[0].amountPaise=180000;noOverride.request.estimate.knownSubtotalPaise=180000;noOverride.request.estimate.discountPaise=18000;noOverride.request.estimate.netItemsPaise=162000;noOverride.overrides=[];
assert(post(prodEnvelope(noOverride)).ok);assert.equal(rows.at(-1)[1],seqBefore+2);assert.equal(JSON.parse(rows.at(-1)[18])[0].priceSource,'CATALOGUE');
// Priced delivery is recalculated from the adjusted net subtotal; fixture village is only in mocked data.
deliverySettings={...defaultFees,enabled:true,freeDeliveryEnabled:true,freeDeliveryMinPaise:160000,villages:[{id:'v-'+'a'.repeat(32),nameEn:'Mock village',nameHi:'Mock village',pin:'824122',available:true,pricing:'fixed',feePaise:5000,minPaise:0}]};
const home=clone(staffBody);home.request.requestId='ac'.repeat(16);home.request.estimate.reference='VE-66666666';home.request.contact.mobile='9876543218';home.request.version=3;
home.request.deliveryLocation={village:'Mock village',pin:'824122',address:'Mock address'};home.request.contact.address='Village: Mock village | PIN: 824122 | Address: Mock address';home.request.estimate.delivery={method:'delivery',feePaise:5000};
const homeAck=post(prodEnvelope(home));assert(homeAck.ok,JSON.stringify(homeAck));assert.equal(homeAck.deliveryPricingSaved,true);assert.equal(rows.at(-1)[15],1490);
const badFee=clone(home);badFee.request.requestId='ad'.repeat(16);badFee.request.estimate.reference='VE-77777777';badFee.request.estimate.delivery.feePaise=0;assert.equal(post(prodEnvelope(badFee)).code,'DELIVERY_CHANGED');
const badPin2=clone(home);badPin2.request.deliveryLocation.pin='123456';assert.equal(post(prodEnvelope(badPin2)).code,'BAD_REQUEST');
props.set('STAFF_PRICE_PROD_EPOCH','f'.repeat(32));assert.equal(post(prodEnvelope()).code,'STAFF_DENIED');
props.delete('STAFF_PRICE_PROD_REGISTER_ENABLED');assert.equal(post(prodEnvelope(staffBody,now,'f'.repeat(32))).code,'STAFF_DENIED');
assert.equal(rows.length,beforeStaff+3);assert.deepEqual(post(request),a,'normal exact retry remains compatible');
console.log('PASS: production binding, disabled default, read-only probe, TEST denial, signed staff subtotal and offer, delivery verification, untouched normal retry, sequence and audit.');


// Phase 2B: service bridge is HARD LOCKED in the shipped bundle. Exercise
// release behavior and then activate ONLY the in-memory mocked VM function.
// No external network/sheet is used; do not deploy this mock.
now+=86400000;mrp=450;operational=defaults;
props.set('STAFF_PRICE_PROD_EPOCH',productionEpoch);
props.set('STAFF_PRICE_PROD_REGISTER_ENABLED','true');
const sev=(body,time=now)=>prodEnvelope(body,time,productionEpoch,'staff-service-prod');
const serviceBody=clone(staffBody);
serviceBody.request.requestId='b1'.repeat(16);serviceBody.request.estimate.reference='VE-SVC2027A';
serviceBody.request.contact={name:'Mock service buyer',mobile:'9876543212',address:'',note:''};
serviceBody.request.requestedCode='';Object.assign(serviceBody.request.estimate,{offer:null,discountPaise:0,knownSubtotalPaise:410000,netItemsPaise:410000});
serviceBody.services=[{kind:'service',serviceId:'SVC-BOREWELL',unit:'foot',quantity:100,unitPricePaise:2500}];
const beforeService=rows.length;
assert.equal(post(sev(serviceBody)).code,'STAFF_DENIED','default release gate');
props.set('STAFF_SERVICE_PROD_REGISTER_ENABLED','true');
assert.equal(post(sev(serviceBody)).code,'STAFF_DENIED','hard release lock survives property activation');
assert.equal(post(prodEnvelope(serviceBody)).code,'BAD_REQUEST','old signed staff bridge rejects new service fields');
assert.equal(rows.length,beforeService);
vm.runInContext('staffServiceReleaseReady=()=>true;',ctx); // mock ONLY
props.delete('STAFF_SERVICE_PROD_REGISTER_ENABLED');
assert.equal(post(sev(serviceBody)).code,'STAFF_DENIED','property still required');
props.set('STAFF_SERVICE_PROD_REGISTER_ENABLED','true');
assert.equal(post({...sev(serviceBody),signature:'0'.repeat(64)}).code,'STAFF_DENIED');
assert.equal(post(sev(serviceBody,now-120001)).code,'STAFF_DENIED');
const tamperService=sev(serviceBody);tamperService.payload=tamperService.payload.replace('"quantity":100','"quantity":101');assert.equal(post(tamperService).code,'STAFF_DENIED');
const serviceChange=(fn)=>{const b=clone(serviceBody);fn(b);return post(sev(b));};
assert.equal(serviceChange(b=>b.services[0].serviceId='SVC-UNKNOWN').code,'BAD_REQUEST');
assert.equal(serviceChange(b=>b.services.push(clone(b.services[0]))).code,'BAD_REQUEST');
assert.equal(serviceChange(b=>b.services[0].quantity=1.5).code,'BAD_REQUEST');
assert.equal(serviceChange(b=>b.services[0].name='Forged').code,'BAD_REQUEST');
assert.equal(serviceChange(b=>b.services[0].unit='day').code,'BAD_REQUEST');
assert.equal(serviceChange(b=>b.services[0].quantity=101).code,'PRICE_CHANGED');
assert.equal(serviceChange(b=>b.request.estimate.netItemsPaise=409999).code,'PRICE_CHANGED');
assert.equal(serviceChange(b=>b.request.estimate.discountPaise=1).code,'BAD_REQUEST');
assert.equal(serviceChange(b=>b.request.requestedCode='MOCK10').code,'BAD_REQUEST');
assert.equal(serviceChange(b=>b.request.estimate.delivery={method:'delivery',feePaise:0}).code,'BAD_REQUEST');
assert.equal(serviceChange(b=>b.overrides[0].expectedMrpPaise=45100).code,'PRICE_CHANGED');
assert.equal(serviceChange(b=>b.request.estimate.items[0].productId='SVC-BOREWELL').code,'BAD_REQUEST');
assert.equal(serviceChange(b=>b.request.contact.name='TEST STAFF').code,'BAD_REQUEST');
operational={...defaults,maxQuantity:99};assert.equal(post(sev(serviceBody)).code,'QUANTITY_LIMIT');operational=defaults;
assert.equal(rows.length,beforeService);
const mixedAck=post(sev(serviceBody));assert(mixedAck.ok,JSON.stringify(mixedAck));assert.equal(mixedAck.serviceBillingSaved,true);
assert.equal(rows.length,beforeService+1);assert.equal(rows.at(-1)[15],4100);
const mixedAudit=JSON.parse(rows.at(-1)[18]);
assert.equal(mixedAudit[0].kind,'product');assert.equal(mixedAudit[0].priceSource,'STAFF_OVERRIDE');assert.equal(mixedAudit[0].sellingPricePaise,40000);
assert.equal(mixedAudit[1].kind,'service');assert.equal(mixedAudit[1].name,'Borewell service');assert.equal(mixedAudit[1].priceSource,'STAFF_SERVICE');assert.equal(mixedAudit[1].amountPaise,250000);
assert(!Object.hasOwn(mixedAudit[1],'productId'),'no fake catalogue ID');assert.equal(rows.at(-1).length,21);
mrp=475;assert.deepEqual(post(sev(serviceBody)),mixedAck,'exact retry survives changed MRP');mrp=450;
assert.equal(rows.length,beforeService+1);
assert.equal(serviceChange(b=>b.request.contact.note='Changed').code,'REQUEST_CONFLICT');
assert.equal(serviceChange(b=>b.request.requestId='b5'.repeat(16)).code,'REFERENCE_CONFLICT');

const only=clone(serviceBody);only.request.requestId='b2'.repeat(16);only.request.estimate.reference='VE-SVC2027B';
only.request.contact.mobile='9876543213';only.request.estimate.items=[];only.overrides=[];
only.services=[{kind:'service',serviceId:'SVC-RENTAL',unit:'day',quantity:2,unitPricePaise:80000}];
Object.assign(only.request.estimate,{knownSubtotalPaise:160000,netItemsPaise:160000});
assert.equal(post(only.request).code,'BAD_REQUEST','ordinary public empty products remain denied');
failProperty=true;
assert.equal(post(sev(only)).code,'REGISTER_UNAVAILABLE','lost acknowledgement after mocked append');
assert.equal(rows.length,beforeService+2);
const onlyAck=post(sev(only));assert(onlyAck.ok,JSON.stringify(onlyAck));assert.equal(onlyAck.serviceBillingSaved,true);
assert.equal(rows.length,beforeService+2);assert.equal(rows.at(-1)[15],1600);
assert.equal(JSON.parse(rows.at(-1)[18]).length,1);
const walk=clone(only);walk.request.version=4;walk.request.requestId='b3'.repeat(16);walk.request.estimate.reference='VE-SVC2027C';
walk.request.contact={name:'',mobile:'',address:'',note:''};walk.walkInPayment={mode:'full',allocations:[{method:'CASH',amount:160000}],note:''};
const wrongPaid=clone(walk);wrongPaid.walkInPayment.allocations[0].amount=159999;assert.equal(post(sev(wrongPaid)).code,'BAD_CONTACT');
const walkAck=post(sev(walk));assert(walkAck.ok,JSON.stringify(walkAck));assert.equal(walkAck.walkInSaved,true);
assert.equal(rows.at(-1)[5],"'Walk-in Customer");assert.equal(rows.length,beforeService+3);
props.delete('STAFF_SERVICE_PROD_REGISTER_ENABLED');assert.equal(post(sev(only)).code,'STAFF_DENIED','pause blocks even exact retry');
vm.runInContext('staffServiceReleaseReady=()=>false;',ctx);
props.delete('STAFF_PRICE_PROD_REGISTER_ENABLED');
console.log('PASS: hard release lock, distinct signed service bridge, tampering/discount/quantity/stale price rejection, service-only + mixed canonical rows, walk-in full payment declaration, lost ack and exact retry, no fake SKU or schema changes');
