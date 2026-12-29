import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const script=read('js/home-motion.js'),html=read('index.html'),css=read('css/home-refresh.css');
assert.match(html,/ve-hero-stage/);assert.match(html,/ve-category-panel/);assert.match(html,/ve-support-grid/);
assert.match(html,/data-ve-motion="truck-delivery-service"/);assert.match(html,/data-ve-motion="box"/);assert.match(html,/box-still\.webp/);assert.match(html,/truck-delivery-service-still\.webp/);
assert.match(css,/@keyframes ve-hero-light/);assert.match(css,/@keyframes ve-section-in/);assert.match(css,/prefers-reduced-motion:reduce/);
assert(!/animation:[^;{}]*infinite/.test(css),'no permanent animation loops');
function run({reduced=false,saveData=false,effectiveType='4g',io=true,deviceMemory,hardwareConcurrency,hidden=false}={}){
 class El{
  constructor(id){this.id=id;this.classes=new Set();this.dataset=id?{veMotion:id}:{};this.images=[];this.events={};this.classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k)};}
  append(img){this.images.push(img)} hasAttribute(k){return k==='data-ve-reveal'&&!this.id} addEventListener(k,fn){this.events[k]=fn} remove(){this.removed=true}
 }
 const section=new El(),motion=new El('box'),bad=new El('../malicious'),root=new El(),mediaEvents={},winEvents={},connEvents={};
 const media={matches:reduced,addEventListener:(k,v)=>mediaEvents[k]=v};
 const connection={saveData,effectiveType,addEventListener:(k,v)=>connEvents[k]=v};
 root.querySelectorAll=()=>[section,motion,bad];
 let watcher,callback;
 class IO{constructor(fn){callback=fn;watcher=this;this.observed=new Set()}observe(e){this.observed.add(e)}unobserve(e){this.observed.delete(e)}disconnect(){this.disconnected=true;this.observed.clear()}}
 const window={matchMedia:()=>media,addEventListener:(k,v)=>winEvents[k]=v,...(io?{IntersectionObserver:IO}:{})};
 const document={hidden,querySelector:()=>root,createElement:()=>new El(),addEventListener:(k,v)=>winEvents[k]=v};
 vm.runInNewContext(script,{window,navigator:{connection,deviceMemory,hardwareConcurrency},document,IntersectionObserver:IO});
 return{root,section,motion,bad,media,connection,document,watcher,mediaEvents,winEvents,connEvents,appear(e){callback([{target:e,isIntersecting:true}]);}};
}
const reduced=run({reduced:true});assert(!reduced.root.classes.has('ve-motion-on'));assert.equal(reduced.watcher,undefined);
for(const p of [{saveData:true},{effectiveType:'3g'},{deviceMemory:2},{hardwareConcurrency:2},{hidden:true}]){const r=run(p);assert(r.root.classes.has('ve-motion-on'));r.appear(r.motion);assert.equal(r.motion.images.length,0);r.appear(r.section);assert(r.section.classes.has('ve-revealed'));}
const r=run();assert(r.root.classes.has('ve-motion-on'));assert.equal(r.motion.images.length,0);assert.equal(r.watcher.observed.size,3);
r.appear(r.section);assert(r.section.classes.has('ve-revealed'));assert(!r.watcher.observed.has(r.section));
r.appear(r.bad);assert.equal(r.bad.images.length,0);
r.appear(r.motion);const img=r.motion.images[0];assert.equal(img.src,'images/order-motion/box.webp');assert(img.hidden);img.events.load();assert(!img.hidden);assert(!r.watcher.observed.has(r.motion));
r.media.matches=true;r.mediaEvents.change();assert(img.removed);assert(!r.root.classes.has('ve-motion-on'));assert(r.watcher.disconnected);
const background=run();background.appear(background.motion);background.document.hidden=true;background.winEvents.visibilitychange();assert(background.motion.images[0].removed);
const e=run();e.appear(e.motion);e.motion.images[0].events.error();assert(e.motion.images[0].removed);e.winEvents.pagehide();assert(e.watcher.disconnected);
const no=run({io:false});assert(no.root.classes.has('ve-motion-on'));assert.equal(no.motion.images.length,0);
console.log('PASS: one-shot background and section transitions, no infinite loops, lazy allowlisted motion assets, reduced motion, slow connections, failed asset and page-exit cleanup.');
