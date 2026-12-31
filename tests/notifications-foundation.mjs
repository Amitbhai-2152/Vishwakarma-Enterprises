import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=path=>fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');
const source=read('js/notifications.js');
const prodOff="production:{enabled:false,freePlanConfirmed:false,privacyReviewed:false,appId:''}";
const testOff="test:{enabled:false,freePlanConfirmed:false,privacyReviewed:false,appId:''}";
const prodLive="production:{enabled:true,freePlanConfirmed:true,privacyReviewed:true,appId:'2bf9dc55-536d-4750-af42-7d2c1adca286'}";
assert(source.includes(prodLive)&&source.includes(testOff),'Reviewed production ID enabled; TEST remains disabled');
const original=source.replace(prodLive,prodOff);
const prodId='11111111-1111-4111-8111-111111111111',testId='22222222-2222-4222-8222-222222222222';
const prodOn="production:{enabled:true,freePlanConfirmed:true,privacyReviewed:true,appId:'"+prodId+"'}";
const testOn="test:{enabled:true,freePlanConfirmed:true,privacyReviewed:true,appId:'"+testId+"'}";
const enabled=original.replace(prodOff,prodOn).replace(testOff,testOn);
const home=read('index.html');
assert(home.includes('id="ve-push-settings" class="ve-push-settings" aria-labelledby="ve-push-title" hidden'));
assert(home.includes('src="js/notifications.js?v=phase17c1"'));
for(const path of ['products.html','product.html','cart.html','track.html','complaint.html','privacy.html','terms.html','delivery.html','returns.html','offline.html'])assert(!read(path).includes('js/notifications.js'));
assert(!read('service-worker.js').includes('OneSignal'));
assert.equal(read('push/onesignal/OneSignalSDKWorker.js').trim().split('\n').at(-1),'importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");');
// Homepage enrollment never navigates or shares a stored handoff.
assert(!/\b(?:sessionStorage|indexedDB|fetch)\b/.test(original));assert(!original.includes("location.assign("));assert(original.includes("'ve-push-prompt:'+root.pathname"));assert(home.includes('href="privacy.html#section-8"'));assert(!home.includes('data-push="provider"'));
assert(!/\b(?:addEmail|addSms|login|trackEvent|sendOutcome)\s*\(/.test(original));
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function simulate({code=original,root='https://amitbhai-2152.github.io/Vishwakarma-Enterprises/',page='',secure=true,online=true,supported=true,lang='hi',denied=false,granted=false,permissionResult='granted',providerSupport=true,initFail=false,consentFail=false,optOutFail=false,optInFail=false,registrationFail=false,alreadyOptedIn=false,existingToken=false,delayedId=false,existing=false,storage=new Map(),storageFail=false,overlay=false}={}){
 const nodes=Object.fromEntries(['title','desc','policy','allow','stop','dismiss','status','test'].map(key=>[key,{hidden:key==='stop',disabled:false,textContent:'',events:{},addEventListener(name,fn){this.events[name]=fn}}]));
 const section={hidden:true,dataset:{},querySelector(sel){return nodes[sel.match(/"([^"]+)"/)[1]]}};
 const added=[],calls=[],listeners={},timers=new Map();let nextTimer=0,mutate;
 const u=new URL(page,root);
 const window={localStorage:{getItem(k){if(storageFail)throw Error('disabled');return storage.get(k)??null},setItem(k,v){if(storageFail)throw Error('disabled');storage.set(k,v)}},isSecureContext:secure,Notification:supported?{permission:denied?'denied':granted?'granted':'default',requestPermission(){calls.push(['permission']);this.permission=permissionResult;return Promise.resolve(permissionResult)}}:undefined,PushManager:supported?function(){}:undefined,addEventListener(name,fn){listeners[name]=fn}};
 if(existing)window.OneSignalDeferred=[];
 const navigator={onLine:online,serviceWorker:supported?{}:undefined};
 const document={currentScript:{src:new URL('js/notifications.js',root).href},documentElement:{lang},getElementById(id){return id==='ve-push-settings'?section:id==='ve-intro-overlay'?{hidden:!overlay}:null},head:{appendChild(tag){added.push(tag)}},createElement(){return {} }};
 const subscription={id:existingToken?'mock-id':null,token:existingToken?'mock-token':null,optedIn:alreadyOptedIn,addEventListener(n,fn){listeners[n]=fn},optIn(){calls.push(['optIn']);if(optInFail)throw Error('gesture required');window.Notification.permission='granted';SDK.Notifications.permission=true;this.optedIn=true;listeners.change?.();},optOut(){calls.push(['optOut']);if(optOutFail)throw Error('failure');this.optedIn=false;listeners.change?.();}};
 let initialized=false;
 const SDK={async setConsentRequired(v){assert(!initialized);calls.push(['required',v]);},async setConsentGiven(v){assert(initialized,'SDK initialization must precede consent');calls.push(['consent',v]);if(consentFail&&v)throw Error('delayed init failure');SDK.Notifications.permission=window.Notification.permission==='granted';},init:async opts=>{calls.push(['init',opts]);if(initFail)throw Error('failed');initialized=true;},Notifications:{permission:false,async requestPermission(){calls.push(['register']);if(registrationFail)return false;subscription.token='mock-token';if(!delayedId)subscription.id='mock-id';listeners.change?.();return true;},isPushSupported:()=>providerSupport,addEventListener(n,fn){listeners[n]=fn}},User:{PushSubscription:subscription,tags:{},addTag(k,v){calls.push(['tag',k,v]);this.tags[k]=v;},removeTag(k){calls.push(['untag',k]);delete this.tags[k];},getTags(){return this.tags;}}};
 const context={window,document,navigator,location:{origin:u.origin,pathname:u.pathname},URL,MutationObserver:class{constructor(fn){mutate=fn}observe(){}},setTimeout(fn){timers.set(++nextTimer,fn);return nextTimer},clearTimeout(id){timers.delete(id)}};
 vm.runInNewContext(code,context);
 return {nodes,section,added,calls,storage,runTimer(){const first=timers.entries().next().value;if(first){timers.delete(first[0]);first[1]();}},window,navigator,document,SDK,listeners,timers,context,language(v){document.documentElement.lang=v;mutate?.();},
 async connect(key='allow'){await nodes[key].events.click?.();await settle();if(added.length)await window.OneSignalDeferred[0](SDK);await settle();},
 async click(key){await nodes[key].events.click?.();await settle();}};
}
for(const opts of [{},{root:'https://vishwakarma-enterprises-test.netlify.app/'},{code:enabled,root:'https://raw.githack.com/'},{code:enabled,root:'https://deploy-preview-1--vishwakarma-enterprises-test.netlify.app/'},{code:enabled,page:'products.html'},{code:enabled,page:'cart.html'},{code:enabled,page:'/other/'},{code:enabled,secure:false},{code:enabled.replace("freePlanConfirmed:true","freePlanConfirmed:false")},{code:enabled.replace("privacyReviewed:true","privacyReviewed:false")},{code:enabled.replace(prodId,'bad')},{code:enabled.replace(testId,prodId)}]){
 const x=simulate(opts);assert(x.section.hidden);await x.connect();assert.equal(x.added.length,0);assert.equal(x.calls.length,0);
}
const live=simulate({code:source});assert(!live.section.hidden);assert.equal(live.added.length,0);await live.connect();assert.equal(live.calls.find(c=>c[0]==='init')[1].appId,'2bf9dc55-536d-4750-af42-7d2c1adca286');
const liveTest=simulate({code:source,root:'https://vishwakarma-enterprises-test.netlify.app/'});assert(liveTest.section.hidden);await liveTest.connect();assert.equal(liveTest.added.length,0);
assert(read('privacy.html').includes('Optional shop and offer notifications'));
const x=simulate({code:enabled});assert(!x.section.hidden);assert.equal(x.added.length,0);assert.equal(x.calls.length,0);assert(!x.nodes.allow.hidden);assert(x.nodes.stop.hidden);assert(x.nodes.test.hidden);
await x.connect();assert.equal(x.added.length,1);assert.equal(x.added[0].src,'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js');
assert.deepEqual(x.calls.map(c=>c[0]),['permission','required','init','consent','register','optIn']);
const cfg=x.calls.find(c=>c[0]==='init')[1];
assert.equal(cfg.appId,prodId);
assert.equal(cfg.serviceWorkerPath,'Vishwakarma-Enterprises/push/onesignal/OneSignalSDKWorker.js');assert.equal(cfg.serviceWorkerParam.scope,'/Vishwakarma-Enterprises/push/onesignal/');
assert.equal(cfg.requiresUserPrivacyConsent,true);assert.equal(cfg.autoResubscribe,false);assert.equal(cfg.notifyButton.enable,false);assert.equal(cfg.welcomeNotification.disable,true);assert.equal(cfg.promptOptions.slidedown.prompts[0].autoPrompt,false);
assert(x.nodes.allow.hidden);assert(!x.nodes.stop.hidden);assert.equal(x.calls.filter(c=>c[0]==='optIn').length,1);
x.language('en');assert.equal(x.nodes.allow.textContent,'Enable notifications');
assert.match(x.nodes.status.textContent,/enabled on this browser/);assert.equal(x.calls.filter(c=>c[0]==='optIn').length,1);
await x.click('stop');assert.match(x.nodes.status.textContent,/turned off/);assert.equal(x.calls.at(-1)[0],'consent');assert.equal(x.calls.at(-1)[1],false);
await x.click('allow');assert.equal(x.calls.at(-2)[0],'consent');assert.equal(x.calls.at(-2)[1],true);assert.equal(x.calls.at(-1)[0],'optIn');
const t=simulate({code:enabled,root:'https://vishwakarma-enterprises-test.netlify.app/'});await t.connect();assert(!t.nodes.test.hidden);assert.equal(t.calls.find(c=>c[0]==='init')[1].appId,testId);assert.equal(t.calls.find(c=>c[0]==='init')[1].serviceWorkerParam.scope,'/push/onesignal/');assert.equal(t.calls.find(c=>c[0]==='init')[1].serviceWorkerPath,'push/onesignal/OneSignalSDKWorker.js');
for(const opts of [{online:false},{supported:false}]){
 const a=simulate({code:enabled,...opts});assert(a.nodes.allow.disabled);await a.connect();assert.equal(a.added.length,0);
}
const blocked=simulate({code:enabled,denied:true});await blocked.connect();assert(blocked.nodes.allow.disabled);await blocked.click('allow');assert.equal(blocked.calls.filter(c=>c[0]==='optIn').length,0);
const failing=simulate({code:enabled,initFail:true});await failing.connect();assert(failing.nodes.allow.disabled);assert(failing.nodes.status.textContent.length>0);
const consentFailure=simulate({code:enabled,consentFail:true});await consentFailure.connect();assert(consentFailure.nodes.allow.disabled);assert(!consentFailure.calls.some(c=>['register','optIn','tag'].includes(c[0])));
const unsupported=simulate({code:enabled,providerSupport:false});await unsupported.connect();assert(unsupported.nodes.allow.disabled);
const optFail=simulate({code:enabled,optOutFail:true});await optFail.connect();await optFail.click('stop');assert(optFail.nodes.allow.disabled);assert(!optFail.calls.some(c=>c[0]==='consent'&&c[1]===false));
const stale=simulate({code:enabled});await stale.click('allow');for(const timer of stale.timers.values())timer();await stale.window.OneSignalDeferred[0](stale.SDK);assert.deepEqual(stale.calls,[['permission']],'expired script cannot initialize late');
const revoked=simulate({code:enabled});await revoked.click('allow');revoked.window.Notification.permission='denied';await revoked.window.OneSignalDeferred[0](revoked.SDK);assert.deepEqual(revoked.calls,[['permission']]);
const collision=simulate({code:enabled,existing:true});await collision.connect();assert.equal(collision.added.length,0);
const moved=simulate({code:enabled});await moved.click('allow');moved.context.location.pathname='/Vishwakarma-Enterprises/cart.html';await moved.window.OneSignalDeferred[0](moved.SDK);assert(!moved.calls.some(c=>c[0]==='optIn'));
const dismissed=simulate({code:enabled,permissionResult:'default',lang:'en'});await dismissed.connect();assert.equal(dismissed.added.length,0);assert.deepEqual(dismissed.calls,[['permission']]);assert(!dismissed.nodes.allow.disabled);assert.match(dismissed.nodes.status.textContent,/dismissed/);
dismissed.window.Notification.requestPermission=function(){dismissed.calls.push(['permission']);this.permission='granted';return Promise.resolve('granted')};await dismissed.connect();assert(dismissed.nodes.allow.hidden);assert.equal(dismissed.calls.filter(c=>c[0]==='optIn').length,1);
const refused=simulate({code:enabled,permissionResult:'denied',lang:'en'});await refused.connect();assert.equal(refused.added.length,0);assert(refused.nodes.allow.disabled);assert.match(refused.nodes.status.textContent,/site settings/);
const returning=simulate({code:enabled,granted:true});assert(!returning.nodes.stop.hidden);await returning.connect('stop');assert(!returning.calls.some(c=>c[0]==='permission'||c[0]==='optIn'||c[0]==='register'));assert(returning.calls.some(c=>c[0]==='optOut'));assert(returning.nodes.stop.hidden);
const gesture=simulate({code:enabled,optInFail:true,lang:'en'});await gesture.connect();assert(!gesture.nodes.allow.disabled);assert.match(gesture.nodes.status.textContent,/Tap enable again/);assert.equal(gesture.added.length,1);
const missing=simulate({code:enabled,granted:true,alreadyOptedIn:true,lang:'en'});await missing.connect();assert.deepEqual(missing.calls.map(c=>c[0]),['required','init','consent','register']);assert(missing.nodes.allow.hidden);assert.match(missing.nodes.status.textContent,/enabled on this browser/);
const noToken=simulate({code:enabled,granted:true,alreadyOptedIn:true,registrationFail:true,lang:'en'});await noToken.connect();assert(!noToken.nodes.allow.hidden);assert(!noToken.nodes.allow.disabled);assert.match(noToken.nodes.status.textContent,/Tap enable again/);assert(!noToken.calls.some(c=>c[0]==='optIn'));assert.equal(noToken.SDK.User.PushSubscription.token,null);
const existingToken=simulate({code:enabled,granted:true,existingToken:true});await existingToken.connect();assert(!existingToken.calls.some(c=>c[0]==='register'));assert(existingToken.nodes.allow.hidden);
const pending=simulate({code:enabled,granted:true,alreadyOptedIn:true,delayedId:true,lang:'en'});await pending.connect();assert(!pending.nodes.allow.hidden);pending.SDK.User.PushSubscription.id='mock-id';pending.listeners.change();assert(pending.nodes.allow.hidden);
assert(!home.includes('data-push="connect"'));
const invitation=simulate({code:enabled,lang:'en'});assert.equal(invitation.section.dataset.popup,'false');invitation.runTimer();assert.equal(invitation.section.dataset.popup,'true');assert(!invitation.nodes.dismiss.hidden);assert.equal(invitation.added.length,0);assert.equal(invitation.calls.length,0);assert.equal(invitation.nodes.dismiss.textContent,'Not now');await invitation.click('dismiss');assert.equal(invitation.section.dataset.popup,'false');assert(!invitation.section.hidden);assert(!invitation.nodes.allow.hidden);
const repeat=simulate({code:enabled,storage:invitation.storage});repeat.runTimer();assert.equal(repeat.section.dataset.popup,'false');assert(!repeat.section.hidden);
for(const opts of [{granted:true},{denied:true},{online:false},{supported:false},{storageFail:true},{overlay:true}]){const a=simulate({code:enabled,...opts});a.runTimer();assert.equal(a.section.dataset.popup,'false');assert.equal(a.added.length,0);assert.equal(a.calls.length,0);}
const popupDismiss=simulate({code:enabled,permissionResult:'default'});popupDismiss.runTimer();await popupDismiss.connect();assert.equal(popupDismiss.section.dataset.popup,'false');assert(!popupDismiss.nodes.allow.disabled);assert.equal(popupDismiss.added.length,0);
const expired=simulate({code:enabled,storage:new Map([['ve-push-prompt:/Vishwakarma-Enterprises/',String(Date.now()-8*86400000)]])});expired.runTimer();assert.equal(expired.section.dataset.popup,'true');
console.log('PASS: compact seven-day invitation, no auto permission or SDK, dismissible with inline fallback; existing enable, opt-out, TEST and worker safeguards.');

const cloudId='25d16bf7-106c-49c4-a728-ea011b943504';
const cloudCode=source.replace('2bf9dc55-536d-4750-af42-7d2c1adca286',cloudId).replace('https://amitbhai-2152.github.io','https://vishwakarma-enterprises.navodaya2152.workers.dev').replace("root.pathname==='/Vishwakarma-Enterprises/'","root.pathname==='/'");
const cloud=simulate({code:cloudCode,root:'https://vishwakarma-enterprises.navodaya2152.workers.dev/',granted:true,alreadyOptedIn:true,existingToken:true});
assert.equal(cloud.calls.length,0);await cloud.connect();assert.deepEqual(cloud.SDK.User.tags,{ve_marketing:'1'});assert.equal(cloud.calls.filter(c=>c[0]==='optIn').length,1,'Explicit enable reaffirms cached opt-in');assert(cloud.nodes.allow.hidden);await cloud.click('stop');assert.deepEqual(cloud.SDK.User.tags,{});assert.equal(cloud.SDK.User.PushSubscription.optedIn,false);
const cloudLate=simulate({code:cloudCode,root:'https://vishwakarma-enterprises.navodaya2152.workers.dev/',granted:true,alreadyOptedIn:true,delayedId:true});
const waiting=cloudLate.connect();for(let i=0;i<10&&typeof cloudLate.listeners.change!=='function';i++)await settle();assert.equal(typeof cloudLate.listeners.change,'function');assert(!cloudLate.calls.some(c=>c[0]==='tag'));assert(cloudLate.nodes.allow.disabled);
cloudLate.SDK.User.PushSubscription.id='mock-id';cloudLate.listeners.change();await waiting;assert.deepEqual(cloudLate.SDK.User.tags,{ve_marketing:'1'});assert(cloudLate.nodes.allow.hidden);
const cloudTimeout=simulate({code:cloudCode,root:'https://vishwakarma-enterprises.navodaya2152.workers.dev/',granted:true,alreadyOptedIn:true,delayedId:true});
const timing=cloudTimeout.connect();for(let i=0;i<10&&typeof cloudTimeout.listeners.change!=='function';i++)await settle();assert.equal(typeof cloudTimeout.listeners.change,'function');for(const timeout of cloudTimeout.timers.values())timeout();await timing;cloudTimeout.SDK.User.PushSubscription.id='mock-id';cloudTimeout.listeners.change();assert(!cloudTimeout.calls.some(c=>c[0]==='tag'),'Late event must not apply marketing consent after timeout');
console.log('PASS: Cloudflare promotional consent tag only after explicit enable; removed on stop; waits for delayed subscription ID and rejects late completion.');
