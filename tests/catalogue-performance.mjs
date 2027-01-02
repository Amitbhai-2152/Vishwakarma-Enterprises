import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as model from '../js/shop-catalogue-model.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const products=Array.from({length:120},(_,i)=>({id:'P'+String(i+1).padStart(3,'0'),brand:i%2?'Prince':'Astral',category:i<60?'plumbing':'bathroom',name:{hi:'पाइप '+i,en:'Pipe '+i},description:{hi:'फिटिंग',en:'Hardware fittings'},sizes:[{name:'25 mm',mrp:i+1}],unit:'piece',image:'images/product-placeholder.svg',availability:'available'}));
const calls={index:0,tokens:0,sort:0,fetch:0,created:0,removed:0};
function makeCard(markup){
 let focused=false;
 return {markup,querySelector:()=>({focus:()=>{focused=true}}),get focused(){return focused}};
}
class Element {
 constructor(id){this.id=id;this.children=[];this.value='';this.hidden=false;this.events={};this.dataset={};this.attrs={};this.textContent='';this.html='';}
 set innerHTML(markup){this.html=markup;if(this.id==='products-grid'){calls.removed+=this.children.length;this.children=[...markup.matchAll(/<article [\s\S]*?<\/article>/g)].map(m=>makeCard(m[0]));calls.created+=this.children.length;}}
 get innerHTML(){return this.html}
 insertAdjacentHTML(position,markup){assert.equal(position,'beforeend');const cards=[...markup.matchAll(/<article [\s\S]*?<\/article>/g)].map(m=>makeCard(m[0]));this.children.push(...cards);calls.created+=cards.length;}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(name,fn,capture){this.events[name]={fn,capture}}
 focus(){}
}
const ids=Object.fromEntries(['searchInput','categoryFilter','brandFilter','shopSort','shop-categories','products-grid','shop-count','shop-more','shop-retry','shop-reset'].map(id=>[id,new Element(id)]));
const handlers={},timers=new Map();let clock=0;
const doc={readyState:'loading',documentElement:{lang:'hi'},getElementById:id=>ids[id],querySelectorAll:()=>[],addEventListener:(name,fn)=>handlers[name]=fn};
const sandbox=vm.createContext({document:doc,location:{href:'https://preview.invalid/products.html',search:''},history:{state:null,replaceState(){}},URL,URLSearchParams,Map,Set,
 setTimeout:fn=>{timers.set(++clock,fn);return clock},clearTimeout:id=>timers.delete(id),
 getProducts:async()=>{calls.fetch++;return products},
 searchTokens:q=>{calls.tokens++;return model.searchTokens(q)},productSearchText:(...args)=>{calls.index++;return model.productSearchText(...args)},matchesSearchText:model.matchesSearchText,
 summarize:model.summarize,groupProducts:model.groupProducts,sortGroups:(...args)=>{calls.sort++;return model.sortGroups(...args)}
});
vm.runInContext(read('js/shop-catalogue.js').replace(/^import .*;\n/gm,''),sandbox);
handlers.DOMContentLoaded();await new Promise(r=>setImmediate(r));
const grid=ids['products-grid'],fire=(id,name,event={})=>ids[id].events[name].fn(event);
assert.equal(grid.children.length,24);assert.equal(calls.index,120);assert.equal(calls.fetch,1);
assert.equal(grid.children.filter(n=>n.markup.includes('shop-card-enter')).length,8);
const first=grid.children[0],beforeSort=calls.sort,beforeTokens=calls.tokens;
for(let i=0;i<3;i++)fire('shop-more','click');
assert.equal(grid.children.length,96);assert.equal(grid.children[0],first);assert.equal(calls.created,96);assert.equal(calls.removed,0);
assert.equal(calls.sort,beforeSort);assert.equal(calls.tokens,beforeTokens);assert.equal(calls.index,120);
assert(grid.children[24].focused);assert(!grid.children[24].markup.includes('shop-card-enter'));
fire('shop-more','click');assert.equal(grid.children.length,120);assert(ids['shop-more'].hidden);assert.equal(calls.created,120);
ids.searchInput.value='पाइप १';fire('searchInput','input');ids.searchInput.value='Pipe 119';fire('searchInput','input');
assert.equal(timers.size,1);[...timers.values()][0]();timers.clear();
assert.equal(grid.children.length,2);assert(grid.children.some(n=>n.markup.includes('P120')));assert.equal(calls.index,120);assert(!grid.children[0].markup.includes('shop-card-enter'));
fire('shop-reset','click');assert.equal(grid.children.length,24);
fire('shopSort','change',{target:{value:'desc'}});assert.match(grid.children[0].markup,/P120/);
doc.documentElement.lang='en';handlers.languageChanged();assert.match(grid.children[0].markup,/Pipe 119/);assert.equal(calls.index,120);
ids.searchInput.value='Pipe 11';fire('searchInput','input');fire('shop-more','click');assert.equal(timers.size,0);assert.equal(grid.children.length,13);assert(ids['shop-more'].hidden);
const image={tagName:'IMG',src:'https://invalid.example/a',getAttribute(){return this.src}};
assert.equal(grid.events.error.capture,true);fire('products-grid','error',{target:image});assert.equal(image.src,'images/product-placeholder.svg');fire('products-grid','error',{target:image});assert.equal(image.src,'images/product-placeholder.svg');
// Count price reads: one summary per group, even when comparison order varies.
let priceReads=0;
const groups=Array.from({length:70},(_,i)=>[{unit:'piece',sizes:[],get mrp(){priceReads++;return (i*37)%71+1}}]);
const expected=groups.map((g,i)=>({g,p:(i*37)%71+1})).sort((a,b)=>a.p-b.p).map(x=>x.g);
assert.deepEqual(model.sortGroups(groups,'asc','hi'),expected);assert.equal(priceReads,70);
for(const p of products.slice(0,10))for(const q of ['पाइप २५ mm','pipe','Astral','P012','nothing',''])assert.equal(model.matches(p,q),model.matchesSearchText(model.productSearchText(p),model.searchTokens(q)));
assert.match(read('css/shop-refresh.css'),/max-width:700px[^\n]*shop-card-enter:nth-child\(n\+5\)\{animation:none\}/);
console.log('PASS: 120 indexed products; append-only pagination retains card nodes, avoids re-sorting and re-indexing, limits animations; debounced bilingual search, sort, language, pending input, error fallback and price summaries verified.');
