// One validated public setting; no customer-supplied policy.
function validateCatalogueControls(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==2||raw.schemaVersion!==1||!['inquire','disable','hide'].includes(raw.mrpMode))throw Error('Catalogue controls invalid');
  return raw.mrpMode;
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
async function requestCatalogue(){const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),10000);try{const options={cache:"no-store",signal:controller.signal};const [response,controls]=await Promise.all([fetch(`${CATALOGUE_URL}?v=${Date.now()}`,options),fetch(new URL("../data/catalogue-controls.json",import.meta.url),options)]);if(!controls.ok)throw Error("Catalogue controls unavailable");const mode=validateCatalogueControls(await controls.json());if(!response.ok)throw new Error(`Catalogue request failed: ${response.status}`);const data=await response.json();if(!Array.isArray(data))throw new Error("Catalogue data is invalid.");return applyCatalogueControls(data.map((item,index)=>normalizeProduct(item?.id||`P${index+1}`,item||{})).filter(product=>product.status!=='hidden'),mode)}finally{clearTimeout(timeout)}}
async function loadCatalogue(force=false){const now=Date.now();if(!force&&catalogueCache&&now-catalogueCacheTime<CATALOGUE_TTL)return catalogueCache;if(catalogueRequest)return catalogueRequest;catalogueRequest=requestCatalogue().then(data=>{catalogueCache=data;catalogueCacheTime=Date.now();return data}).finally(()=>{catalogueRequest=null});return catalogueRequest}
export async function getProducts(){return loadCatalogue(false)}
export async function getProductById(id){const wanted=String(id??"").trim();if(!wanted)return null;const products=await loadCatalogue(false);return products.find(product=>String(product.id).trim()===wanted)||null}
export function refreshProducts(){return loadCatalogue(true)}
