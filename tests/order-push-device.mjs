import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const code=fs.readFileSync(new URL('../js/order-push-device.js',import.meta.url),'utf8');
const device='b1111111-2222-4333-8444-555555555555';
function fixture({live=true,origin='https://vishwakarma-enterprises.navodaya2152.workers.dev',perm='granted'}={}){
 const btn={disabled:true},status={},messages=[],scripts=[],timers=new Map();let channel,seq=0;
 const Notification={permission:perm,requestPermission:async()=>perm};
 const window={isSecureContext:true,BroadcastChannel:true,Notification};
 const context={window,Notification,navigator:{serviceWorker:{}},location:{origin,pathname:'/order-notifications.html',search:'',hash:'#'+'a'.repeat(32)},history:{replaceState(){}},document:{getElementById:id=>id==='enable'?btn:status,createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}},BroadcastChannel:class{constructor(){channel=this;}postMessage(v){messages.push(v);}close(){}},setTimeout(fn){timers.set(++seq,fn);return seq},clearTimeout(id){timers.delete(id)}};
 vm.runInNewContext(live?code.replace('ORDER_DEVICE_LIVE=false','ORDER_DEVICE_LIVE=true'):code,context);
 return {btn,status,messages,scripts,window,allow:()=>channel?.onmessage({data:{type:'ALLOW'}})};
}
const no=fixture({live:false});assert(no.btn.disabled);assert.equal(no.scripts.length,0);
const wrong=fixture({origin:'https://preview.example.com'});assert(wrong.btn.disabled);
const f=fixture();assert(f.btn.disabled);assert.equal(f.messages[0].type,'READY');assert.equal(f.scripts.length,0);f.allow();assert(!f.btn.disabled);await f.btn.onclick();assert.equal(f.scripts.length,1);
const p={id:device,token:'mock-token',optedIn:true};
await f.window.OneSignalDeferred[0]({setConsentRequired(){},setConsentGiven(){},init:async()=>{},Notifications:{permission:true,isPushSupported:()=>true},User:{PushSubscription:p}});
assert.equal(f.messages.at(-1).type,'DEVICE');assert.equal(f.messages.at(-1).id,device);assert.deepEqual(Object.keys(f.messages.at(-1)),['type','id']);
const blocked=fixture({perm:'denied'});blocked.allow();await blocked.btn.onclick();assert.equal(blocked.scripts.length,0);assert.equal(blocked.messages.at(-1).type,'ERROR');
console.log('PASS: production build gate, clean page, nonce handshake, explicit permission, exact device-only reply and denial.');
