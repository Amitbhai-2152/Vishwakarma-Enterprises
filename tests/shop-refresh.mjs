import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const model=await import('data:text/javascript;base64,'+Buffer.from(read('js/shop-catalogue-model.js')).toString('base64'));
const {matches,summarize,groupProducts,sortGroups}=model;
const item=(id,familyId,brand,prices,unit='piece',mrpMode='inquire')=>({id,familyId,brand,unit,mrpMode,name:{hi:'UPVC एल्बो',en:'UPVC elbow'},sizes:prices.map((mrp,i)=>({name:[ '25 mm','32 mm','40 mm'][i],mrp})),mrp:0});
const a=item('P001','F001','Prince',[20,0]),b=item('P002','F001','Astral',[35,80]),c=item('P003','','Other',[0]),d=item('P004','','Brand',[5,5]);
assert(matches(a,'elbo 25mm Prince'));assert(matches(a,'एल्बो २५ mm'));assert(matches(a,'P001'));assert(!matches(a,'P002'));
assert.deepEqual(summarize([a,b]),{min:20,max:80,unknown:true,mixed:false,unit:'piece'});
assert.equal(summarize([c]).min,0);assert.equal(summarize([d]).max,5);assert.equal(summarize([a,{...b,unit:'meter'}]).mixed,true);
assert.equal(summarize([{...a,mrpMode:'hide'}]).unknown,false);
assert.equal(groupProducts([a,b,c,d]).length,3);
assert.deepEqual(sortGroups(groupProducts([a,b,c,d]),'asc','hi').map(g=>g[0].id),['P004','P001','P003']);
assert.deepEqual(sortGroups(groupProducts([a,b,c,d]),'desc','hi').map(g=>g[0].id),['P001','P004','P003']);
const listing=read('products.html'),detail=read('product.html'),script=read('js/product.js'),quantity=read('js/shop-quantity.js'),css=read('css/shop-refresh.css');
for(const page of [listing,detail]){assert(page.includes('js/test-safety.js'));assert(page.includes('noindex,nofollow'));assert(page.includes('css/shop-refresh.css'));assert(page.includes('js/slip.js?v=phase11a4'))}
assert(listing.includes('js/shop-catalogue.js'));assert(!listing.includes('js/products.js'));
assert(listing.indexOf('id="searchInput"')<listing.indexOf('shop-hero-photo'));
assert(detail.includes('js/shop-quantity.js'));assert(!detail.includes('js/quantity-control.js'));
assert(script.includes('shop-detail-sections'));assert(script.includes('text.information'));assert(script.includes('text.specifications'));assert(!script.includes('<details'));
assert(!/fetch\(|XMLHttpRequest|wa\.me|script\.google\.com|customerMobile|customerAddress/.test(quantity));
assert(quantity.includes('window.veSlip?.mount'));assert(quantity.includes('maxOrderQuantity'));assert(quantity.includes('#test-contact-disabled'));
assert(css.includes('prefers-reduced-motion:reduce'));assert(css.includes('repeat(2,minmax(0,1fr))'));
console.log('PASS: bilingual search, size/ID matching, grouping, MRP ranges and missing prices, sorting, open details, TEST contact isolation and responsive motion contracts.');

// Phase 20A.2: verify actual specification renderer, including absence of the entire panel.
const ctx=vm.createContext({document:{addEventListener(){}}});
vm.runInContext(script,ctx);
const panel=ctx.renderSpecificationPanel;
for(const empty of [undefined,null,{},[],{rows:[]},{hi:{},en:{}},{rows:[{hi:{label:' ',value:' '}}]},{hi:{Material:null,Other:' '}}]){
  assert.equal(panel(empty,'hi','तकनीकी विवरण'),'');
}
const complete=panel({rows:[{hi:{label:'सामग्री',value:'UPVC'},en:{label:'Material',value:'UPVC'}}]},'hi','तकनीकी विवरण');
assert(complete.includes('तकनीकी विवरण'));assert(complete.includes('<dt>सामग्री</dt><dd>UPVC</dd>'));
assert(panel({rows:[{en:{label:'Material',value:'UPVC'}}]},'hi','तकनीकी विवरण').includes('UPVC'));
assert(panel({hi:{},en:{Pressure:0}},'hi','तकनीकी विवरण').includes('<dd>0</dd>'));
assert(panel({en:{'<b>':'<script>'}},'en','Technical Specifications').includes('&lt;script&gt;'));
assert(!panel({en:{'<b>':'<script>'}},'en','Technical Specifications').includes('<script>'));
const layout=script.slice(script.indexOf('target.innerHTML=',script.indexOf('const informationMarkup')));
const marker=String.fromCharCode(36);
assert(layout.indexOf(marker+'{informationMarkup}')<layout.indexOf('class="product-detail-mrp"'));
assert(layout.indexOf('class="product-detail-mrp"')<layout.indexOf('id="product-enquiry"'));
assert(layout.indexOf('id="product-enquiry"')<layout.indexOf(marker+'{specificationMarkup}'));
assert(quantity.includes('enquiry.before(form)'));assert(quantity.includes('window.veSlip?.mount(card,product)'));
assert(!script.includes('noSpecs'));
assert(css.includes('@keyframes shop-image-enter'));assert(detail.includes('js/product.js?v=20a2'));
assert(listing.includes('shop-refresh.css?v=20a2'));assert(detail.includes('shop-refresh.css?v=20a2'));
console.log('PASS: information before purchase controls; omit empty technical section; preserve bilingual, legacy, zero-value and escaped specifications; revised palette and reduced-motion support.');
