import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
let reduced=false, change;
globalThis.matchMedia=()=>({get matches(){return reduced},addEventListener(_,fn){change=fn}});
const images=[];
globalThis.document={createElement(tag){assert.equal(tag,'img');const events={};const node={addEventListener(k,fn){events[k]=fn},events};images.push(node);return node}};
let original=0,destroyed=0;
globalThis.window={lottie:{loadAnimation(){original++;return {addEventListener(){},destroy(){destroyed++}}}}};
const raw=readFileSync('js/order-scenes.js','utf8').replaceAll('import.meta.url',JSON.stringify('https://test.example/js/order-scenes.js'));
const {sceneAsset,showOrderScene,clearOrderScene}=await import('data:text/javascript;base64,'+Buffer.from(raw).toString('base64'));
const files=['delivery-time','success-check','box','truck-delivery-service','truck-delivery-done'];
const states=['UNCONFIRMED','CONFIRMED','READY','OUT_FOR_DELIVERY','COMPLETED'];
for(let i=0;i<states.length;i++){
 const asset=sceneAsset(states[i],'delivery');assert.equal(asset,'../images/order-motion/'+files[i]+'.webp');
 const b=readFileSync(resolve('js',asset));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert(b.includes(Buffer.from('ANIM')));assert(b.length<160000);
 // ANIM loop count is 1 (finite playback).
 const a=b.indexOf('ANIM');assert.equal(b.readUInt16LE(a+12),1);
}
assert(sceneAsset('COMPLETED','pickup').includes('success-check'));
assert.equal(sceneAsset('CANCELLED','delivery'),null);
assert.equal(sceneAsset('UNKNOWN','delivery'),null);
const host={hidden:true,isConnected:true,children:[],replaceChildren(...nodes){this.children=nodes}};
await showOrderScene('CONFIRMED',host,'delivery');assert(host.hidden);images.at(-1).events.load();assert(!host.hidden);
await showOrderScene('CONFIRMED',host,'delivery');assert.equal(images.length,1);
const first=images[0];await showOrderScene('READY',host,'pickup');assert.equal(images.length,2);first.events.load();assert(host.hidden);images.at(-1).events.load();assert(!host.hidden);
await showOrderScene('COMPLETED',host,'pickup');assert(images.at(-1).src.includes('success-check'));await showOrderScene('COMPLETED',host,'delivery');assert(images.at(-1).src.includes('truck-delivery-done'));
images.at(-1).events.error();await new Promise(r=>setTimeout(r,0));assert.equal(original,1);assert(!host.hidden);
await showOrderScene('CANCELLED',host,'delivery');assert.equal(original,2);assert.equal(destroyed,1);
reduced=true;change();assert(host.hidden);await showOrderScene('CONFIRMED',host,'delivery');assert.equal(images.length,4);clearOrderScene();
console.log('PASS: all five local finite animations, pickup/delivery mapping, same-state refresh, stale loads, missing-media fallback, cancellation and reduced motion.');
