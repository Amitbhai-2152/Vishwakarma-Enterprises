// One validated public setting; no customer-supplied policy.
const STORE_DEFAULTS=Object.freeze({schemaVersion:2,mrpMode:'inquire',orders:true,delivery:true,pickup:true,offers:true,install:true,tracking:true,announcement:false,announcementText:'',maxQuantity:9999,minDelivery:0});
function validateStoreControls(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||!['inquire','disable','hide'].includes(raw.mrpMode))throw Error('Catalogue controls invalid');
  if(raw.schemaVersion===1&&Object.keys(raw).length===2)return {...STORE_DEFAULTS,mrpMode:raw.mrpMode};
  const keys=Object.keys(STORE_DEFAULTS);
  if(raw.schemaVersion!==2||Object.keys(raw).length!==keys.length||!keys.every(k=>Object.prototype.hasOwnProperty.call(raw,k))||
    !['orders','delivery','pickup','offers','install','tracking','announcement'].every(k=>typeof raw[k]==='boolean')||
    raw.orders&&!raw.delivery&&!raw.pickup||!Number.isInteger(raw.maxQuantity)||raw.maxQuantity<1||raw.maxQuantity>9999||
    !Number.isInteger(raw.minDelivery)||raw.minDelivery<0||raw.minDelivery>1000000||
    typeof raw.announcementText!=='string'||raw.announcementText.length>180||/[\x00-\x1f\x7f]/.test(raw.announcementText)||raw.announcement&&!raw.announcementText.trim())throw Error('Catalogue controls invalid');
  return {...raw};
}
function validateCatalogueControls(raw){return validateStoreControls(raw).mrpMode;}
// Amount is verified net item amount in integer paise, excluding delivery.
function storeOrderIssue(c,items,method,net){
  if(!c||!c.orders)return 'ORDER_UNAVAILABLE';
  if(items.some(r=>r.quantity>c.maxQuantity))return 'QUANTITY_LIMIT';
  if(method!==null){
    if(method==='pickup'&&!c.pickup||method==='delivery'&&!c.delivery||!['pickup','delivery'].includes(method))return 'FULFILMENT_UNAVAILABLE';
    if(method==='delivery'&&c.minDelivery>0&&(!Number.isSafeInteger(net)||net<c.minDelivery*100))return 'DELIVERY_MINIMUM';
  }
  return '';
}
function validCatalogueMrp(value){
  if(typeof value!=='number'&&!(typeof value==='string'&&value.trim()))return 0;
  const n=Number(value),paise=Math.round(n*100);
  return Number.isFinite(n)&&n>0&&Number.isSafeInteger(paise)&&paise>0?n:0;
}
function applyCatalogueControls(products,mode){
  // Preserve original variant positions for duplicate size names and existing carts.
  return products.map(p=>({...p,mrpMode:mode})).filter(p=>mode!=='hide'||(p.sizes.length?p.sizes.some(s=>s.mrp>0):p.mrp>0));
}
const CATALOGUE_URL="https://raw.githubusercontent.com/Amitbhai-2152/Vishwakarma-Enterprises-Admin/main/data/products.json";
const DEFAULT_IMAGE="images/product-placeholder.svg";
const CATALOGUE_TTL=30000;
const VALID_UNITS=new Set(["piece","meter","kg","litre","box"]);
let catalogueCache=null;
let catalogueCacheTime=0;
let catalogueRequest=null;
function localizedValue(value,fallback=""){if(value&&typeof value==="object"&&!Array.isArray(value))return{hi:value.hi||value.en||fallback,en:value.en||value.hi||fallback};return{hi:fallback||value||"",en:value||fallback||""}}
function normalizeSizes(data){const raw=Array.isArray(data.sizes)?data.sizes:[];return raw.map(size=>size&&typeof size==="object"?{name:String(size.name??size.size??"").trim(),mrp:validCatalogueMrp(size.mrp)}:{name:String(size||"").trim(),mrp:validCatalogueMrp(data.mrp)}).filter(size=>size.name)}
function normalizeProduct(id,data){
  const legacy=Array.isArray(data.gallery)&&data.gallery.length?data.gallery:Array.isArray(data.images)&&data.images.length?data.images:[];
  const sourceImage=typeof data.image==="string"&&data.image.trim()?data.image.trim():typeof legacy[0]==="string"?legacy[0].trim():"";
  const image=sourceImage||DEFAULT_IMAGE;
  const sizes=normalizeSizes(data);
  const unit=VALID_UNITS.has(data.unit)?data.unit:"piece";
  const availability=["confirm","available","on_order","unavailable"].includes(data.availability)?data.availability:"confirm";
  const rawFamilyId=typeof data.familyId==="string"?data.familyId.trim().toUpperCase():"";
  const familyId=/^F\d{3,}$/.test(rawFamilyId)?rawFamilyId:"";
  const sourceSpecs=data.specifications&&typeof data.specifications==="object"&&!Array.isArray(data.specifications)?data.specifications:{};
  const specifications={...sourceSpecs,hi:sourceSpecs.hi&&typeof sourceSpecs.hi==="object"&&!Array.isArray(sourceSpecs.hi)?sourceSpecs.hi:{},en:sourceSpecs.en&&typeof sourceSpecs.en==="object"&&!Array.isArray(sourceSpecs.en)?sourceSpecs.en:{}};
  return{...data,id:String(data.id||id).trim(),familyId,image,gallery:[image],name:data.name||localizedValue(data.nameEn,data.nameHi),description:data.description||localizedValue(data.descriptionEn,data.descriptionHi),features:data.features||{hi:[],en:[]},specifications,sizes,mrp:validCatalogueMrp(data.mrp),unit,availability,featured:Boolean(data.featured),status:data.status==="hidden"?"hidden":"active"};
}
/* BROWSER_ONLY */
let catalogueControls=null,controlsRequest=null,controlCache=null,controlTime=0;
export async function getStoreControls(force=false){
  if(!force&&controlCache&&Date.now()-controlTime<30000)return controlCache;
  if(controlsRequest)return controlsRequest;
  controlsRequest=(async()=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
    try{const url=new URL("https://raw.githubusercontent.com/Amitbhai-2152/Vishwakarma-Enterprises/phase11a2-catalogue-controls/data/catalogue-controls.json");url.searchParams.set("v",String(Date.now()));const r=await fetch(url,{cache:"no-store",signal:controller.signal});if(!r.ok)throw Error("Catalogue controls unavailable");const c=validateStoreControls(await r.json());controlCache=c;controlTime=Date.now();return c;}
    finally{clearTimeout(timer);}})().finally(()=>{controlsRequest=null;});
  return controlsRequest;
}
async function requestCatalogue(){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  try{
    const [response,controls]=await Promise.all([fetch(`${CATALOGUE_URL}?v=${Date.now()}`,{cache:"no-store",signal:controller.signal}),getStoreControls(true).catch(()=>null)]);
    if(!response.ok)throw Error("Catalogue unavailable");const data=await response.json();if(!Array.isArray(data))throw Error("Catalogue data invalid");
    catalogueControls=controls;
    // A configuration outage must not make the whole catalogue disappear.
    // Checkout requires a verified snapshot; browsing remains available.
    return applyCatalogueControls(data.map((item,index)=>normalizeProduct(item?.id||`P${index+1}`,item||{})).filter(p=>p.status!=='hidden'),controls?.mrpMode??'inquire').map(p=>({...p,maxOrderQuantity:controls?.maxQuantity??9999}));
  }finally{clearTimeout(timeout);}
}
async function loadCatalogue(force=false){const now=Date.now();if(!force&&catalogueCache&&now-catalogueCacheTime<CATALOGUE_TTL)return catalogueCache;if(catalogueRequest)return catalogueRequest;catalogueRequest=requestCatalogue().then(data=>{catalogueCache=data;catalogueCacheTime=Date.now();return data}).finally(()=>{catalogueRequest=null});return catalogueRequest}
export async function getProducts(){return loadCatalogue(false)}
export async function getProductById(id){const wanted=String(id??"").trim();if(!wanted)return null;const products=await loadCatalogue(false);return products.find(product=>String(product.id).trim()===wanted)||null}
export function refreshProducts(){return loadCatalogue(true)}

export async function refreshCatalogueSnapshot(){const products=await loadCatalogue(true);if(!catalogueControls)throw Error("Store controls unavailable");return {products,controls:catalogueControls};}
export {storeOrderIssue};

