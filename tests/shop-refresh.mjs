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
const listing=read('products.html'),detail=read('product.html'),script=read('js/product.js'),quantity=read('js/quantity-control.js'),css=read('css/shop-refresh.css');
for(const page of [listing,detail]){assert(!page.includes('js/test-safety.js'));assert(page.includes('manifest.json'));assert(page.includes('css/shop-refresh.css'));assert(page.includes('js/slip.js?v=phase11a4'))}
assert(listing.includes('js/shop-catalogue.js'));assert(!listing.includes('js/products.js'));
assert(listing.indexOf('id="searchInput"')<listing.indexOf('shop-hero-photo'));
assert(detail.includes('js/quantity-control.js'));assert(detail.includes('noindex,nofollow'));assert(!listing.includes('noindex,nofollow'));
assert(script.includes('shop-detail-sections'));assert(script.includes('text.information'));assert(script.includes('text.specifications'));assert(!script.includes('<details'));
assert(quantity.includes('if(!liveEnquiry())return;'));assert(quantity.includes('if(liveEnquiry())'));
assert(quantity.includes('window.veSlip?.mount'));assert(quantity.includes('maxOrderQuantity'));assert(quantity.includes('#review-contact-disabled'));
assert(css.includes('prefers-reduced-motion:reduce'));assert(css.includes('repeat(2,minmax(0,1fr))'));
console.log('PASS: bilingual search, size/ID matching, grouping, MRP ranges and missing prices, sorting, open details, preview contact isolation and responsive motion contracts.');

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
assert(css.includes('@keyframes shop-image-enter'));assert(detail.includes('js/product.js?v=20b1'));
assert(listing.includes('shop-refresh.css?v=31a1'));assert(detail.includes('shop-refresh.css?v=20b1'));
console.log('PASS: information before purchase controls; omit empty technical section; preserve bilingual, legacy, zero-value and escaped specifications; revised palette and reduced-motion support.');

// Exercise actual quantity + unchanged slip event handlers without any real network or storage.
const handlers={}, storage=new Map();
class Node {
 constructor(tag='div'){this.tag=tag;this.dataset={};this.children=[];this.listeners={};this.attrs={};this.value='';this.disabled=false;this.isConnected=true;this.validity={valid:true};const classes=new Set();this.classList={contains:s=>classes.has(s),add:s=>classes.add(s),remove:s=>classes.delete(s),toggle:(s,on)=>on?classes.add(s):classes.delete(s)};}
 set innerHTML(s){if(s.includes('quantity-stepper')){this.parts=Object.fromEntries(['.quantity-label','.quantity-minus','input','.quantity-plus','.quantity-unit'].map(k=>[k,new Node()]));}}
 querySelector(s){return this.parts?.[s]||null}
 setAttribute(k,v){this.attrs[k]=String(v)}
 removeAttribute(k){delete this.attrs[k]}
 addEventListener(k,fn){this.listeners[k]=fn}
 append(...nodes){this.children.push(...nodes);for(const n of nodes)if(n.id) ids[n.id]=n}
 appendChild(n){this.append(n);return n}
 before(n){if(n.id)ids[n.id]=n}
 reportValidity(){return this.validity.valid}
 focus(){}
 remove(){}
}
const ids={},card=new Node(),size=new Node(),mrp=new Node(),enquiry=new Node('a'),opts=new Node();let selected=false;
mrp.parts={span:new Node(),strong:new Node()};
enquiry.id='product-enquiry';ids[enquiry.id]=enquiry;size.dataset.sizeIndex='0';
opts.insertAdjacentElement=(_where,n)=>{card.parts['.quantity-control']=n};
card.parts={'.size-options':opts,'.product-detail-mrp':mrp,'#product-enquiry':enquiry};
card.querySelector=s=>s==='.quantity-input'?card.parts['.quantity-control']?.parts.input:s==='.size-option.active'?(selected?size:null):s==='.size-option'?size:s.startsWith('#')?(ids[s.slice(1)]||null):card.parts[s]||null;
const doc={documentElement:{lang:'hi'},body:new Node(),head:new Node(),createElement:t=>new Node(t),getElementById:id=>ids[id]||null,querySelector:s=>s==='.product-info-card'?card:s==='.quantity-input'?card.parts['.quantity-control']?.parts.input:null,querySelectorAll:()=>[],addEventListener:(n,f)=>(handlers[n]??=[]).push(f)};
const loc={origin:'https://preview.example',pathname:'/product.html'};
const mockContext=vm.createContext({document:doc,location:loc,window:{addEventListener(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},setTimeout:()=>0,FormData:class{get(){return ''}}});
vm.runInContext(read('js/slip.js'),mockContext);
vm.runInContext(quantity,mockContext);
const fixture={id:'P001',brand:'Prince',name:{hi:'एल्बो',en:'Elbow'},unit:'piece',sizes:[{name:'25 mm',mrp:19.99},{name:'32 mm',mrp:0}],mrpMode:'disable',maxOrderQuantity:3,availability:'available'};
const dispatch=(name,product)=>handlers[name]?.forEach(f=>f({detail:{product}}));
dispatch('productLoaded',fixture);
const control=card.parts['.quantity-control'],field=control.parts.input,plus=control.parts['.quantity-plus'],minus=control.parts['.quantity-minus'],total=control.parts['.quantity-unit'];
assert.equal(field.max,3);assert.equal(field.value,1);assert.equal(ids['customer-enquiry-form'].hidden,true);assert.equal(enquiry.href,'#review-contact-disabled');
let prevented=false;enquiry.listeners.click({preventDefault(){prevented=true}});assert(prevented);
selected=true;dispatch('productVariantChanged',fixture);plus.listeners.click();plus.listeners.click();plus.listeners.click();
assert.equal(field.value,3);assert(plus.disabled);assert(total.textContent.includes('59.97'));
minus.listeners.click();assert.equal(field.value,2);assert(!plus.disabled);
ids['ve-add'].onclick();const list=JSON.parse(storage.get('ve-shopping-list-v1'));assert.equal(list[0].id,'P001');assert.equal(list[0].qty,2);assert.equal(list[0].price,19.99);assert.equal(list[0].size,'25 mm');
size.dataset.sizeIndex='1';dispatch('productVariantChanged',fixture);assert(ids['ve-add'].disabled);
size.dataset.sizeIndex='0';dispatch('productVariantChanged',fixture);assert(!ids['ve-add'].disabled);
console.log('PASS: mocked quantity cap, exact total, size change, unavailable MRP and actual local slip add, disabled preview enquiry.');

// The existing live enquiry path is explicitly limited to the two deployed storefront URLs.
const gateCode=quantity.slice(quantity.indexOf('const liveEnquiry='),quantity.indexOf(' function render(next)'));
const gate=vm.createContext({location:{}});
vm.runInContext(gateCode,gate);
for(const [url,expected] of [
 ['https://vishwakarma-enterprises.navodaya2152.workers.dev/product.html?id=P001',true],
 ['https://amitbhai-2152.github.io/Vishwakarma-Enterprises/product.html',true],
 ['https://preview-vishwakarma-enterprises.navodaya2152.workers.dev/product.html',false],
 ['https://deploy-preview-50--vishwakarma-enterprises-test.netlify.app/product.html',false],
 ['https://vishwakarma-enterprises.navodaya2152.workers.dev/cart.html',false]
]){gate.location=new URL(url);assert.equal(vm.runInContext('liveEnquiry()',gate),expected)}
console.log('PASS: live enquiry origin and path checks (no enquiry submitted).');
