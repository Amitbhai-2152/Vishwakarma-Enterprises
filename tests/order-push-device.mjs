import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const code=fs.readFileSync(new URL('../js/order-push-device.js',import.meta.url),'utf8');
const device='b1111111-2222-4333-8444-555555555555';
function fixture({live=true,origin='https://vishwakarma-enterprises.navodaya2152.workers.dev',perm='granted',shared=false,channelSupported=true,expired=false,sameTab=false}={}){
 const btn={disabled:true},back={hidden:true},status={},messages=[],scripts=[],timers=new Map();let channel,seq=0,backs=0,closes=0,navigations=[];
 const Notification={permission:perm,requestPermission:async()=>perm};
 const key='ve-order-push-handoff:'+'a'.repeat(32),storage=new Map();if(shared)storage.set(key,JSON.stringify({expires:Date.now()+(expired?-1000:100000),type:'ALLOW'}));
 const window={isSecureContext:true,BroadcastChannel:channelSupported,Notification,close(){closes++},sessionStorage:{getItem:()=>sameTab?JSON.stringify({nonce:'a'.repeat(32),expires:Date.now()+100000}):null},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}};
 const context={window,Notification,navigator:{serviceWorker:{}},location:{origin,pathname:'/order-notifications.html',search:'',hash:'#'+'a'.repeat(32),assign:u=>navigations.push(u)},history:{replaceState(){},back(){backs++}},document:{getElementById:id=>id==='enable'?btn:id==='returnOrder'?back:status,createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}},BroadcastChannel:class{constructor(){channel=this;}postMessage(v){messages.push(v);}close(){}},setTimeout(fn){timers.set(++seq,fn);return seq},clearTimeout(id){timers.delete(id)},setInterval(fn){timers.set(++seq,fn);return seq},clearInterval(id){timers.delete(id)}};
 vm.runInNewContext(live?code.replace('ORDER_DEVICE_LIVE=false','ORDER_DEVICE_LIVE=true'):code,context);
 return {btn,back,status,messages,scripts,window,storage,key,run:()=>{for(const fn of [...timers.values()])fn();},backs:()=>backs,closes:()=>closes,navigations,allow:()=>channel?.onmessage({data:{type:'ALLOW'}})};
}
const no=fixture({live:false});assert(no.btn.disabled);assert.equal(no.scripts.length,0);
const wrong=fixture({origin:'https://preview.example.com'});assert(wrong.btn.disabled);
const f=fixture();assert(f.btn.disabled);assert.equal(f.messages[0].type,'READY');assert.equal(f.scripts.length,0);f.allow();assert(!f.btn.disabled);await f.btn.onclick();assert.equal(f.scripts.length,1);
const p={id:device,token:'mock-token',optedIn:true};
await f.window.OneSignalDeferred[0]({setConsentRequired(){},setConsentGiven(){},init:async()=>{},Notifications:{permission:true,isPushSupported:()=>true},User:{PushSubscription:p}});
assert.equal(f.messages.at(-1).type,'DEVICE');assert.equal(f.messages.at(-1).id,device);assert.deepEqual(Object.keys(f.messages.at(-1)),['type','id']);
const blocked=fixture({perm:'denied'});blocked.allow();await blocked.btn.onclick();assert.equal(blocked.scripts.length,0);assert.equal(blocked.messages.at(-1).type,'ERROR');
console.log('PASS: production build gate, clean page, nonce handshake, explicit permission, exact device-only reply and denial.');

const fallback=fixture({shared:true,channelSupported:false});assert(!fallback.btn.disabled,'storage marker works without parent replying');await fallback.btn.onclick();
await fallback.window.OneSignalDeferred[0]({setConsentRequired(){},setConsentGiven(){},init:async()=>{},Notifications:{permission:true,isPushSupported:()=>true},User:{PushSubscription:p}});
const result=JSON.parse(fallback.storage.get(fallback.key));assert.equal(result.type,'DEVICE');assert.equal(result.id,device);assert.deepEqual(Object.keys(result),['expires','type','id']);
const stale=fixture({shared:true,channelSupported:false,expired:true});assert(stale.btn.disabled);assert.equal(stale.scripts.length,0);
console.log('PASS: same-origin fallback, expired marker rejected, no private tracking token in handoff.');

const same=fixture({sameTab:true,shared:true,channelSupported:false});await same.btn.onclick();
await same.window.OneSignalDeferred[0]({setConsentRequired(){},setConsentGiven(){},init:async()=>{},Notifications:{permission:true,isPushSupported:()=>true},User:{PushSubscription:p}});
same.run();assert.equal(same.backs(),1);assert.equal(same.closes(),0);
const separate=fixture({shared:true,channelSupported:false});await separate.btn.onclick();
await separate.window.OneSignalDeferred[0]({setConsentRequired(){},setConsentGiven(){},init:async()=>{},Notifications:{permission:true,isPushSupported:()=>true},User:{PushSubscription:p}});
separate.run();assert.equal(separate.backs(),0);assert.equal(separate.closes(),0);separate.back.onclick();assert.equal(separate.navigations[0],'https://vishwakarma-enterprises.navodaya2152.workers.dev/track.html');assert.equal(separate.closes(),0);
console.log('PASS: same-window return uses history, separate page stays open, no window close.');
