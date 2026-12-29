import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const listing = read("js/products.js");
const repository = read("js/product-repository.js");
const detail = read("js/product.js");
const productHtml = read("product.html");
const listingHtml = read("products.html");
const homeHtml = read("index.html");
const pagesCss = read("css/pages.css");
const detailCss = read("css/product-detail.css");
const placeholder = read("images/product-placeholder.svg");

assert.doesNotMatch(listing, /starterProducts/, "the public website must not contain demo products as a live-catalogue fallback");
assert.match(listing, /catalogueUnavailable/, "the public website must show a clear catalogue load error");
assert.match(listing, /no sample products will be shown/, "a failed live-catalogue request must not fall back to sample products");
assert.match(listing, /function safeProductImage/, "catalogue cards must validate image URLs");
assert.match(listing, /escapeHTML\(name\)/, "product names must be escaped before HTML insertion");
assert.match(listing, /escapeHTML\(description\)/, "product descriptions must be escaped before HTML insertion");
assert.match(listing, /escapeHTML\(brand\)/, "product brands must be escaped before HTML insertion");
assert.match(listing, /escapeHTML\(category\)/, "product categories must be escaped before HTML insertion");
assert.match(listing, /escapeHTML\(item\)/, "brand filter values and labels must be escaped");
assert.match(listing, /availabilityCopy/, "product cards must show availability");

const expectedCategoryIds = ["plumbing","water","pumps","sanitary","bathroom","valves","hardware","electrical","irrigation","adhesives","other"];
const categoryIdsMatch = listing.match(/const categoryIds=(\[[^\]]*\]);/);
assert.ok(categoryIdsMatch, "the public catalogue must declare its supported category IDs");
assert.deepEqual(JSON.parse(categoryIdsMatch[1]), expectedCategoryIds, "public filters must cover every admin category exactly once and in the agreed order");
assert.match(listing, /categoryCopy\[language\(\)\]\[categoryId\]\|\|categoryId/, "product cards must display localized category labels with a safe fallback for unknown categories");
assert.match(listing, /categoryIds\.map\(id=>\(\{id,label:categoryCopy\[language\(\)\]\[id\]\}\)\)/, "category filters must use localized labels for every supported category");
assert.match(listing, /categories\.addEventListener\("change",renderCatalogue\)/, "category dropdown changes must update the catalogue");
assert.match(listing, /document\.getElementById\("categoryFilter"\)\?\.value\|\|"all"/, "catalogue filtering must read the selected category dropdown value");
assert.match(listingHtml, /<select id="categoryFilter" class="catalogue-select">/, "the catalogue page must provide a category dropdown");
assert.match(listingHtml, /<select id="brandFilter" class="catalogue-select">/, "the existing brand filter must remain available as a dropdown");
assert.match(listing, /categories\.value=selected/, "rebuilding localized filters must preserve the selected category");
assert.match(listing, /languageChanged",\(\)=>\{buildFilters\(\)/, "category dropdown labels must update on language changes even when no products are loaded");
assert.match(listing, /localizedCategory/, "catalogue search must also match localized category names");
const expectedCategoryLabels = [
  ["Plumbing Pipes & Fittings","प्लंबिंग पाइप और फिटिंग्स"],
  ["Water Storage","पानी भंडारण"],
  ["Pumps & Motors","पंप और मोटर"],
  ["Sanitaryware","सेनेटरीवेयर"],
  ["Bathroom Fittings","बाथरूम फिटिंग्स"],
  ["Valves & Taps","वाल्व और नल"],
  ["Hardware & Parts","हार्डवेयर और पार्ट्स"],
  ["Electrical","इलेक्ट्रिकल"],
  ["Agriculture & Irrigation","कृषि और सिंचाई"],
  ["Adhesives & Sealants","एडहेसिव और सीलेंट"],
  ["Other","अन्य"]
];
for (const [english, hindi] of expectedCategoryLabels) {
  assert.ok(listing.includes(JSON.stringify(english)), "missing English category label: " + english);
  assert.ok(listing.includes(JSON.stringify(hindi)), "missing Hindi category label: " + hindi);
}

assert.match(listing, /product-placeholder\.svg/, "missing or invalid product images must use a neutral placeholder");

assert.match(repository, /DEFAULT_IMAGE="images\/product-placeholder\.svg"/, "the data repository must use the neutral placeholder");
assert.match(repository, /gallery:\[image\]/, "the public data model must expose at most one product image");
assert.match(repository, /availability=\["confirm","available","on_order","unavailable"\]/, "legacy products must default to confirmation instead of claiming stock");
assert.match(listing, /confirm:"Confirm availability"/, "product cards must show confirmation for unverified stock");
assert.match(detail, /confirm:"Confirm availability"/, "product detail must show confirmation for unverified stock");
assert.match(repository, /specifications/, "the repository must preserve product specifications");

assert.match(detail, /function safeImage\(value\)/, "the detail page must validate product image URLs");
assert.match(detail, /renderSpecificationPanel/, "the detail page must render technical specifications");
assert.match(detail, /escapeHTML\(row\.label\)/, "technical specification labels must be escaped");
assert.match(detail, /escapeHTML\(row\.value\)/, "technical specification values must be escaped");
assert.match(detail, /availabilityKey/, "the detail page must render product availability");
assert.match(detail, /product-placeholder\.svg/, "the detail page must use the neutral image placeholder");

assert.match(productHtml, /js\/product\.js\?v=20b1/, "the detail page must load the current product script");
assert.match(productHtml, /css\/pages\.css\?v=20261206-1/, "the detail page must load the current styles");
assert.match(listingHtml, /js\/shop-catalogue\.js\?v=31a1/, "the catalogue page must load the current product script");
assert.match(homeHtml, /js\/products\.js\?v=phase19d1/, "the home page must load the current product script");
assert.match(pagesCss, /\.catalogue-select-row/, "catalogue dropdown filters must have a dedicated layout");
assert.match(pagesCss, /\.catalogue-select:focus-visible/, "catalogue dropdowns must have a visible keyboard focus style");
assert.match(pagesCss, /@media\(max-width:600px\)\{\.catalogue-select-row/, "catalogue dropdowns must stack on narrow screens");
assert.match(pagesCss, /\.product-specifications/, "technical specifications must have responsive presentation styles");
assert.match(pagesCss, /availability-unavailable/, "unavailable status must be visually distinguishable");
assert.match(placeholder, /<svg[\s>]/, "the placeholder asset must be a valid SVG document");

// Product-family public display safeguards.
assert.match(repository, /const rawFamilyId=/, "the public data repository must normalize and preserve a valid Family ID");
assert.match(listing, /function familyCard\(items\)/, "the catalogue must render one card for a multi-brand product family");
assert.match(listing, /function renderProductCards\(items\)/, "catalogue and featured products must use safe family grouping");
assert.match(listing, /family-brand-option/, "family cards must link each brand to its own product record");
assert.match(listing, /availableBrands:"Available brands"/, "the English catalogue must label family brand choices");
assert.match(detail, /const familyProducts=/, "product details must find the other records in the same family");
assert.match(detail, /familyMarkup/, "product details must provide brand switching within a family");
assert.match(detail, /!sameFamily\(item\)/, "other brands in the same family must not be shown as unrelated products");
assert.match(detailCss, /\.product-family-switcher/, "brand choices on product details must have dedicated styling");
assert.match(pagesCss, /\.family-brand-option/, "brand choices in catalogue cards must have visible interactive styling");
assert.match(detail, /product-repository\.js\?v=phase11a4/, "product detail script must load the current repository normalizer");
console.log("Public product catalogue smoke tests passed.");

// The catalogue, detail page and receipt must load matching shopping-list assets.
const cartHtml = read("cart.html");
for (const html of [homeHtml, listingHtml, productHtml, cartHtml]) {
  assert.match(html, /src="js\/slip\.js\?v=phase11a4"/);
}
assert.match(productHtml, /src="js\/quantity-control\.js\?v=20b1"/);
assert.match(cartHtml, /type="module" src="js\/bill\.js\?v=[A-Za-z0-9-]+"/);
assert.match(read("css/bill.css"), /@media print/);
assert.match(read("js/slip.js"), /cart\.html/);
console.log("Shopping list entry points passed.");

const bill = read("js/bill.js");
const billStyle = read("css/bill.css");
assert.match(cartHtml, /css\/bill\.css\?v=phase12pickup/);
assert.match(bill, /import\(['"]\.\/bill-pdf\.js\?v=23a2['"]\)/);
assert.match(bill, /\.\/bill-art\.js\?v=20261217-3/);
assert.match(read("js/bill-art.js"), /export function illustration/);
assert.match(read("js/bill-pdf.js"), /application\/pdf/);
assert.match(billStyle, /prefers-reduced-motion:\s*reduce/);
assert.match(billStyle, /prefers-reduced-motion:\s*no-preference/);
console.log("Invoice export and motion assets passed.");

// Test opaque estimate identity without a browser or external service.
const { allocateReference, replaceReference, readReference, referenceKey } = await import(
  "data:text/javascript;base64," + Buffer.from(read("js/estimate-reference.js")).toString("base64")
);
function mockStorage(){
  const memory=new Map();
  return {getItem:key=>memory.get(key)??null,setItem:(key,val)=>memory.set(key,val),removeItem:key=>memory.delete(key)};
}
const storage=mockStorage();
let calls=0;
const random={getRandomValues(bytes){bytes.fill(calls++);return bytes;}};
const justBefore=new Date("2026-12-17T18:29:59.000Z");
const justAfter=new Date("2026-12-17T18:30:00.000Z");
const first=allocateReference(storage,justBefore,random);
assert.equal(first.number,"VE-00000000");
assert.deepEqual(allocateReference(storage,justAfter,random),first,"same draft retains number and date across midnight");
storage.setItem('ve-estimate-reference-v2',JSON.stringify({number:'VE-ABCDEF-001',createdAt:justAfter.toISOString()}));
assert.deepEqual(allocateReference(storage,justAfter,random),first,'old tab cannot replace current reference');
assert.match(read('js/slip.js'), new RegExp(referenceKey), 'catalogue and checkout clear the same reference key');
const other=allocateReference(mockStorage(),justAfter,random);
assert.match(other.number,/^VE-[0-9A-HJKMNP-TV-Z]{8}$/);
assert.notEqual(other.number,first.number,'independent browser receives a different opaque reference');
storage.removeItem(referenceKey);
const second=allocateReference(storage,justAfter,random);
assert.notEqual(second.number,first.number,'new shopping list receives new reference');
assert.notEqual(second.number,other.number);
// A second tab reacts to reference changes immediately. Renewal must not
// delete the old value as an intermediate operation.
const shared=mockStorage();
const sharedFirst=allocateReference(shared,justBefore,random);
let writes=0;const set=shared.setItem;
shared.setItem=(key,val)=>{set(key,val);writes++;assert.notEqual(readReference(shared),null);};
shared.removeItem=()=>{throw Error('No transient deletion during reference rotation');};
const revised=replaceReference(shared,sharedFirst.number,justAfter,random);
assert.equal(writes,1);
assert.notEqual(revised.number,sharedFirst.number);
assert.throws(()=>replaceReference(shared,sharedFirst.number,justAfter,random),/changed/);
assert.deepEqual(allocateReference(shared,justAfter,random),revised);
assert.match(bill,/await renewReference\(refStorage,previous\)/);
storage.setItem(referenceKey,JSON.stringify({...second,createdAt:"bad date"}));
assert.equal(readReference(storage),null);
storage.setItem(referenceKey,"invalid JSON");
assert.equal(readReference(storage),null);
storage.setItem(referenceKey,JSON.stringify({number:'VE-ABCDEF-001',createdAt:justAfter.toISOString()}));
assert.equal(readReference(storage),null,'reject previous sequential format in new key');
assert.match(bill,/estimate-reference\.js\?v=20261217-13/);
assert.match(bill,/a\.download=data\.reference/);
assert.doesNotMatch(read("js/translations.js")+bill,/काजपा/);
console.log("Opaque reference, persistent date, legacy isolation and new-draft tests passed.");

const {mrpPaise,priceRow,estimateTotals,estimateRecord,normalizeMobile,contactIssues}=await import(
  "data:text/javascript;base64,"+Buffer.from(read("js/estimate-model.js")).toString("base64")
);
const row={id:"P001",brand:"Prince",size:"1 inch",occurrence:0,unit:"piece",qty:3,price:19.99,name:{en:"Pipe",hi:"पाइप"}};
const product={...row,sizes:[{name:row.size,mrp:19.99}],availability:"available"};
const verified=priceRow(row,[product],true);
assert.equal(verified.rate,1999);
assert.equal(verified.amount,5997);
assert.equal(verified.changed,false);
assert.equal(mrpPaise(0),null);
assert.equal(mrpPaise(Infinity),null);
assert.equal(mrpPaise(-2),null);
const raised=priceRow(row,[{...product,sizes:[{name:row.size,mrp:20.50}]}],true);
assert.equal(raised.previous,1999);
assert.equal(raised.latest,2050);
assert.equal(raised.changed,true);
assert.equal(raised.amount,6150);
const missing=priceRow({...row,price:0},[{...product,sizes:[{name:row.size,mrp:0}]}],true);
assert.equal(missing.rate,null);
assert.equal(missing.amount,null);
const mixed=estimateTotals([verified,missing]);
assert.equal(mixed.subtotalPaise,5997);
assert.equal(mixed.missing,1);
const offline=priceRow(row,[],false);
assert.equal(offline.blocked,false,'offline saved items are not marked unavailable');
assert.equal(offline.amount,5997);
assert.equal(offline.changed,false);
assert.equal(priceRow(row,[],true).blocked,true,'deleted catalogue item cannot be exported');
assert.equal(priceRow(row,[{...product,availability:"unavailable"}],true).blocked,true);
const overflow=estimateTotals([{...verified,amount:Number.MAX_SAFE_INTEGER},{...verified,amount:1}]);
assert.equal(overflow.overflow,true);
assert.equal(overflow.subtotalPaise,null);
const record=estimateRecord(first,[verified,missing],"delivery");
assert.equal(record.reference,first.number);
assert.equal(record.knownSubtotalPaise,5997);
assert.equal(record.delivery.feePaise,null);
assert.equal(record.items[1].unitMrpPaise,null);
assert.equal(estimateRecord(first,[verified],"pickup").delivery.feePaise,0);
assert.equal(record.status,"unconfirmed");
assert.equal(record.schemaVersion,2);
assert.match(bill,/data-accept-prices/);
assert.match(bill,/sessionStorage\.setItem/);
console.log("Exact paise arithmetic, missing/updated prices, offline recovery, stock and private-register schema checks passed.");

assert.match(bill,/Proprietor: Jitendra Kumar/);
assert.match(bill,/प्रो: जितेंद्र कुमार/);
assert.doesNotMatch(bill,/मालिक:/);
assert.match(read("js/bill-pdf.js"),/b\.proprietor/);
assert.match(bill,/Terms & conditions/);
assert.match(bill,/Delivery charge/);
assert.match(bill,/After shop confirmation/);
assert.doesNotMatch(bill,/\b(?:CGST|SGST|IGST|UTGST)\b/);
assert.match(read("js/bill-pdf.js"),/b\.terms/);
console.log("Business estimate terms and delivery breakdown checks passed.");


// Phone numbers are validated locally and normalized to national format,
// not used as the public reference or sent to an external verification service.
for(const input of ['9876543210','+91 98765-43210','919876543210','09876543210','९८७६५४३२१०'])
  assert.equal(normalizeMobile(input),'9876543210',input);
for(const input of ['','  ','1234567890','987654321','98765432101','98765xyz10','+44 9876543210',null])
  assert.equal(normalizeMobile(input),null,String(input));
assert.deepEqual(contactIssues({name:'नाम',mobile:'9876543210',method:'pickup',address:''}),[]);
assert.deepEqual(contactIssues({name:'   ',mobile:'',method:'pickup'}),['name','mobile']);
assert.deepEqual(contactIssues({name:'नाम',mobile:'9876543210',method:'delivery',address:'  '}),['address']);
assert.deepEqual(contactIssues({name:'नाम',mobile:'9876543210',method:'delivery',address:'गाँव, बिहार'}),[]);
assert.deepEqual(contactIssues({name:'नाम',mobile:'9876543210',method:'unknown'}),['method']);
assert.match(bill,/name="name"[^>]*required/);
assert.match(bill,/type="tel"[^>]*name="mobile"[^>]*required/);
assert.match(bill,/requireCompleteEstimate/);
assert.match(bill,/canIssue\(\)/);
assert.match(bill,/print-draft/);
console.log("Mandatory name, mobile and conditional delivery address checks passed.");

// Live offer rules can change independently as the shop publishes offers.
const {validateOffers,evaluateOffers,normalizeCode}=await import(
  "data:text/javascript;base64,"+Buffer.from(read("js/offer-model.js")).toString("base64")
);
assert.ok(Array.isArray(validateOffers(JSON.parse(read("data/offers.json")))), "the published offer document must validate");
assert.deepEqual(validateOffers({schemaVersion:1,offers:[]}),[], "an empty offer document remains valid");
const rule={id:'AUTO',mode:'automatic',code:null,kind:'percent',value:500,active:true,minSubtotalPaise:100000,maxDiscountPaise:15000,startAt:null,endAt:null};
const codeRule={...rule,id:'CODE',mode:'code',code:'SAVE10',value:1000,minSubtotalPaise:150000,maxDiscountPaise:30000};
const fixed={...rule,id:'FIXED',mode:'code',code:'FLAT150',kind:'fixed',value:15000,maxDiscountPaise:null};
const rules=validateOffers({schemaVersion:1,offers:[rule,codeRule,fixed]});
const subtotal=(n,extra={})=>({subtotalPaise:n,missing:0,blocked:false,changed:false,overflow:false,...extra});
assert.equal(normalizeCode(' save10 '),'SAVE10');
assert.equal(normalizeCode('<img>'),'');
assert.equal(evaluateOffers(rules,'',subtotal(200000),true).discountPaise,10000);
const result=evaluateOffers(rules,'SAVE10',subtotal(200000),true);
assert.equal(result.discountPaise,20000);
assert.equal(result.netPaise,180000);
assert.equal(result.selected.code,'SAVE10');
assert.equal(evaluateOffers(rules,'SAVE10',subtotal(110000),true).status,'minimum');
assert.equal(evaluateOffers(rules,'SAVE10',subtotal(110000),true).discountPaise,5500);
assert.equal(evaluateOffers(rules,'FLAT150',subtotal(200000),true).discountPaise,15000);
assert.equal(evaluateOffers(rules,'SAVE10',subtotal(500000),true).discountPaise,30000);
assert.equal(evaluateOffers(rules,'FAKE',subtotal(200000),true).status,'invalid');
assert.equal(evaluateOffers(rules,'SAVE10',subtotal(200000,{missing:1}),true).discountPaise,0);
assert.equal(evaluateOffers(rules,'SAVE10',subtotal(200000,{changed:true}),true).discountPaise,0);
assert.equal(evaluateOffers(rules,'SAVE10',subtotal(200000,{blocked:true}),true).discountPaise,0);
assert.equal(evaluateOffers(rules,'SAVE10',subtotal(200000),false).discountPaise,0);
assert.equal(evaluateOffers([{...rule,value:5000,minSubtotalPaise:0,maxDiscountPaise:null}],'',subtotal(1),true).netPaise,0);
assert.equal(evaluateOffers([{...fixed,value:99999,minSubtotalPaise:0}],'FLAT150',subtotal(100),true).netPaise,0);
assert.equal(evaluateOffers([{...rule,value:10000,minSubtotalPaise:0,maxDiscountPaise:null}],'',subtotal(Number.MAX_SAFE_INTEGER),true).discountPaise,Number.MAX_SAFE_INTEGER);
assert.equal(evaluateOffers([{...codeRule,endAt:'2026-12-17T00:00:00Z'}],'SAVE10',subtotal(200000),true,Date.parse('2026-12-17T00:00:00Z')).status,'expired');
assert.equal(evaluateOffers([{...codeRule,startAt:'2026-12-18T00:00:00Z'}],'SAVE10',subtotal(200000),true,Date.parse('2026-12-17T00:00:00Z')).status,'early');
assert.throws(()=>validateOffers({schemaVersion:1,offers:[rule,rule]}));
assert.throws(()=>validateOffers({schemaVersion:1,offers:[{...rule,value:10001}]}));
assert.throws(()=>validateOffers({schemaVersion:1,offers:[{...rule,minSubtotalPaise:-1}]}));
assert.throws(()=>validateOffers({schemaVersion:1,offers:[codeRule,{...codeRule,id:'OTHER'}]}));
const fullPriceRow={...verified,amount:200000,rate:200000,qty:1};
const discountedRecord=estimateRecord(first,[fullPriceRow],"pickup",result);
assert.equal(discountedRecord.offer.code,'SAVE10');
assert.equal(discountedRecord.netItemsPaise,180000);
assert.equal(discountedRecord.discountPaise,20000);
assert.throws(()=>validateOffers({schemaVersion:1,offers:[{...rule,startAt:'2026-02-30T00:00:00Z'}]}));
const {createDemoStorage,demoOffers}=await import(
  "data:text/javascript;base64,"+Buffer.from(read("js/offer-demo.js")).toString("base64")
);
const normalStorage=mockStorage();
normalStorage.setItem('list','REAL CART');
normalStorage.setItem(referenceKey,'REAL REFERENCE');
const isolated=createDemoStorage(normalStorage,referenceKey);
assert.equal(isolated.read().length,2);
isolated.write([]);
assert.equal(normalStorage.getItem('list'),'REAL CART');
assert.equal(normalStorage.getItem(referenceKey),'REAL REFERENCE');
assert.equal(validateOffers(demoOffers).length,3);
assert.match(bill,/ग्राहक का विवरण','Billed to/);
assert.doesNotMatch(bill,/दुकान से लेंगे/);
assert.match(bill,/if\(demo\|\|staging\|\|!requireRegistered\(\)\)return/);
assert.match(bill,/WhatsApp पर ऑर्डर भेजें/);
assert.doesNotMatch(bill,/data-register(?:[\s=>])/);
assert.doesNotMatch(bill,/data-revise(?:[\s=>])/);
assert.match(bill,/if\(revisionNeeded\(\)&&!await reviseReference\(b\)\)return/);
assert.match(bill,/if\(!shopOrder&&!acknowledged&&registration\?\.conflict&&canIssue\(\)\)/);
assert.match(bill,/finally\{orderInFlight=false;\}/);
assert.match(bill,/function canExport\(\)\{return canIssue\(\)&&!revisionNeeded\(\)&&\(!\(staff.active\|\|staffRecovery\(\)\)\|\|registered\(\)\);\}/);
assert.match(bill,/if\(demo\|\|staging\)\{/);
assert.match(read("js/bill-pdf.js"),/b\.discountValue/);
console.log("Offer rules, exact discounts, caps, expiry, no stacking, invalid config and demo isolation passed.");

// Production register is intentionally reachable only from the live checkout UI.
const config=await import("data:text/javascript;base64,"+Buffer.from(read("js/register-config.js")).toString("base64"));
assert.match(config.REGISTER_ENDPOINT,/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/);
assert.equal(config.isProductionRegisterPage(new URL("https://amitbhai-2152.github.io/Vishwakarma-Enterprises/cart.html")),true);
assert.equal(config.isProductionRegisterPage(new URL("https://amitbhai-2152.github.io/Vishwakarma-Enterprises/cart.html?x=1")),true);
for(const url of ["https://raw.githack.com/Amitbhai-2152/Vishwakarma-Enterprises/preview/cart.html","https://rawcdn.githack.com/Amitbhai-2152/Vishwakarma-Enterprises/abc/cart.html","http://localhost:8361/cart.html","https://example.com/Vishwakarma-Enterprises/cart.html","https://amitbhai-2152.github.io/other/cart.html"]){assert.equal(config.isProductionRegisterPage(new URL(url)),false,url);}
assert.match(bill,/const staging=!demo&&!isProductionRegisterPage\(location\)/);
assert.match(bill,/const registryEnabled=registerDemo\|\|!demo&&!staging&&REGISTER_ENDPOINT/);
assert.match(bill,/if\s*\(staging\)\{notice\(t\(/);
console.log("Production-only checkout, preview isolation and demo configuration passed.");

// Register backend is generated from the same catalogue and price models.
await import('./register-smoke.mjs');

// Discovery metadata stays separate from price eligibility and the deployed register model.
const {validateOfferDisplay,publicCouponRules}=await import("data:text/javascript;base64,"+Buffer.from(read("js/offer-visibility.js")).toString("base64"));
const discoveryTime=Date.parse("2026-12-17T12:00:00.000Z");
const visibleCoupon={id:"PUBLIC10",mode:"code",code:"PUBLIC10",kind:"percent",value:1000,active:true,minSubtotalPaise:0,maxDiscountPaise:null,startAt:null,endAt:null,visibility:"public"};
const hiddenCoupon={...visibleCoupon,id:"HIDDEN10",code:"HIDDEN10",visibility:"unlisted"};
const {visibility:omit,...legacyCoupon}={...visibleCoupon,id:"LEGACY10",code:"LEGACY10"};
const discoveryDoc={schemaVersion:1,offers:[visibleCoupon,hiddenCoupon,legacyCoupon,{...visibleCoupon,id:"OFF10",code:"OFF10",active:false},{...visibleCoupon,id:"LATER10",code:"LATER10",startAt:"2026-12-18T00:00:00.000Z"},{...visibleCoupon,id:"PAST10",code:"PAST10",endAt:"2026-12-17T12:00:00.000Z"}]};
const displayRules=validateOfferDisplay(discoveryDoc,validateOffers);
assert.deepEqual(publicCouponRules(displayRules,discoveryTime).map(x=>x.code),["PUBLIC10"]);
assert.equal(displayRules.find(x=>x.code==="LEGACY10").visibility,"unlisted");
for(const visibility of ["public","unlisted"]){const config={schemaVersion:1,offers:[{...visibleCoupon,visibility}]};assert.deepEqual(evaluateOffers(validateOfferDisplay(config,validateOffers),"PUBLIC10",{subtotalPaise:10000},true,discoveryTime),evaluateOffers(validateOffers(config),"PUBLIC10",{subtotalPaise:10000},true,discoveryTime));}
assert.equal(evaluateOffers(displayRules,"HIDDEN10",{subtotalPaise:10000},true,discoveryTime).discountPaise,1000);
assert.throws(()=>validateOfferDisplay({schemaVersion:1,offers:[{...visibleCoupon,visibility:"secret"}]},validateOffers));
assert.throws(()=>validateOfferDisplay({schemaVersion:1,offers:[{...visibleCoupon,mode:"automatic",code:null}]},validateOffers));
assert.match(bill,/publicCouponRules\(rules\)/);
assert.doesNotMatch(bill,/data-demo-code/);
console.log("Public coupon discovery, legacy defaults, schedule and unchanged registration pricing passed.");

// Also run the PWA safety contracts on every public catalogue PR and main push.
await import('./pwa-safety.mjs');
await import('./pwa-install.mjs');
await import('./catalogue-controls.mjs');
await import('./store-controls.mjs');

await import('./delivery-contact.mjs');

await import('./delivery-pricing.mjs');

await import("./tracking-checkout-timeout.mjs");

