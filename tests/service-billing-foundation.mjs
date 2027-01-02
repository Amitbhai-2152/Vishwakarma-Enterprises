import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {SERVICE_CATALOGUE,SERVICE_LIMITS,parseServiceRate,cleanServiceLine,cleanServiceLines,serviceDisplaySnapshot} from '../scripts/service-billing-model.mjs';
import {cleanRegistration,verifyRegistration} from '../js/register-core.js';

const line=(serviceId=SERVICE_CATALOGUE[0].id,unitPricePaise=250000)=>({kind:'service',serviceId,unit:'job',quantity:1,unitPricePaise});
const reject=(f,code='BAD_SERVICE')=>assert.throws(f,{code});
assert.equal(SERVICE_CATALOGUE.length,5);
assert.equal(new Set(SERVICE_CATALOGUE.map(s=>s.id)).size,5);
assert(SERVICE_CATALOGUE.every(s=>s.id.startsWith('SVC-')&&s.name.hi&&s.name.en&&s.unit==='job'));
assert(Object.isFrozen(SERVICE_CATALOGUE)&&SERVICE_CATALOGUE.every(s=>Object.isFrozen(s)&&Object.isFrozen(s.name)));
for(const [raw,expected] of [['0.01',1],['2500',250000],[' 25.5 ',2550],['999999.99',99999999]])assert.equal(parseServiceRate(raw),expected);
for(const raw of ['','0','0.00','-1','1e2','1.234','1000000','NaN','Infinity','₹100','1,000',100,null])assert.equal(parseServiceRate(raw),null);
for(const service of SERVICE_CATALOGUE){
  const input=line(service.id);
  const canonical=cleanServiceLine(input);
  assert.deepEqual(canonical,{...input,amountPaise:250000});
  assert.deepEqual(serviceDisplaySnapshot(canonical),{...canonical,name:service.name.en,nameHi:service.name.hi});
}
for(const patch of [{kind:'product'},{serviceId:'P001'},{serviceId:'SVC-UNKNOWN'},{unit:'day'},{unit:'foot'},{unit:'hour'},{quantity:0},{quantity:2},{quantity:1.5},{unitPricePaise:0},{unitPricePaise:-1},{unitPricePaise:1.2},{unitPricePaise:Infinity},{unitPricePaise:'100'},{unitPricePaise:SERVICE_LIMITS.ratePaise+1},{amountPaise:1},{name:'forged'},{stock:false},{staffActor:'forged'},{catalogueMrpPaise:0}])reject(()=>cleanServiceLine({...line(),...patch}));
for(const invalid of [null,[],{},undefined])reject(()=>cleanServiceLine(invalid));
const inherited=Object.create({kind:'service'});Object.assign(inherited,{serviceId:'SVC-BOREWELL',quantity:1,unit:'job',unitPricePaise:1});reject(()=>cleanServiceLine(inherited));
assert.deepEqual(cleanServiceLines([],100),{schemaVersion:1,items:[],subtotalPaise:0});
const combined=cleanServiceLines([line('SVC-BOREWELL',250000),line('SVC-RENTAL',80000)],98);
assert.equal(combined.subtotalPaise,330000);
reject(()=>cleanServiceLines([line(),line()]),'DUPLICATE_SERVICE');
reject(()=>cleanServiceLines([line()],100));
reject(()=>cleanServiceLines([],101));
reject(()=>cleanServiceLines([],1.2));
reject(()=>cleanServiceLines([], -1));
reject(()=>cleanServiceLines(null));
reject(()=>serviceDisplaySnapshot(null));
reject(()=>serviceDisplaySnapshot({...combined.items[0],amountPaise:1}));
reject(()=>serviceDisplaySnapshot({...combined.items[0],name:'override'}));

// Existing public registration continues to reject the service shape/units
// and unknown service IDs disguised as products. Existing product still works.
const product={id:'P001',brand:'A',name:{hi:'नमूना',en:'Sample'},unit:'piece',availability:'available',sizes:[],mrp:100};
const goodRow={productId:'P001',brand:'A',size:'',occurrence:0,unit:'piece',quantity:1,unitMrpPaise:10000,amountPaise:10000};
function request(row){return {version:1,requestId:'a'.repeat(32),requestedCode:'',contact:{name:'Sample',mobile:'9000000000',address:'',note:''},
  estimate:{schemaVersion:2,reference:'VE-AAAAAAAA',createdAt:'2027-01-02T00:00:00.000Z',currency:'INR',items:[row],knownSubtotalPaise:10000,unpricedItems:0,discountPaise:0,netItemsPaise:10000,offer:null,delivery:{method:'pickup',feePaise:0},status:'unconfirmed'}};}
const clean=cleanRegistration(request(goodRow));
assert.equal(verifyRegistration(clean,[product],[]).estimate.netItemsPaise,10000);
assert.throws(()=>cleanRegistration(request(line())),{code:'BAD_REQUEST'});
assert.throws(()=>cleanRegistration(request({...goodRow,unit:'job'})),{code:'BAD_REQUEST'});
const disguised=cleanRegistration(request({...goodRow,productId:'SVC-BOREWELL'}));
assert.throws(()=>verifyRegistration(disguised,[product],[]),{code:'PRICE_CHANGED'});

// The checked-in generated Apps Script independently rejects a disguised
// service in both ordinary and authorized staff catalogue verification.
const bundle=readFileSync(new URL('../apps-script/Code.gs',import.meta.url),'utf8');
const ctx=vm.createContext({catalogue:[product],request:disguised});
vm.runInContext(bundle,ctx);
assert.throws(()=>vm.runInContext('verifyRegistration(request,catalogue,[])',ctx),{code:'PRICE_CHANGED'});
assert.throws(()=>vm.runInContext('staffPriceVerify({actor:"Amitbhai-2152",request,overrides:[]},catalogue,[],Date.now(),deliveryDefaults(),0)',ctx),{code:'PRICE_CHANGED'});
// Ordinary checkout remains disconnected. Server bundle deliberately includes release-locked service verifier; old public and staff protocol still reject disguised service items.
for(const file of ['../js/bill.js','../js/register-core.js','../apps-script/Code.gs']){
  assert(!readFileSync(new URL(file,import.meta.url),'utf8').includes('service-billing-model'),file);
}
console.log('PASS: fixed-charge catalogue, exact paise, strict canonical shape, duplicate/limit checks, trusted labels, legacy product success and ordinary/staff service rejection; no runtime wiring');
