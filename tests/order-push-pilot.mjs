import assert from 'node:assert/strict';
import {createOrderPilot} from '../js/order-push-pilot.js';
const token='a'.repeat(64),second='b'.repeat(64),origin='https://vishwakarma-enterprises.navodaya2152.workers.dev';
const ids=['orderPushPilot','orderPushTitle','orderPushIntro','orderPushBegin','orderPushForm','orderPushCode','orderPushCodeLabel','orderPushConfirm','orderPushStop','orderPushMessage'];
const fixture=({host=origin,disabled=false,tap=false,lostBegin=false,lostConfirm=false,noBegin=false}={})=>{
 const n=Object.fromEntries(ids.map(id=>[id,{hidden:true,value:''}]));
 const doc={documentElement:{lang:'hi'},getElementById:id=>n[id]},calls=[];let state='INACTIVE',pending;
 const transport=async body=>{calls.push(body);if(disabled)return {ok:false,mode:'PRODUCTION',version:1,code:'UNAVAILABLE'};
  if(body.action==='push_begin'){if(noBegin)return {ok:false,mode:'PRODUCTION',version:1,code:'RETRY'};state='PENDING';if(lostBegin)throw Error('lost response');}if(body.action==='push_confirm'){state='ACTIVE';if(lostConfirm)throw Error('lost response');}if(body.action==='push_stop')state='STOPPED';
  if(pending){await pending;pending=null;}return {ok:true,mode:'PRODUCTION',version:1,state,...(state==='PENDING'?{expiresAt:new Date(Date.now()+300000).toISOString(),...(tap?{challengeId:'b1111111-2222-4333-8444-555555555555',browserTicket:'e'.repeat(64)}:{})}: {})};};
 return {n,doc,calls,controller:createOrderPilot({page:{origin:host,pathname:'/track.html',search:''},doc,transport,openDevice:async()=> 'b1111111-2222-4333-8444-555555555555'}),hold:p=>pending=p};
};
const settle=()=>new Promise(setImmediate);
const f=fixture();f.controller.update('',false);assert.equal(f.calls.length,0);f.controller.update(token,true);await settle();assert(!f.n.orderPushPilot.hidden);assert.equal(f.calls.length,1);
f.controller.update(token,true);assert.equal(f.calls.length,1);
await f.n.orderPushBegin.onclick();assert(!f.n.orderPushForm.hidden);assert(!f.n.orderPushStop.hidden);assert(f.n.orderPushBegin.hidden);
f.n.orderPushCode.value='aabbccdd';f.n.orderPushForm.onsubmit({preventDefault(){}});await settle();assert(f.n.orderPushForm.hidden);assert.match(f.n.orderPushMessage.textContent,/सूचनाएँ चालू हैं/);
assert(f.calls.every(c=>c.mode==='PRODUCTION'&&c.token===token&&(c.action==='push_begin'?c.subscriptionId==='b1111111-2222-4333-8444-555555555555':!('subscriptionId' in c))));
await f.n.orderPushStop.onclick();assert(f.n.orderPushStop.hidden);assert(!f.n.orderPushBegin.hidden);
f.doc.documentElement.lang='en';f.controller.update(token,true);assert.match(f.n.orderPushMessage.textContent,/off/);
f.controller.update('',false);assert(f.n.orderPushPilot.hidden);
const d=fixture({disabled:true});d.controller.update(token,true);await settle();assert(d.n.orderPushPilot.hidden);
const wrong=fixture({host:'https://vishwakarma-enterprises-test.netlify.app'});wrong.controller.update(token,true);assert.equal(wrong.calls.length,0);
const stale=fixture();let release;stale.hold(new Promise(r=>release=r));stale.controller.update(token,true);stale.controller.update('',false);release();await settle();assert(stale.n.orderPushPilot.hidden);
console.log('PASS: only approved production origin, disabled hidden, no saved-list requests, consent controls, verified device registration handoff, stale response protection.');

// Parent suspended: device result in same-origin storage is recovered on focus without BroadcastChannel.
const {registerDevice}=await import('../js/order-push-pilot.js');
const values=new Map(),events=new Map();let opened='';
globalThis.window={isSecureContext:true,crypto:globalThis.crypto,BroadcastChannel:false,localStorage:{
 get length(){return values.size;},key:i=>Array.from(values.keys())[i],getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)},
 addEventListener:(n,fn)=>events.set(n,fn),removeEventListener:(n)=>events.delete(n),open:url=>{opened=url;}};
const result=registerDevice();
assert.match(opened,/order-notifications\.html#[a-f0-9]{32}$/);
const k='ve-order-push-handoff:'+opened.split('#')[1],marker=JSON.parse(values.get(k));
assert.deepEqual(Object.keys(marker),['expires','type']);assert.equal(marker.type,'ALLOW');
assert(!opened.includes(token));values.set(k,JSON.stringify({...marker,type:'DEVICE',id:'b1111111-2222-4333-8444-555555555555'}));
events.get('focus')();assert.equal(await result,'b1111111-2222-4333-8444-555555555555');assert(!values.has(k));assert.equal(events.size,0);
const staleResult=registerDevice(()=>false);const k2='ve-order-push-handoff:'+opened.split('#')[1];events.get('focus')();await assert.rejects(staleResult);assert(!values.has(k2));
const tap=fixture({tap:true});tap.controller.update(token,true);await settle();await tap.n.orderPushBegin.onclick();const ticketKey='ve-order-push-ticket:b1111111-2222-4333-8444-555555555555';const ticketRecord=JSON.parse(values.get(ticketKey));assert.equal(ticketRecord.ticket,'e'.repeat(64));assert.deepEqual(Object.keys(ticketRecord),['expires','ticket']);assert(!JSON.stringify(ticketRecord).includes(token));await tap.n.orderPushStop.onclick();assert(!values.has(ticketKey));
delete globalThis.window;
console.log('PASS: paused parent recovers device result on focus; expired/stale route rejected and handoff cleared.');

const {beginSameTab,recoverSameTab}=await import('../js/order-push-pilot.js');
const session=new Map(),local=new Map();const storageFor=m=>({getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
let route='';const win={isSecureContext:true,crypto:globalThis.crypto,localStorage:storageFor(local),sessionStorage:storageFor(session),location:{assign:u=>route=u}};
assert(await beginSameTab(token,win));assert.match(route,/order-notifications\.html#[a-f0-9]{32}$/);assert(!route.includes(token));
const m=JSON.parse(session.get('ve-order-push-return'));assert.deepEqual(Object.keys(m),['nonce','expires','binding']);assert(!JSON.stringify(m).includes(token));
const markerKey='ve-order-push-handoff:'+m.nonce;const value=JSON.parse(local.get(markerKey));local.set(markerKey,JSON.stringify({...value,type:'DEVICE',id:'b1111111-2222-4333-8444-555555555555'}));
assert.equal(await recoverSameTab(second,win),null);assert(session.has('ve-order-push-return'));
assert.equal(await recoverSameTab(token,win),'b1111111-2222-4333-8444-555555555555');assert.equal(await recoverSameTab(token,win),null);assert(!session.has('ve-order-push-return'));assert(!local.has(markerKey));
assert(await beginSameTab(token,win));const expired=JSON.parse(session.get('ve-order-push-return'));session.set('ve-order-push-return',JSON.stringify({...expired,expires:Date.now()-1}));assert.equal(await recoverSameTab(token,win),null);assert(!session.has('ve-order-push-return'));
console.log('PASS: same-window registration recovery, wrong order rejected, expiration, no private token shared.');

const lost=fixture({lostBegin:true,lostConfirm:true,tap:true});lost.controller.update(token,true);await settle();await lost.n.orderPushBegin.onclick();
assert(lost.n.orderPushBegin.hidden);assert(lost.n.orderPushBegin.disabled);assert(!lost.n.orderPushForm.hidden);
assert.deepEqual(lost.calls.map(c=>c.action),['push_status','push_begin','push_status']);assert.match(lost.n.orderPushMessage.textContent,/टैप/);
lost.n.orderPushCode.value='aabbccdd';lost.n.orderPushForm.onsubmit({preventDefault(){}});await settle();assert(lost.n.orderPushBegin.hidden);assert(lost.n.orderPushBegin.disabled);assert(lost.n.orderPushForm.hidden);assert.match(lost.n.orderPushMessage.textContent,/सूचनाएँ चालू हैं/);
const unavailable=fixture({noBegin:true});unavailable.controller.update(token,true);await settle();await unavailable.n.orderPushBegin.onclick();assert(!unavailable.n.orderPushBegin.hidden);assert(!unavailable.n.orderPushBegin.disabled);assert.match(unavailable.n.orderPushMessage.textContent,/अभी चालू नहीं हुई/);assert.equal(unavailable.calls.filter(c=>c.action==='push_begin').length,1);
console.log('PASS: lost enrollment/verification response reconciles authenticated state and hides enabled button; genuine failure stays retryable.');
