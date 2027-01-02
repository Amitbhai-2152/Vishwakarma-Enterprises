// PRODUCTION only, disabled by default. The authenticated owner bridge signs the exact snapshot.
// A public browser cannot supply its own signing key or choose the target sheet.
// Never use a public demonstration code, an offer code or a client-side flag as authorization.
const STAFF_PROD_MODE='STAFF_PRICE_PROD_REGISTER_ENABLED';
const STAFF_PROD_KEY='STAFF_PRICE_PROD_BRIDGE_KEY';
const STAFF_PROD_EPOCH='STAFF_PRICE_PROD_EPOCH';
const STAFF_PROD_BOUND='STAFF_PRICE_PROD_BOUND_ID';
const STAFF_PROD_TITLE='Vishwakarma Enterprises – Estimate Register';
const STAFF_PRICE_MAX=99999999;
function staffPriceConfig(){
  const props=PropertiesService.getScriptProperties();
  const key=props.getProperty(STAFF_PROD_KEY),epoch=props.getProperty(STAFF_PROD_EPOCH),id=props.getProperty(REG_ID_PROPERTY);
  if(props.getProperty(STAFF_PROD_MODE)!=='true'||props.getProperty('STAFF_PRICE_TEST_ENABLED')!==null||props.getProperty('CATALOGUE_CONTROLS_TEST')!==null||props.getProperty('STAFF_PRICE_TEST_BRIDGE_KEY')!==null||! /^[a-f0-9]{64}$/.test(key||'')||
     ! /^[a-f0-9]{32}$/.test(epoch||'')||!id||props.getProperty(STAFF_PROD_BOUND)!==id||SpreadsheetApp.openById(id).getName()!==STAFF_PROD_TITLE)throw registerError('STAFF_DENIED');
  return {key,epoch};
}
// Owner-only editor function; does not enable mode or write any register rows.
function bindStaffPriceProduction(){
  return withRegisterLock(()=>{
    const p=PropertiesService.getScriptProperties(),id=p.getProperty(REG_ID_PROPERTY);
    if(!id||SpreadsheetApp.openById(id).getName()!==STAFF_PROD_TITLE||p.getProperty(STAFF_PROD_MODE)==='true')throw registerError('STAFF_DENIED');
    registerSheet();
    const prior=p.getProperty(STAFF_PROD_BOUND);
    if(prior&&prior!==id)throw registerError('STAFF_DENIED');
    p.setProperty(STAFF_PROD_BOUND,id);
    console.log('PASS: PRODUCTION staff price register bound. Pricing mode remains disabled.');
  });
}
function staffPriceExact(value,keys){
  return value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(value,k));
}
function staffPriceTokenText(e){return 'STAFF_PRICE_PROD_V1\n'+e.bridge+'\n'+e.epoch+'\n'+e.issuedAt+'\n'+e.nonce+'\n'+e.payload;}
// Full payment declaration is signed with the anonymous estimate.
function staffWalkInPayment(p,total){
  if(!staffPriceExact(p,['mode','allocations','note'])||p.mode!=='full'||!boundedText(p.note,180)||/[\x00-\x1f\x7f]/.test(p.note)||!Array.isArray(p.allocations)||p.allocations.length<1||p.allocations.length>3||!Number.isSafeInteger(total)||total<=0)throw registerError('BAD_CONTACT');
  const methods=['CASH','UPI','BANK'],seen=new Set();let paid=0;
  const allocations=p.allocations.map(a=>{
    if(!staffPriceExact(a,['method','amount'])||!methods.includes(a.method)||seen.has(a.method)||!Number.isSafeInteger(a.amount)||a.amount<=0)throw registerError('BAD_CONTACT');
    seen.add(a.method);paid+=a.amount;return {method:a.method,amount:a.amount};
  }).sort((a,b)=>methods.indexOf(a.method)-methods.indexOf(b.method));
  if(!Number.isSafeInteger(paid)||paid!==total)throw registerError('BAD_CONTACT');
  return {mode:'full',allocations,note:p.note.trim()};
}
function staffPriceAuthorize(e,now){
  const c=staffPriceConfig();
  if(!staffPriceExact(e,['bridge','epoch','issuedAt','nonce','payload','signature'])||!['staff-price-prod','staff-price-prod-probe','staff-service-prod'].includes(e.bridge)||
    e.epoch!==c.epoch||!Number.isSafeInteger(e.issuedAt)||e.issuedAt>now+5000||now-e.issuedAt>120000||
    typeof e.nonce!=='string'||! /^[a-f0-9]{32}$/.test(e.nonce)||typeof e.payload!=='string'||e.payload.length>REG_LIMITS.body||
    typeof e.signature!=='string'||! /^[a-f0-9]{64}$/.test(e.signature))throw registerError('STAFF_DENIED');
  const expected=rstHex(Utilities.computeHmacSha256Signature(staffPriceTokenText(e),c.key));
  if(!rstEqual(e.signature,expected))throw registerError('STAFF_DENIED');
  let body;try{body=JSON.parse(e.payload);}catch{throw registerError('BAD_REQUEST');}
  if(e.bridge==='staff-price-prod-probe'){if(!staffPriceExact(body,['actor'])||body.actor!=='Amitbhai-2152')throw registerError('STAFF_DENIED');return {probe:true};}
  if(e.bridge==='staff-service-prod')return staffServiceAuthorize(body);
  return staffPriceCleanBody(body);
}
// Shared strict staff request/override parser; empty products are only valid
// after the distinct signed service bridge has passed its release gate.
function staffPriceCleanBody(body,{allowEmptyItems=false}={}){
  const walkIn=body?.request?.version===4;
  if(!staffPriceExact(body,['actor','request','overrides',...(walkIn?['walkInPayment']:[])])||body.actor!=='Amitbhai-2152'||!Array.isArray(body.overrides)||
     body.overrides.length>REG_LIMITS.items)throw registerError('BAD_REQUEST');
  const request=cleanRegistration(body.request,{walkIn,allowEmptyItems}),seen=new Set();
  const walkInPayment=walkIn?staffWalkInPayment(body.walkInPayment,request.estimate.netItemsPaise):null;
  // Known TEST fixtures cannot be submitted to this production path.
  if(request.estimate.items.some(i=>i.productId.startsWith('DEMO-'))||/^TEST STAFF$/i.test(request.contact.name)||request.contact.mobile==='9000000000'||request.deliveryLocation?.pin==='123456'||['काल्पनिक गाँव','Fictional TEST village'].includes(request.deliveryLocation?.village))throw registerError('BAD_REQUEST');
  const identity=r=>JSON.stringify([r.productId,r.brand,r.size,r.occurrence,r.unit]);
  const itemMap=new Map(request.estimate.items.map(r=>[identity(r),r]));
  const overrides=body.overrides.map(r=>{
    if(!staffPriceExact(r,['productId','brand','size','occurrence','unit','expectedMrpPaise','sellingPaise'])||
       !(r.expectedMrpPaise===null||Number.isSafeInteger(r.expectedMrpPaise)&&r.expectedMrpPaise>0)||
       !Number.isSafeInteger(r.sellingPaise)||r.sellingPaise<1||r.sellingPaise>STAFF_PRICE_MAX)throw registerError('BAD_REQUEST');
    const k=identity(r),item=itemMap.get(k);
    if(!item||seen.has(k)||item.unitMrpPaise!==r.sellingPaise||r.expectedMrpPaise===r.sellingPaise)throw registerError('BAD_REQUEST');
    seen.add(k);
    return {productId:r.productId,brand:r.brand,size:r.size,occurrence:r.occurrence,unit:r.unit,expectedMrpPaise:r.expectedMrpPaise,sellingPaise:r.sellingPaise};
  });
  // Stable item order for exact retries even if the signer reorders overrides.
  overrides.sort((a,b)=>identity(a).localeCompare(identity(b)));
  return {actor:body.actor,request,overrides,...(walkIn?{walkInPayment}:{})};
}
function staffPriceVerify(auth,products,rules,now,delivery,globalMin){
  const request=auth.request,identity=r=>JSON.stringify([r.productId,r.brand,r.size,r.occurrence,r.unit]);
  const overrides=new Map(auth.overrides.map(r=>[identity(r),r]));
  const original=new Map();
  const catalogue=products.map(p=>({...p,sizes:p.sizes.map(s=>({...s}))}));
  for(const item of request.estimate.items){
    const k=identity(item),r=overrides.get(k);
    const base=priceRow({id:item.productId,brand:item.brand,size:item.size,occurrence:item.occurrence,unit:item.unit,qty:item.quantity,price:0},products,true);
    if(base.blocked||base.invalidAmount)throw registerError('PRICE_CHANGED');
    original.set(k,base.latest);
    if(!r)continue;
    if(base.latest!==r.expectedMrpPaise)throw registerError('PRICE_CHANGED');
    const product=catalogue.find(p=>p.id===item.productId&&String(p.brand||'')===item.brand);
    if(item.size){const size=product.sizes.filter(s=>s.name===item.size)[item.occurrence];if(!size)throw registerError('PRICE_CHANGED');size.mrp=r.sellingPaise/100;}
    else if(!product.sizes.length&&item.occurrence===0)product.mrp=r.sellingPaise/100;
    else throw registerError('PRICE_CHANGED');
  }
  // Reuse the ordinary verifier: server recalculates offers, quantities and delivery
  // on the authenticated selling subtotal. No client-calculated discount is trusted.
  const verified=verifyRegistration(request,catalogue,rules,now,delivery,globalMin);
  if(verified.estimate.unpricedItems!==0||verified.estimate.delivery.feePaise===null||!Number.isSafeInteger(verified.estimate.netItemsPaise+verified.estimate.delivery.feePaise)||verified.estimate.knownSubtotalPaise>100000000000||verified.estimate.netItemsPaise+verified.estimate.delivery.feePaise>100000000000)throw registerError('STAFF_INCOMPLETE');
  verified.displayItems=verified.displayItems.map(r=>({...r,catalogueMrpPaise:original.get(identity(r)),sellingPricePaise:r.unitMrpPaise,
    priceSource:overrides.has(identity(r))?'STAFF_OVERRIDE':'CATALOGUE',staffActor:auth.actor}));
  return verified;
}
