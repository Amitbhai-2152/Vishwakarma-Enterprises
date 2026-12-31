import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
globalThis.crypto??=webcrypto;
const c=await import('data:text/javascript;base64,'+Buffer.from(read('js/customer-firebase-core.js')).toString('base64'));
const r=c.newRecord(),off={...r,intent:'off',beginAt:1000};
assert.match(r.capability,/^[a-f0-9]{64}$/);
const ownerCapability='9f'.repeat(32);assert.equal(c.newRecord(ownerCapability).capability,ownerCapability);assert.throws(()=>c.newRecord('invalid'));
assert.equal(c.validRecord(r),true);assert.equal(c.validRecord({...r,fid:'x'}),false);
const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
c.writeRecord(storage,r);assert.deepEqual(c.readRecord(storage),r);c.writeRecord(storage,null);assert.equal(c.readRecord(storage),null);
assert(!c.canForgetAfterRevoke(off,'not_registered',660999));assert(c.canForgetAfterRevoke(off,'not_registered',661000));assert(c.canForgetAfterRevoke(off,'revoked',1001));assert(!c.canForgetAfterRevoke(r,'revoked',1001));
assert(!c.validFid(' '));assert(!c.validFid('\ud800'));assert(!c.validFid('x'.repeat(1025)));assert(c.validFid('opaque-test-id'));
const response=(state,canBegin=false,canRegister=false)=>({ok:true,json:async()=>({ok:true,state,eligible:false,canBegin,canRegister})});
const request=(action,record,extras,state,canBegin=false,canRegister=false)=>c.request({origin:c.ORIGIN,action,record,...extras,fetcher:async(url,options)=>{
 assert.equal(url,c.ENDPOINT);assert.equal(options.method,'POST');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store');assert.deepEqual(options.headers,{'Content-Type':'application/json'});
 const body={action,capability:record.capability,...(action==='begin'?{consent:c.CONSENT,captcha:extras.captcha}:action==='register'?{consent:c.CONSENT,identifierKind:'fid',fid:extras.fid}:action==='verify'?{nonce:extras.nonce}:{})};
 assert.deepEqual(JSON.parse(options.body),body);return response(state,canBegin,canRegister);
}});
assert.equal((await request('status',r,{},'not_registered',true)).state,'not_registered');
assert.equal((await request('begin',r,{captcha:'test-captcha'},'reserved',false,true)).state,'reserved');
assert.equal((await request('register',r,{fid:'mock-fid'},'pending_verification')).eligible,false);
assert.equal((await request('revoke',off,{},'revoked')).state,'revoked');
assert.equal((await request('challenge',r,{},'pending_verification')).state,'pending_verification');
assert.equal((await request('verify',r,{nonce:'a1'.repeat(32)},'verified')).state,'verified');
assert.equal((await request('status',r,{},'verified')).eligible,false);
const noFetch=()=>assert.fail('unexpected network');
for(const [origin,action,record,extras] of [['https://wrong.example','status',r,{}],[c.ORIGIN,'begin',off,{captcha:'x'}],[c.ORIGIN,'revoke',r,{}],[c.ORIGIN,'register',r,{fid:' '}],[c.ORIGIN,'begin',r,{captcha:''}],[c.ORIGIN,'challenge',off,{}],[c.ORIGIN,'verify',off,{nonce:'a1'.repeat(32)}],[c.ORIGIN,'verify',r,{nonce:'invalid'}]]){
 await assert.rejects(c.request({origin,action,record,...extras,fetcher:noFetch}));
}
await assert.rejects(c.request({origin:c.ORIGIN,action:'status',record:r,fetcher:async()=>({ok:true,json:async()=>({ok:true,state:'pending_verification',eligible:true,canBegin:false,canRegister:false})})}));
let cb,stopped=0,registered=0;
const m={register:async(instance,opts)=>{registered++;assert.equal(opts.serviceWorkerRegistration.scope,c.SCOPE);cb('mock-fid');},onRegistered:(i,f)=>{cb=f;return()=>stopped++;},unregister(){},onUnregistered(){},onMessage(){},isSupported(){},getMessaging(){}};
const reg={scope:c.SCOPE,active:{scriptURL:c.WORKER}};
assert.equal(await c.obtainFid(m,{},reg,'test'), 'mock-fid');assert.equal(stopped,1);assert.equal(registered,1);
await assert.rejects(c.obtainFid(m,{}, {...reg,scope:c.ORIGIN+'/'},'test'));assert.equal(registered,1);
await assert.rejects(c.obtainFid({...m,register:async()=>{}},{},reg,'test',{timeoutMs:5}));assert.equal(stopped,2);
const context=vm.createContext({});vm.runInContext(read('push/firebase/config.js'),context);
const path='/firebase-notifications.html';
assert.equal(context.veCustomerFcmConfig(c.ORIGIN,path),null);
const actualConfig=context.VE_CUSTOMER_FCM;
assert.equal(actualConfig.enabled,false);assert.equal(actualConfig.releaseApproved,false);assert.equal(actualConfig.ownerAcceptance,true);
assert.equal(actualConfig.firebase.projectId,'ve-push-pilot-2152');
assert.equal(actualConfig.firebase.messagingSenderId,'91701592045');
assert.equal(actualConfig.firebase.appId,'1:91701592045:web:32fb6ebc574a5253b6b1e4');
assert.equal(new Set(actualConfig.excludedAppIds).size,3);
assert(actualConfig.excludedAppIds.every(id=>id.startsWith('1:'+actualConfig.firebase.messagingSenderId+':web:')));
assert(!actualConfig.excludedAppIds.includes(actualConfig.firebase.appId));
actualConfig.enabled=true;assert.equal(context.veCustomerFcmConfig(c.ORIGIN,path),null);
actualConfig.enabled=false;actualConfig.releaseApproved=true;assert.equal(context.veCustomerFcmConfig(c.ORIGIN,path),null);
actualConfig.enabled=true;assert(context.veCustomerFcmConfig(c.ORIGIN,path));assert(context.veCustomerFcmConfig(c.ORIGIN,'/push/firebase/firebase-messaging-sw.js'));
for(const id of actualConfig.excludedAppIds){const saved=actualConfig.firebase.appId;actualConfig.firebase.appId=id;assert.equal(context.veCustomerFcmConfig(c.ORIGIN,path),null);actualConfig.firebase.appId=saved;}
actualConfig.enabled=false;actualConfig.releaseApproved=false;assert.equal(context.veCustomerFcmConfig(c.ORIGIN,path),null);

context.VE_CUSTOMER_FCM={enabled:true,releaseApproved:true,firebase:{apiKey:'AIza'+'a'.repeat(35),projectId:'mock-project',appId:'1:123456:web:abcdef',messagingSenderId:'123456'},excludedAppIds:['one','two','three'],vapidKey:'B'+'a'.repeat(86),turnstileSiteKey:'test-sitekey'};
assert(context.veCustomerFcmConfig(c.ORIGIN,path));assert.equal(context.veCustomerFcmConfig('https://wrong.example',path),null);assert.equal(context.veCustomerFcmConfig(c.ORIGIN,'/'),null);
context.VE_CUSTOMER_FCM.excludedAppIds.push(context.VE_CUSTOMER_FCM.firebase.appId);assert.equal(context.veCustomerFcmConfig(c.ORIGIN,path),null);
const els=Object.fromEntries(['status','allow','withdraw','check','verify'].map(k=>[k,{}]));
const disabled=vm.createContext({document:{getElementById:k=>els[k],createElement:noFetch},location:{origin:c.ORIGIN,pathname:path},navigator:{},window:{},fetch:noFetch,veCustomerFcmConfig:()=>null});
vm.runInContext(read('js/customer-firebase-consent.js').replace(/^import .*;\n/,''),disabled);
assert.equal(els.allow.disabled,true);assert.equal(els.withdraw.disabled,true);assert.equal(els.check.disabled,true);assert.equal(els.verify.disabled,true);assert(els.status.textContent.includes('अभी चालू नहीं'));
const source=read('js/customer-firebase-consent.js');assert.doesNotMatch(source,/\.(getToken|deleteToken)\(/);
assert.match(read('scripts/build-cloudflare-preview.mjs'),/if \(!live\|\|ownerFcmAcceptance\|\|publicFcmRelease\) files\.push\('firebase-notifications\.html'/);
console.log('PASS: consent, capability-only storage, disabled UI, FID-only transport and exact worker scope; no network used.');

const nonce='b2'.repeat(32),payload={data:{ve_customer_fid_verify:nonce}};
assert.equal(c.proofPayload(payload),nonce);
for(const p of [{data:{ve_fid_verify:nonce}},{data:{ve_customer_fid_verify:nonce,extra:'x'}},{...payload,notification:{title:'x'}},{data:{ve_customer_fid_verify:'bad'}},null])assert.equal(c.proofPayload(p),null);
const proofResult=state=>({state,eligible:false});
let message,detached=0;
const proofM={...m,onMessage:(i,fn)=>{message=fn;return()=>{detached++;message=null;};}};
let calls=[],current=r,cancel=null;
const active=x=>current.intent==='on'&&x.capability===current.capability;
const params={m:proofM,instance:{},record:r,dispatch:true,markAttempt:x=>(current={...x,proofAt:1000}),active,setCancel:fn=>{cancel=fn;},timeoutMs:50};
const result=await c.completeProof({...params,call:async(action,rec,extra)=>{
 calls.push(action);
 if(action==='challenge'){assert.equal(rec.proofAt,1000);assert.equal(typeof message,'function');message({data:{ve_fid_verify:nonce}});message(payload);throw Error('PROOF_OUTCOME_UNKNOWN');}
 assert.equal(extra.nonce,nonce);return proofResult('verified');
}});
assert.equal(result,'verified');assert.deepEqual(calls,['challenge','verify']);assert.equal(cancel,null);assert.equal(detached,1);
assert.equal(await c.completeProof({...params,record:current,call:noFetch}),'cancelled');
calls=[];const listen=c.completeProof({...params,dispatch:false,record:current,call:async action=>{calls.push(action);return proofResult('verified');}});
message(payload);assert.equal(await listen,'verified');assert.deepEqual(calls,['verify']);
current=r;calls=[];const revoked=await c.completeProof({...params,call:async action=>{calls.push(action);message(payload);current={...current,intent:'off'};return proofResult('pending_verification');}});
assert.equal(revoked,'cancelled');assert.deepEqual(calls,['challenge']);
current=r;calls=[];assert.equal(await c.completeProof({...params,timeoutMs:5,call:async action=>{calls.push(action);return proofResult('pending_verification');}}),'timeout');assert.deepEqual(calls,['challenge']);
current=r;calls=[];assert.equal(await c.completeProof({...params,call:async action=>{calls.push(action);throw Error('PROOF_NOT_ISSUED');}}),'blocked');assert.deepEqual(calls,['challenge']);
current=r;calls=[];assert.equal(await c.completeProof({...params,call:async action=>{calls.push(action);message(payload);return proofResult('pending_verification');}}),'check');assert.deepEqual(calls,['challenge','verify']);
assert.equal(c.validRecord({...r,proofAt:-1}),false);
assert.equal(c.validRecord({...r,nonce}),false);

// Exercise actual controller event handlers, with SDK/Turnstile/backend simulated and no network.
const handlers={},globalHandlers={},domHandlers={};
const e=Object.fromEntries(['status','allow','withdraw','check','verify','challenge','ownerAccess','ownerKey'].map(id=>[id,{hidden:false,disabled:true,value:'',textContent:'',replaceChildren(){},addEventListener:(event,fn)=>{handlers[id+':'+event]=fn;}}]));
const db=new Map(),ls={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
const notification={permission:'default',async requestPermission(){this.permission='granted';return 'granted';}};
const rreg={scope:c.SCOPE,active:{scriptURL:c.WORKER,state:'activated'},pushManager:{getSubscription:async()=>null}};
const registeredListeners=new Set();let onProof=null,backend='not_registered',trace=[],providerUnregister=0,challengeCount=0;
const fakeMessaging={register:async()=>{for(const cb of [...registeredListeners])cb('synthetic-fid');},onRegistered:(i,cb)=>{registeredListeners.add(cb);return()=>registeredListeners.delete(cb);},onUnregistered:()=>()=>{},onMessage:(i,cb)=>{onProof=cb;return()=>{onProof=null;};},unregister:async()=>{providerUnregister++;},isSupported:async()=>true,getMessaging(){}};
const fakeRequest=async ({action,record,fid,nonce:received,captcha})=>{
 trace.push(action);
 if(action==='begin'){assert.equal(captcha,'mock-captcha');assert.equal(notification.permission,'granted');backend='reserved';}
 if(action==='register'){assert.equal(fid,'synthetic-fid');backend='pending_verification';}
 if(action==='challenge'){challengeCount++;assert.equal(backend,'pending_verification');assert.equal(typeof onProof,'function');assert(record.proofAt>0);assert.equal(c.readRecord(ls).proofAt,record.proofAt);onProof(payload);}
 if(action==='verify'){assert.equal(received,nonce);assert.equal(record.intent,'on');backend='verified';}
 if(action==='revoke'){assert.equal(record.intent,'off');backend='revoked';}
 return {state:backend,eligible:false,canBegin:backend==='not_registered',canRegister:backend==='reserved'};
};
const document={visibilityState:'visible',getElementById:id=>e[id],createElement:()=>({}),head:{append:tag=>queueMicrotask(()=>tag.onload())},addEventListener:(name,fn)=>{domHandlers[name]=fn;}};
const window={isSecureContext:true,Notification:notification,PushManager:{},turnstile:{render:(el,opts)=>{queueMicrotask(()=>opts.callback('mock-captcha'));return 'mock-widget';},remove(){}}};
const sandbox=vm.createContext({...c,request:fakeRequest,document,window,Notification:notification,
 localStorage:ls,location:{origin:c.ORIGIN,pathname:path},navigator:{onLine:true,locks:{request:async(k,fn)=>fn()},serviceWorker:{register:async()=>rreg,getRegistration:async()=>rreg}},
 veCustomerFcmConfig:()=>({vapidKey:'mock',turnstileSiteKey:'mock',ownerAcceptance:true}),fakeMessaging,
 addEventListener:(name,fn)=>{globalHandlers[name]=fn;},setTimeout,clearTimeout,queueMicrotask,Date,fetch:noFetch});
const controller=source.replace(/^import .*;\n/,'').replace(/async function messaging\(\)\{[\s\S]*?\n\}\nasync function activeWorker/,'async function messaging(){return {m:fakeMessaging,instance:{}};}\nasync function activeWorker');
assert(controller.includes('return {m:fakeMessaging,instance:{}}'));
vm.runInContext(controller,sandbox);
assert.equal(e.allow.disabled,false);assert.equal(e.verify.disabled,true);assert.deepEqual(trace,[]);
await handlers['allow:click']();assert.equal(notification.permission,'default');assert.deepEqual(trace,[]);assert.equal(c.readRecord(ls),null);e.ownerKey.value=ownerCapability;
await handlers['allow:click']();assert.equal(c.readRecord(ls).capability,ownerCapability);assert.equal(e.ownerKey.value,'');assert.equal(e.ownerAccess.hidden,true);assert.deepEqual(trace,['status','begin','register']);assert.equal(e.verify.disabled,false);
assert.equal(challengeCount,0);await handlers['verify:click']();assert.equal(challengeCount,1);assert.equal(backend,'verified');assert.equal(e.verify.disabled,true);assert(e.status.textContent.includes('पुष्टि हो गई'));
const state=c.readRecord(ls);assert(state.proofAt>0);assert(!JSON.stringify(state).includes(nonce));assert(!JSON.stringify(state).includes('synthetic-fid'));
await handlers['check:click']();assert.equal(challengeCount,1);assert.equal(backend,'verified');
handlers['withdraw:click']();for(let i=0;i<20&&c.readRecord(ls);i++)await new Promise(r=>setTimeout(r,0));
assert.equal(c.readRecord(ls),null);assert.equal(backend,'revoked');assert.equal(providerUnregister,1);assert.equal(e.verify.disabled,true);assert.equal(challengeCount,1);
console.log('PASS: proof events and actual consent controller with mocked SDK, no repeat dispatch, foreground checks, capability-only acknowledgement, verified-but-ineligible, and withdrawal. No network.');

 // Test public entry from the explicit homepage consent, with no actual notification or network call.
const sessionMap=new Map([['ve-fcm-home-consent-v1',JSON.stringify({at:Date.now(),oneSignal:'ready'})]]);
const ss={getItem:k=>sessionMap.get(k)??null,setItem:(k,v)=>sessionMap.set(k,v),removeItem:k=>sessionMap.delete(k)};
trace=[];backend='not_registered';notification.permission='granted';
const makePublicContext=()=>vm.createContext({...c,request:fakeRequest,document,window,Notification:notification,localStorage:ls,sessionStorage:ss,location:{origin:c.ORIGIN,pathname:path},navigator:{onLine:true,locks:{request:async(k,fn)=>fn()},serviceWorker:{register:async()=>rreg,getRegistration:async()=>rreg}},veCustomerFcmConfig:()=>({vapidKey:'mock',turnstileSiteKey:'mock',ownerAcceptance:false}),fakeMessaging,addEventListener:(name,fn)=>{globalHandlers[name]=fn;},setTimeout,clearTimeout,queueMicrotask,Date,fetch:noFetch});
vm.runInContext(controller,makePublicContext());for(let i=0;i<30&&backend!=='pending_verification';i++)await new Promise(r=>setTimeout(r,0));
assert.deepEqual(trace,['status','begin','register']);assert.equal(sessionMap.size,0);assert.equal(backend,'pending_verification');assert.equal(challengeCount,1);assert.equal(e.verify.hidden,false);
handlers['withdraw:click']();for(let i=0;i<25&&c.readRecord(ls);i++)await new Promise(r=>setTimeout(r,0));assert.equal(c.readRecord(ls),null);
trace=[];backend='not_registered';sessionMap.set('ve-fcm-home-consent-v1',JSON.stringify({at:Date.now()-120000,oneSignal:'ready'}));vm.runInContext(controller,makePublicContext());assert.deepEqual(trace,[]);assert.equal(sessionMap.size,0);assert.equal(c.readRecord(ls),null);
console.log('PASS: explicit joint consent one-use expiry, no automatic proof, no enrollment on a normal page visit.');
