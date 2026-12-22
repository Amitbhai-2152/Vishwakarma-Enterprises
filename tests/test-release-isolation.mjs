import assert from 'node:assert/strict';
import fs from 'node:fs';
import {TEST_ORIGIN,TEST_REGISTER,TEST_TRACKING} from '../js/test-environment.js';
import {REGISTER_ENDPOINT,isTestRegisterPage,isProductionRegisterPage} from '../js/register-config.js';
import {TRACKING_ENDPOINT,TRACKING_MODE,trackingEnabled} from '../js/tracking-config.js';
import {createTransport,validateLookup,trackingLink} from '../js/tracking-client.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
assert.equal(REGISTER_ENDPOINT,TEST_REGISTER);assert.equal(TRACKING_ENDPOINT,TEST_TRACKING);assert.equal(TRACKING_MODE,'TEST');
const cart=new URL(TEST_ORIGIN+'/cart.html'),track=new URL(TEST_ORIGIN+'/track.html');
assert(isTestRegisterPage(cart));assert(trackingEnabled(track,'track'));assert(!isProductionRegisterPage(cart));
const token='a'.repeat(64);assert.equal(trackingLink(token,track),TEST_ORIGIN+'/track.html#'+token);
for(const url of ['https://amitbhai-2152.github.io/Vishwakarma-Enterprises/cart.html','https://vishwakarma-enterprises.navodaya2152.workers.dev/cart.html','https://deploy-preview-1--vishwakarma-enterprises-test.netlify.app/cart.html']){
 const page=new URL(url);assert(!isTestRegisterPage(page));assert(!isProductionRegisterPage(page));assert(!trackingEnabled(page));let calls=0;
 await assert.rejects(createTransport({page,fetcher:async()=>{calls++}})({action:'lookup',token}),e=>e.code==='UNAVAILABLE');assert.equal(calls,0);
}
const at='2026-12-22T09:00:00.000Z',lookup={ok:true,version:1,mode:'TEST',expiresAt:'2027-03-22T00:00:00.000Z',order:{reference:'VE-ABCDEFGH',method:'delivery',status:'UNCONFIRMED',registeredAt:at,updatedAt:at,milestones:[{status:'UNCONFIRMED',at}],confirmed:null}};
let call;let result=await createTransport({page:track,fetcher:async(url,opts)=>{call={url,opts};return {ok:true,json:async()=>lookup}}})({version:1,action:'lookup',token});
assert.equal(call.url,TEST_TRACKING);assert.deepEqual(JSON.parse(call.opts.body),{version:1,action:'lookup',token});assert.deepEqual(validateLookup(result),lookup);assert.throws(()=>validateLookup({...lookup,mode:'PRODUCTION'}));
assert(!read('js/pwa.js').includes('serviceWorker.register'));assert(!read('track.html').includes('href="tel:'));
for(const page of ['index.html','products.html','track.html','cart.html']){assert(read(page).includes('js/test-safety.js'));assert(!read(page).includes('rel="manifest"'));assert(!read(page).includes('js/notifications.js'));}
assert(read('js/bill.js').includes('Fail closed: there is no actual WhatsApp navigation in this TEST build.'));
console.log('PASS: TEST-only checkout and tracking guards, mocked TEST lookup and PRODUCTION rejection, unchanged PWA/contact safeguards.');
