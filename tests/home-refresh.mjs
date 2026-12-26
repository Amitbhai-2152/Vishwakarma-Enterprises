import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('index.html'),css=read('css/home-refresh.css'),scripts=read('js/products.js');
const mapAnchor=html.match(/<a data-i18n="homeMap" href="([^"]+)" target="_blank" rel="noopener noreferrer"/);
assert(mapAnchor,'homepage map opens safely in a separate tab');
const mapUrl=new URL(mapAnchor[1].replaceAll('&amp;','&'));
assert.equal(mapUrl.origin,'https://www.google.com');
assert.equal(mapUrl.pathname,'/maps/search/');
assert.equal(mapUrl.searchParams.get('api'),'1');
assert.equal(mapUrl.searchParams.get('query'),'Vishwakarma Enterprises, Kajpa, Rafiganj, Aurangabad, Bihar 824122, India');
assert(!html.includes('maps.app.goo.gl'),'avoid the short-link domain that timed out');
assert(!html.includes('query=Shiv%20Temple'),'homepage map must search the business rather than a landmark');
assert.match(html,/images\/shop1\.jpeg/);assert.match(html,/fetchpriority="high"/);
assert.match(html,/action="products\.html" method="get"/);assert.match(html,/name="q"/);
assert(!html.includes('1000+'));assert(!html.includes('98%'));assert(!html.includes('home-popular.js'));assert(!html.includes('ve-intro-overlay'));
assert.match(html,/ve-home-offers[^>]*hidden/);assert.match(html,/ve-bottom-nav/);assert(!html.includes("js/test-safety.js"));assert(!html.includes("test-contact-disabled"));assert.match(html,/rel="manifest"/);assert.match(html,/id="ve-push-settings"/);assert.match(html,/href="user-guide.html" data-i18n="homeGuide"/);
assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/#ve-view\{bottom:calc\(74px/);
const elements=new Map();
class El{constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.value='';this.hidden=false;}append(...args){this.children.push(...args)}replaceChildren(){this.children=[]}addEventListener(){}set innerHTML(s){this.html=s}get innerHTML(){return this.html||''}}
for(const id of ['ve-home-refresh','ve-home-categories','ve-home-brands','ve-home-brand-list','featured-products'])elements.set(id,new El('div'));
const document={documentElement:{lang:'hi'},getElementById:id=>elements.get(id)||null,createElement:t=>new El(t),addEventListener(){},querySelector:()=>null};
const ctx=vm.createContext({document,URL,URLSearchParams,location:{search:'',origin:'https://vishwakarma-enterprises.navodaya2152.workers.dev'},console});
vm.runInContext(scripts,ctx);
const source=[{id:'P1',category:'plumbing',image:'images/pipe.jpg',brand:'Actual brand',name:{hi:'पाइप',en:'Pipe'},featured:true,availability:'confirm',sizes:[]},{id:'P2',category:'water',image:'javascript:alert(1)',brand:'<img onerror=alert(1)>',name:{hi:'टंकी',en:'Tank'},sizes:[]}];
ctx.sample=source;
vm.runInContext('productData=sample;catalogueLoading=false;renderHomeDiscovery()',ctx);
const cat=elements.get('ve-home-categories').children;
assert.equal(cat.length,2);assert.equal(cat[0].href,'products.html?category=plumbing');assert.equal(cat[0].children[0].src,'images/pipe.jpg');assert.equal(cat[1].children.length,1);
assert.equal(elements.get('ve-home-brand-list').children[0].tag,'span');
assert(elements.get('ve-home-brand-list').children.some(el=>el.textContent===source[1].brand));
document.documentElement.lang='en';vm.runInContext('renderHomeDiscovery()',ctx);assert.equal(elements.get('ve-home-categories').children[0].children.at(-1).textContent,'Plumbing Pipes & Fittings');
vm.runInContext('productData=[];catalogueLoadFailed=true;renderHomeDiscovery()',ctx);assert(elements.get('ve-home-brands').hidden);
assert.match(scripts,/categoryIds\.includes\(query\.get\("category"\)\)/);assert.match(scripts,/query\.get\("q"\)\.trim\(\)\.slice\(0,120\)/);
assert.match(read('js/app.js'),/!document\.getElementById\("ve-home-refresh"\)/);
const {validateOffers}=await import('../js/offer-model.js');
const {validateOfferDisplay,publicCouponRules}=await import('../js/offer-visibility.js');
const rule={id:'A',mode:'code',code:'PUBLIC',kind:'percent',value:500,active:true,minSubtotalPaise:0,maxDiscountPaise:null,startAt:null,endAt:null,visibility:'public'};
const offers=[rule,{...rule,id:'B',code:'HIDDEN',visibility:'unlisted'},{...rule,id:'C',code:'EXPIRED',endAt:'2020-01-01T00:00:00Z'},{...rule,id:'D',code:'INACTIVE',active:false}];
assert.deepEqual(publicCouponRules(validateOfferDisplay({schemaVersion:1,offers},validateOffers)).map(r=>r.code),['PUBLIC']);
const offerSource=read('js/home-offers.js');
assert.match(offerSource,/if\(!c\.offers\|\|!c\.orders\)return/);
assert(!offerSource.includes('test-environment'));
assert(offerSource.includes("new URL('../data/offers.json',import.meta.url)"));
assert(!html.includes('noindex,nofollow'));
assert.match(html,/href="tel:9006073802"/);
assert.match(html,/href="https:\/\/wa.me\/918709820193"/);
assert.match(html,/js\/notifications\.js\?v=phase17c1/);
assert.match(css,/\.ve-home\.ve-has-slip \.ve-push-settings\[data-popup="true"\]/);
assert.match(css,/\.ve-home section,\.ve-home \.floating-whatsapp,\.ve-home \.floating-call\{animation:none\}/);
ctx.sample=Array.from({length:12},(_,i)=>({id:'P'+i,category:'plumbing',name:{hi:'पाइप',en:'Pipe'},image:'images/pipe.jpg',featured:true,brand:'Brand',sizes:[]}));
vm.runInContext('productData=sample;renderFeatured()',ctx);
assert.equal((elements.get('featured-products').innerHTML.match(/<article class="product-card"/g)||[]).length,4,'home limits featured cards to four');

// Representative images are picked by verified live IDs, not catalogue ordering.
const candidates=[
 {id:"P162",category:"plumbing",image:"images/union.jpg",status:"active"},
 {id:"P020",category:"plumbing",image:"images/pipe-preferred.jpg",status:"active"},
 {id:"P019",category:"plumbing",image:"images/pipe-alternate.jpg",status:"active"},
 {id:"P029",category:"plumbing",image:"javascript:alert(1)",status:"active"},
 {id:"P003",category:"plumbing",image:"images/hidden.jpg",status:"hidden"},
 {id:"P001",category:"water",image:"images/wrong.jpg",status:"active",featured:true},
 {id:"P004",category:"plumbing",image:"images/unavailable.jpg",status:"active",availability:"unavailable"},
 {id:"P005",category:"plumbing",image:"images/pipe-preferred.jpg",status:"active"}
];
ctx.candidates=candidates;
assert.deepEqual(Array.from(vm.runInContext('categoryPhotoCandidates("plumbing",candidates)',ctx)),["images/pipe-preferred.jpg","images/pipe-alternate.jpg","images/union.jpg"]);
assert.deepEqual(Array.from(vm.runInContext('categoryPhotoCandidates("plumbing",candidates.filter(p=>p.id!=="P020"))',ctx)),["images/pipe-alternate.jpg","images/union.jpg","images/pipe-preferred.jpg"]);
assert.equal(vm.runInContext('categoryPhotoCandidates("plumbing",candidates.filter(p=>p.status==="hidden")).length',ctx),0);
const photoEvents={};
const photoNode={addEventListener(k,fn){photoEvents[k]=fn;},remove(){this.removed=true;}};
const photoCard={append(img){this.img=img;}};
ctx.photoCard=photoCard;
document.createElement=()=>photoNode;
vm.runInContext('appendCategoryPhoto(photoCard,categoryPhotoCandidates("plumbing",candidates))',ctx);
assert.equal(photoCard.img.src,"images/pipe-preferred.jpg");
photoEvents.error();assert.equal(photoCard.img.src,"images/pipe-alternate.jpg");
photoEvents.error();assert.equal(photoCard.img.src,"images/union.jpg");
photoEvents.error();assert.equal(photoCard.img.removed,true);
document.createElement=t=>new El(t);
assert.match(css,/ve-orbit-light/);assert.match(css,/ve-photo-shine/);assert.match(css,/--ve-stagger/);
console.log('PASS: curated category selection, bounded image fallback, real shop photo, search/category entry, live-only discovery, bilingual labels, unsafe image rejection, literal brand text, failed catalogue, public coupon visibility, light homepage, mobile navigation and PRODUCTION integration guards.');
