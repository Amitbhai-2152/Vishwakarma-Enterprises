import assert from 'node:assert/strict';
import fs from 'node:fs';
const published=JSON.parse(fs.readFileSync(new URL('../data/catalogue-controls.json',import.meta.url),'utf8'));
let c=published,configOK=true;
const originalFetch=globalThis.fetch;
globalThis.fetch=async url=>{
  const u=String(url);
  return u.includes('catalogue-controls.json')?new Response(JSON.stringify(configOK?c:{}),{status:200}):Response.json([{id:'P001',sizes:[{name:'20 mm',mrp:0},{name:'25 mm',mrp:25}],brand:'Sample',unit:'piece'}]);
};
try{
  const {getStoreControls,refreshCatalogueSnapshot,refreshProducts,storeOrderIssue}=await import('../js/product-repository.js');
  assert.deepEqual(await getStoreControls(true),published,'published settings must validate unchanged');
  // Policy tests use an independent fixture, not the store owner's current configuration.
  c={schemaVersion:2,mrpMode:'disable',orders:true,delivery:true,pickup:false,offers:false,install:false,tracking:false,announcement:true,announcementText:'TEST',maxQuantity:100,minDelivery:500};
  const settings=await getStoreControls(true);assert.equal(settings.schemaVersion,2);assert.equal(settings.pickup,false);
  const a=await refreshCatalogueSnapshot();assert.equal(a.controls.maxQuantity,100);assert.equal(a.products[0].maxOrderQuantity,100);
  assert.equal(storeOrderIssue(settings,[{quantity:100}],'delivery',50000),'');
  assert.equal(storeOrderIssue(settings,[{quantity:101}],'delivery',50000),'QUANTITY_LIMIT');
  assert.equal(storeOrderIssue(settings,[{quantity:1}],'pickup',50000),'FULFILMENT_UNAVAILABLE');
  assert.equal(storeOrderIssue(settings,[{quantity:1}],'delivery',49999),'DELIVERY_MINIMUM');
  assert.equal(storeOrderIssue({...settings,orders:false},[{quantity:1}],null,50000),'ORDER_UNAVAILABLE');
  configOK=false;assert.equal((await refreshProducts()).length,1,'catalogue browsing survives invalid configuration');await assert.rejects(refreshCatalogueSnapshot(),'checkout must refuse unverified settings');
  console.log('Public settings: validated snapshot, exact limits, order pause and browse-only fallback passed.');
}finally{globalThis.fetch=originalFetch;}
