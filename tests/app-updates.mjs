import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=path=>fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');
const source=read('js/app-updates.js');
const release=JSON.parse(read('app-release.json')).version;
const other='2026.12.23-test-next.1';
const ids=['ve-release-info','ve-release-version','ve-release-refresh','ve-release-status','ve-release-notice','ve-release-title','ve-release-message','ve-release-apply','ve-release-dismiss'];
for(const page of ['index.html','products.html']){
 const html=read(page);
 assert.equal([...html.matchAll(/<script defer src="js\/app-updates\.js\?[^"]+" data-release="([^"]+)"><\/script>/g)].length,1);
 assert(html.includes('data-release="'+release+'"'));
 for(const id of ids)assert.equal(html.split('id="'+id+'"').length,2);
}
for(const page of ['cart.html','track.html','product.html','complaint.html','offline.html','terms.html','privacy.html','delivery.html','returns.html']){
 assert(!read(page).includes('app-updates.js'));
}
assert(!/\b(?:localStorage|sessionStorage|caches|indexedDB)\b/.test(source),'updater must not touch customer data or cache storage');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function simulate({base='https://vishwakarma-enterprises-test.netlify.app/',page='',online=true,secure=true,server=release,lang='hi',visible=true,broken=false,missing=false}={}){
 const nodes=Object.fromEntries(ids.map(id=>[id,{hidden:true,disabled:false,events:{},textContent:'',addEventListener(n,fn){this.events[n]=fn},focus(){this.focused=true}}]));
 const windowEvents={},documentEvents={},requests=[],navigations=[],timers=new Map();
 let now=100000,timerId=0,mutate,reply=server,fail=broken,wait=null;
 const location={replace(url){navigations.push(url)}};
 const setPage=path=>{const u=new URL(path,base); Object.assign(location,{href:u.href,origin:u.origin,pathname:u.pathname});};
 setPage(page);
 const document={currentScript:{src:new URL('js/app-updates.js?v=phase13d1',base).href,dataset:{release}},documentElement:{lang},visibilityState:visible?'visible':'hidden',getElementById:id=>missing&&id===ids[0]?null:nodes[id],addEventListener(n,fn){documentEvents[n]=fn}};
 const navigator={onLine:online};
 const window={isSecureContext:secure,addEventListener(n,fn){windowEvents[n]=fn}};
 const context={window,document,navigator,location,URL,AbortController,Date:{now:()=>now},MutationObserver:class{constructor(fn){mutate=fn}observe(){}},setTimeout(fn){timers.set(++timerId,fn);return timerId},clearTimeout(id){timers.delete(id)},fetch:async(url,opts)=>{
   requests.push([url.href,opts]);if(wait)await wait;if(fail)throw Error('offline');return {ok:reply!==null,json:async()=>({version:reply})};
 }};
 vm.runInNewContext(source,context);
 return {nodes,windowEvents,documentEvents,requests,navigations,document,navigator,location,timers,setPage,advance:n=>now+=n,language:v=>{document.documentElement.lang=v;mutate()},reply:v=>reply=v,fail:v=>fail=v,hold:p=>wait=p,
 poke:async()=>{await windowEvents.focus?.();await settle()},click:async(id)=>{await nodes[id].events.click?.();await settle()}};
}
const info='ve-release-info',notice='ve-release-notice',button='ve-release-refresh',apply='ve-release-apply',status='ve-release-status',dismiss='ve-release-dismiss';
const x=simulate();await settle();
assert.equal(x.requests.length,1);assert(!x.nodes[info].hidden);assert(x.nodes[notice].hidden);assert(x.nodes['ve-release-version'].textContent.includes(release));
assert.equal(new URL(x.requests[0][0]).pathname,'/app-release.json');assert.equal(x.requests[0][1].cache,'no-store');assert.equal(x.requests[0][1].redirect,'error');
assert.equal(x.timers.size,0);assert.equal(x.navigations.length,0);
x.reply(other);await x.poke();assert.equal(x.requests.length,1,'throttle resume events');
x.advance(30001);await x.poke();assert(!x.nodes[notice].hidden);assert.equal(x.navigations.length,0,'new version never triggers reload');
x.language('en');assert.equal(x.nodes[apply].textContent,'Update now');assert.equal(x.nodes['ve-release-title'].textContent,'New update available');
await x.click(dismiss);assert(x.nodes[notice].hidden);assert(x.nodes[status].textContent.includes('release'));
await x.click(button);assert.equal(x.navigations.length,1);
const dest=new URL(x.navigations[0]);assert.equal(dest.pathname,'/');assert(dest.searchParams.has('ve_refresh'));
assert(x.nodes[button].disabled,'disable repeated update clicks');
for(const page of ['cart.html','track.html','product.html','complaint.html','https://outside.example/','/unknown/']){
 const a=simulate({page,server:other});await settle();assert.equal(a.requests.length,0);assert.equal(a.navigations.length,0);assert(a.nodes[info].hidden);assert.equal(a.nodes[apply].events.click,undefined);
}
for(const base of ['https://vishwakarma-enterprises-test.netlify.app/']){
 const a=simulate({base,page:'products.html?category=pipe#list',server:other});await settle();
 assert(!a.nodes[notice].hidden);assert.equal(new URL(a.requests[0][0]).href.split('?')[0],base+'app-release.json');
 await a.click(apply);const d=new URL(a.navigations[0]);assert.equal(d.href.split('?')[0],base+'products.html');assert.equal(d.searchParams.get('category'),'pipe');assert.equal(d.hash,'#list');assert(d.searchParams.has('ve_refresh'));
}
for(const base of ['https://amitbhai-2152.github.io/Vishwakarma-Enterprises/','https://vishwakarma-enterprises.navodaya2152.workers.dev/','https://deploy-preview-1--vishwakarma-enterprises-test.netlify.app/','https://test.example/']){
 const rejected=simulate({base,server:other});await settle();assert.equal(rejected.requests.length,0);assert(rejected.nodes[info].hidden);
}
const clean=simulate({page:'products',server:other});await settle();assert.equal(clean.requests.length,1);assert(!clean.nodes[notice].hidden);
const prodRelease=simulate({server:'2026.12.22-16a.1'});await settle();assert(prodRelease.nodes[notice].hidden);
const y=simulate({online:false,server:other});await settle();assert.equal(y.requests.length,0);assert(y.nodes[button].disabled);await y.click(button);assert.equal(y.navigations.length,0);
y.navigator.onLine=true;y.windowEvents.online();await settle();assert(!y.nodes[notice].hidden);y.navigator.onLine=false;y.windowEvents.offline();assert(y.nodes[notice].hidden);assert(y.nodes[button].disabled);
const hidden=simulate({visible:false,server:other});await settle();assert.equal(hidden.requests.length,0);hidden.document.visibilityState='visible';hidden.documentEvents.visibilitychange();await settle();assert(!hidden.nodes[notice].hidden);
for(const options of [{secure:false},{missing:true}]){
 const a=simulate(options);await settle();assert.equal(a.requests.length,0);
}
for(const options of [{server:'<script>bad</script>'},{server:null},{broken:true}]){
 const a=simulate(options);await settle();assert(a.nodes[notice].hidden);await a.click(button);assert.equal(a.navigations.length,0);assert(!a.nodes[button].disabled);assert(a.nodes[status].textContent.length>0);
}
const late=simulate({server:other});await settle();late.setPage('cart.html');await late.click(apply);assert.equal(late.navigations.length,0);
const asyncRace=simulate({server:other});await settle();let resolve;asyncRace.hold(new Promise(r=>{resolve=r}));const action=asyncRace.nodes[apply].events.click();await settle();asyncRace.setPage('track.html');resolve();await action;assert.equal(asyncRace.navigations.length,0);
const rollback=simulate({server:'2026.12.21-test-old.1'});await settle();assert(!rollback.nodes[notice].hidden,'different release also detects rollback');
console.log('PASS: scope, version markers, online resume, throttling, bilingual notice, explicit refresh, preserved URL, network failure, rollback, safe paths and no storage operations.');
