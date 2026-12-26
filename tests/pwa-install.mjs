import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../js/pwa.js',import.meta.url),'utf8');
const importControls='import("./product-repository.js?v=phase11a4")';
assert(source.includes(importControls),'PWA must load the shared versioned settings repository');
// Replace only the module import in the VM harness; exercise the actual async permission gate.
const testSource=source.replace(importControls,'loadControlsModule()');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const attr=['primary','close','instructions','android','ios','desktop','offline','status','test'];
function simulate({home=true,standalone=false,ios=false,footer=true,secure=true,installAllowed=true,settingsFail=false}={}){
  const windowEvents={},docEvents={},listeners={},storage=new Map(),nodes=Object.fromEntries(attr.map(k=>[k,{dataset:{},hidden:k==='instructions',style:{},events:{},setAttribute(k,v){this[k]=v},addEventListener(k,fn){this.events[k]=fn},focus(){this.focused=true}}]));
  const next={focus(){this.focused=true}};
  const card=home?{hidden:true,nextElementSibling:next,querySelector(q){return nodes[q.match(/"([^"]+)"/)[1]]},scrollIntoView(){this.scrolled=true}}:null;
  const foot={append(n){this.link=n}};
  let updates=0,registered,now=100000,mutate;
  const media={matches:standalone,addEventListener(n,fn){listeners[n]=fn}};
  const doc={readyState:'interactive',visibilityState:'visible',documentElement:{lang:'hi'},currentScript:{src:'https://example.test/Vishwakarma-Enterprises/js/pwa.js?v=1'},getElementById:id=>id==='ve-app'?card:null,querySelector:()=>footer?{parentElement:foot}:null,createElement:()=>({style:{},addEventListener(n,f){this[n]=f}}),addEventListener(n,fn){docEvents[n]=fn}};
  const navigator={standalone:ios,onLine:true,serviceWorker:{register:async(url,opts)=>{registered=[url.href,opts];return{update:async()=>{updates++}}}}};
  const window={isSecureContext:secure,addEventListener:(n,fn)=>windowEvents[n]=fn};
  const loc={origin:'https://example.test',hash:''};
  const context={loadControlsModule:async()=>({getStoreControls:async()=>{if(settingsFail)throw Error("offline");return {install:installAllowed};}}),URL,window,document:doc,navigator,location:loc,matchMedia:q=>q.includes('standalone')?media:{matches:false},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},MutationObserver:class{constructor(fn){mutate=fn}observe(){}},Date:{now:()=>now}};
  vm.runInNewContext(testSource,context);
  return {nodes,card,foot,storage,doc,windowEvents,docEvents,next,media,navigator,language:lang=>{doc.documentElement.lang=lang;mutate()},advance:t=>now+=t,updates:()=>updates,registered:()=>registered};
}
let x=simulate();
let prompts=0,prevented=0;
const event={preventDefault(){prevented++},prompt:async()=>prompts++,userChoice:Promise.resolve({outcome:'dismissed'})};
x.windowEvents.beforeinstallprompt(event);
assert.equal(prompts,0); assert.equal(prevented,1);assert(x.card.hidden);
x.docEvents.DOMContentLoaded();
assert(x.card.hidden,"installation stays hidden before verified settings");
await settle();
assert(!x.card.hidden);assert.equal(x.nodes.primary.textContent,'ऐप इंस्टॉल करें');
await x.nodes.primary.events.click();
assert.equal(prompts,1);assert.equal(x.nodes.status.dataset.message,'retry');assert(!x.card.hidden);
await x.nodes.primary.events.click();assert(!x.nodes.instructions.hidden);
x.language('en');assert.equal(x.nodes.primary.textContent,'Add to home screen');assert.match(x.nodes.ios.textContent,/iPhone/);
x.nodes.close.events.click();assert(!x.card.hidden);assert(x.nodes.instructions.hidden);assert(x.nodes.primary.focused);
x.foot.link.click({preventDefault(){}});assert(!x.card.hidden);assert(x.card.scrolled);assert(x.nodes.primary.focused);
x.windowEvents.beforeinstallprompt({...event,userChoice:Promise.resolve({outcome:'accepted'})});
await x.nodes.primary.events.click();assert(x.card.hidden);assert(x.foot.link.hidden);
await Promise.resolve();await Promise.resolve();
assert.equal(x.registered()[0],'https://example.test/Vishwakarma-Enterprises/service-worker.js');
assert.equal(x.registered()[1].updateViaCache,'none');assert.equal(x.registered()[1].scope,'/Vishwakarma-Enterprises/');
const before=x.updates();
await x.windowEvents.focus();assert.equal(x.updates(),before);
x.advance(61000);await x.docEvents.visibilitychange();assert.equal(x.updates(),before+1);
x.advance(61000);x.navigator.onLine=false;await x.windowEvents.focus();assert.equal(x.updates(),before+1);
for(const options of [{standalone:true},{ios:true},{home:false,footer:false}]){
 const y=simulate(options);y.docEvents.DOMContentLoaded(); await settle(); if(y.card)assert(y.card.hidden);
 y.windowEvents.beforeinstallprompt(event);y.windowEvents.appinstalled();
}
for(const options of [{installAllowed:false},{settingsFail:true}]){
 const y=simulate(options);y.docEvents.DOMContentLoaded();await settle();
 y.windowEvents.beforeinstallprompt(event);assert(y.card.hidden);assert(y.foot.link.hidden);
}
const insecure=simulate({secure:false});assert.equal(insecure.windowEvents.beforeinstallprompt,undefined);
for(const name of ['index.html','products.html','product.html','cart.html','track.html']){
 const page=fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
 assert.equal((page.match(/rel="manifest"/g)||[]).length,1);
 assert.equal((page.match(/src="js\/pwa.js\?/g)||[]).length,1);
 assert.equal(page.includes('id="ve-app"'),name==='index.html');
 if(name==='index.html'){assert.match(page, /<div id="ve-app" class="ve-app-entry ve-install-promo ve-wrap" hidden>/); assert(!page.includes('ve-app-card'));assert(page.indexOf('id="categories"')<page.indexOf('id="ve-app"'));assert(page.indexOf('id="ve-app"')<page.indexOf('ve-featured-panel'));assert.match(page,/images\/app-icon-192\.png/);assert.equal((page.match(/id="ve-app"/g)||[]).length,1);}
}
assert(!source.includes('location.reload('));assert(!source.includes('setInterval('));
console.log('PASS: explicit native install, cancel and retry, compact fallback instructions, bilingual copy, installed mode, footer reopening, no checkout prompt, throttled online update, no forced reload.');

