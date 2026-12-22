import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const configSource = fs.readFileSync(new URL("../js/intro-config.js", import.meta.url), "utf8");
const source = fs.readFileSync(new URL("../js/intro.js", import.meta.url), "utf8");
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.match(html, /<script defer src="js\/intro-config\.js\?v=phase13c1"><\/script><script defer src="js\/intro\.js\?v=phase13c1"><\/script>/);
assert.doesNotMatch(html, /classList\.add\("ve-intro-pending"\)/, "failed scripts must never pre-hide the shop");
assert.match(html, /<iframe id="ve-intro-frame"[^>]*><\/iframe>/);
assert.doesNotMatch(html, /<iframe id="ve-intro-frame"[^>]*\ssrc=/, "no animation fetch before policy decision");

function run({width=1366,coarse=false,reduced=false,connection={},storage=new Map(),storageDenied=false,enabled=true,noMatchMedia=false,missing=false}={}) {
  const handlers=new Map(),timers=new Map(),rootClasses=new Set(),overlayClasses=new Set();
  let next=0,loaded=0,removed=false;
  const element=()=>({events:new Map(),addEventListener(k,v){this.events.set(k,v)},removeEventListener(k,v){if(this.events.get(k)===v)this.events.delete(k)}});
  const overlay={...element(),hidden:true,attrs:{},setAttribute(k,v){this.attrs[k]=v},classList:{add:k=>overlayClasses.add(k),remove:k=>overlayClasses.delete(k)}};
  const frame={...element(),contentWindow:{},remove(){removed=true},set src(v){assert.match(v,/^intro\//);loaded++}};
  const skip=element();
  const document={readyState:"interactive",documentElement:{classList:{add:k=>rootClasses.add(k),remove:k=>rootClasses.delete(k)}},getElementById:k=>({"ve-intro-overlay":overlay,"ve-intro-frame":frame,"ve-intro-skip":missing?null:skip})[k]};
  const window={location:{origin:"https://example.invalid"},navigator:{connection},matchMedia:noMatchMedia?null:q=>({matches:q==="(max-width: 900px)"?width<=900:q==="(hover: none) and (pointer: coarse)"?coarse:reduced}),
    sessionStorage:{getItem(k){if(storageDenied)throw Error("blocked");return storage.get(k)??null},setItem(k,v){if(storageDenied)throw Error("blocked");storage.set(k,v)}},
    addEventListener(k,v){handlers.set(k,v)},removeEventListener(k,v){if(handlers.get(k)===v)handlers.delete(k)},
    setTimeout(fn,ms){timers.set(++next,{fn,ms});return next},clearTimeout(id){timers.delete(id)}};
  vm.runInNewContext(configSource,{window});
  if(!enabled)window.VE_INTRO_CONFIG={...window.VE_INTRO_CONFIG,enabled:false};
  vm.runInNewContext(source,{window,document});
  const fire=ms=>{const t=[...timers].find(([,x])=>x.ms===ms);assert.ok(t,"timer "+ms);timers.delete(t[0]);t[1].fn()};
  return {overlay,frame,skip,handlers,timers,rootClasses,overlayClasses,fire,get loaded(){return loaded},get removed(){return removed},msg(data,origin=window.location.origin,source=frame.contentWindow){handlers.get("message")?.({data,origin,source})}};
}
const bypassed = [
  ["narrow mobile",{width:360}],["landscape coarse pointer",{width:1200,coarse:true}],
  ["reduced motion",{reduced:true}],["data saver",{connection:{saveData:true}}],
  ["slow network",{connection:{effectiveType:"3g"}}],["storage blocked",{storageDenied:true}],
  ["disabled",{enabled:false}],["unsupported media queries",{noMatchMedia:true}],
  ["missing skip UI",{missing:true}]
];
for(const [name,opts] of bypassed){
  const a=run(opts);assert.equal(a.loaded,0,name);assert.equal(a.removed,true,name);assert.equal(a.overlay.hidden,true,name);assert.equal(a.rootClasses.size,0,name);assert.equal(a.timers.size,0,name);
}
const shared=new Map();
const first=run({storage:shared});assert.equal(first.loaded,1);assert.equal(first.overlay.hidden,false);assert(first.rootClasses.has("ve-intro-pending"));
const repeated=run({storage:shared});assert.equal(repeated.loaded,0);assert.equal(repeated.overlay.hidden,true);
first.skip.events.get("click")();assert.equal(first.overlay.hidden,true);assert.equal(first.removed,true);assert.equal(first.timers.size,0);assert.equal(first.handlers.size,0);assert.equal(first.rootClasses.size,0);

const normal=run();normal.msg("VE_INTRO_FINISHED","https://evil.invalid");normal.msg("VE_INTRO_FINISHED","https://example.invalid",{});assert.equal(normal.overlay.hidden,false);
normal.msg({type:"VE_INTRO_READY"});assert(![...normal.timers.values()].some(t=>t.ms===3500));
normal.msg("VE_INTRO_FINISHED");assert.equal(normal.rootClasses.size,0);assert(normal.overlayClasses.has("ve-intro-exiting"));normal.fire(650);
assert.equal(normal.removed,true);assert.equal(normal.overlay.hidden,true);assert.equal(normal.handlers.size,0);

const readyTimeout=run();readyTimeout.fire(3500);assert.equal(readyTimeout.removed,true);assert.equal(readyTimeout.overlay.hidden,true);
const maxTimeout=run();maxTimeout.msg("VE_INTRO_READY");maxTimeout.fire(14000);assert.equal(maxTimeout.removed,true);assert.equal(maxTimeout.overlay.hidden,true);
const frameError=run();frameError.frame.events.get("error")();assert.equal(frameError.removed,true);
const leaving=run();leaving.handlers.get("pagehide")();assert.equal(leaving.removed,true);assert.equal(leaving.timers.size,0);
const fading=run();fading.msg("VE_INTRO_FINISHED");fading.handlers.get("pagehide")();assert.equal(fading.removed,true);assert.equal(fading.timers.size,0);
console.log("PASS: mobile, coarse pointer, reduced motion, low-data/slow connections, session persistence, fail-open storage, bounded timeouts, authenticated frame messages, skip/finish/error/navigation teardown, no pre-hidden homepage.");
