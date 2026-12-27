// TEST ONLY. An authenticated admin bridge must sign the entire order snapshot.
// A public browser cannot supply its own signing key or choose the target sheet.
// Never use a public demonstration code, an offer code or a client-side flag as authorization.
const STAFF_TEST_MODE='STAFF_PRICE_TEST_ENABLED';
const STAFF_TEST_KEY='STAFF_PRICE_TEST_BRIDGE_KEY';
const STAFF_TEST_EPOCH='STAFF_PRICE_TEST_EPOCH';
const STAFF_TEST_BOUND='STAFF_PRICE_TEST_BOUND_ID';
const STAFF_TEST_TITLE='Vishwakarma Enterprises – Estimate Register (TEST)';
const STAFF_PRICE_MAX=99999999;
function staffPriceConfig(){
  const props=PropertiesService.getScriptProperties();
  const key=props.getProperty(STAFF_TEST_KEY),epoch=props.getProperty(STAFF_TEST_EPOCH),id=props.getProperty(REG_ID_PROPERTY);
  if(props.getProperty(STAFF_TEST_MODE)!=='true'||! /^[a-f0-9]{64}$/.test(key||'')||
     ! /^[a-f0-9]{32}$/.test(epoch||'')||!id||props.getProperty(STAFF_TEST_BOUND)!==id||SpreadsheetApp.openById(id).getName()!==STAFF_TEST_TITLE)throw registerError('STAFF_DENIED');
  return {key,epoch};
}
// Owner-only editor function; does not enable mode or write any register rows.
function bindStaffPriceTest(){
  return withRegisterLock(()=>{
    const p=PropertiesService.getScriptProperties(),id=p.getProperty(REG_ID_PROPERTY);
    if(!id||SpreadsheetApp.openById(id).getName()!==STAFF_TEST_TITLE||p.getProperty(STAFF_TEST_MODE)==='true')throw registerError('STAFF_DENIED');
    registerSheet();
    const prior=p.getProperty(STAFF_TEST_BOUND);
    if(prior&&prior!==id)throw registerError('STAFF_DENIED');
    p.setProperty(STAFF_TEST_BOUND,id);
    console.log('PASS: TEST staff price register bound. Pricing mode remains disabled.');
  });
}
function staffPriceExact(value,keys){
  return value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(value,k));
}
function staffPriceTokenText(e){return 'STAFF_PRICE_TEST_V1\n'+e.epoch+'\n'+e.issuedAt+'\n'+e.nonce+'\n'+e.payload;}
function staffPriceAuthorize(e,now){
  const c=staffPriceConfig();
  if(!staffPriceExact(e,['bridge','epoch','issuedAt','nonce','payload','signature'])||e.bridge!=='staff-price-test'||
    e.epoch!==c.epoch||!Number.isSafeInteger(e.issuedAt)||e.issuedAt>now+5000||now-e.issuedAt>120000||
    typeof e.nonce!=='string'||! /^[a-f0-9]{32}$/.test(e.nonce)||typeof e.payload!=='string'||e.payload.length>REG_LIMITS.body||
    typeof e.signature!=='string'||! /^[a-f0-9]{64}$/.test(e.signature))throw registerError('STAFF_DENIED');
  const expected=rstHex(Utilities.computeHmacSha256Signature(staffPriceTokenText(e),c.key));
  if(!rstEqual(e.signature,expected))throw registerError('STAFF_DENIED');
  let body;try{body=JSON.parse(e.payload);}catch{throw registerError('BAD_REQUEST');}
  if(!staffPriceExact(body,['actor','request','overrides'])||body.actor!=='Amitbhai-2152'||!Array.isArray(body.overrides)||
     !body.overrides.length||body.overrides.length>REG_LIMITS.items)throw registerError('BAD_REQUEST');
  const request=cleanRegistration(body.request),seen=new Set();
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
  return {actor:body.actor,request,overrides};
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
  verified.displayItems=verified.displayItems.map(r=>({...r,catalogueMrpPaise:original.get(identity(r)),sellingPricePaise:r.unitMrpPaise,
    priceSource:overrides.has(identity(r))?'STAFF_OVERRIDE':'CATALOGUE',staffActor:auth.actor}));
  return verified;
}
// Fixed fictional fixtures for the authenticated preview, separate from the real catalogue.
function staffSamplePublished(){return {products:STAFF_SAMPLE_ITEMS.map(r=>({...r,unit:'piece',availability:'available',sizes:[{name:r.size,mrp:r.price}]})),rules:validateOffers(STAFF_SAMPLE_OFFERS),controls:validateStoreControls({schemaVersion:2,mrpMode:'inquire',orders:true,delivery:true,pickup:true,offers:true,install:false,tracking:false,announcement:false,announcementText:'',maxQuantity:9999,minDelivery:0})};}
function staffSampleDelivery(){return {...deliveryDefaults(),enabled:true,freeDeliveryEnabled:true,freeDeliveryMinPaise:500000,villages:[{id:'v-'+'a'.repeat(32),nameEn:'Fictional TEST village',nameHi:'काल्पनिक गाँव',pin:'123456',available:true,pricing:'fixed',feePaise:5000,minPaise:0}]};}
function staffSampleCheck(s){
  if(!s||!s.request.estimate.items.some(i=>i.productId.startsWith('DEMO-')))return false;
  const r=s.request,c=r.contact,d=r.deliveryLocation;
  if(!r.estimate.items.every(i=>STAFF_SAMPLE_ITEMS.some(p=>p.id===i.productId&&p.brand===i.brand))||c.name!=='TEST STAFF'||c.mobile!=='9000000000'||c.note!==''||
    !(r.version===1&&r.estimate.delivery.method==='pickup'&&c.address===''||r.version===3&&r.estimate.delivery.method==='delivery'&&d?.village==='काल्पनिक गाँव'&&d.pin==='123456'&&d.address==='TEST ADDRESS'&&c.address===formattedDeliveryLocation(d)))throw registerError('STAFF_DENIED');
  return true;
}
