import assert from 'node:assert/strict';
import fs from 'node:fs';
import {TEST_ORIGIN,TEST_ADMIN,TEST_REGISTER,TEST_TRACKING,testPage} from '../js/test-environment.js';
import {REGISTER_ENDPOINT,isTestRegisterPage,isProductionRegisterPage} from '../js/register-config.js';
import {TRACKING_ENDPOINT,TRACKING_MODE,trackingEnabled} from '../js/tracking-config.js';
import {createTransport,trackingLink,savedListLink} from '../js/tracking-client.js';
const cart=new URL(TEST_ORIGIN+'/cart.html'),track=new URL(TEST_ORIGIN+'/track.html'),prod=new URL('https://amitbhai-2152.github.io/Vishwakarma-Enterprises/cart.html');
assert.equal(REGISTER_ENDPOINT,TEST_REGISTER);assert.equal(TRACKING_ENDPOINT,TEST_TRACKING);assert.equal(TRACKING_MODE,'TEST');
assert(isTestRegisterPage(cart));assert(isTestRegisterPage(new URL(TEST_ORIGIN+'/cart')));
assert(!isProductionRegisterPage(prod));assert(!isTestRegisterPage(prod));
for(const url of ['https://example.com/cart.html','https://vishwakarma-enterprises-test.netlify.app.evil.test/cart.html','https://deploy-preview-1--vishwakarma-enterprises-test.netlify.app/cart.html',TEST_ORIGIN+'/index.html?cart.html','http://vishwakarma-enterprises-test.netlify.app/cart.html']){assert(!isTestRegisterPage(new URL(url)));assert(!trackingEnabled(new URL(url),'cart'))}
assert(trackingEnabled(track,'track'));assert(!trackingEnabled(track,'track','https://script.google.com/macros/s/PROD/exec'));assert(!trackingEnabled(prod));
const token='a'.repeat(64);assert.equal(trackingLink(token,cart),TEST_ORIGIN+'/track.html#'+token);assert.equal(savedListLink(cart),TEST_ORIGIN+'/track.html');assert.throws(()=>trackingLink(token,prod));
let calls=0;
const fetcher=async (url,opts)=>{calls++;assert.equal(url,TEST_TRACKING);assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');const body=JSON.parse(opts.body);assert.deepEqual(body,{version:1,action:'lookup',token});return Response.json({ok:true,mode:'TEST'})};
await createTransport({page:track,fetcher})({version:1,action:'lookup',token});assert.equal(calls,1);
await assert.rejects(()=>createTransport({page:prod,fetcher})({version:1,action:'lookup',token}));
await assert.rejects(()=>createTransport({page:track,endpoint:'https://script.google.com/macros/s/PRODUCTION/exec',fetcher})({version:1,action:'lookup',token}));assert.equal(calls,1);
assert(testPage(new URL(TEST_ORIGIN+'/complaint.html'),'complaint'));
assert(!testPage(new URL(TEST_ADMIN+'/complaint.html'),'complaint'));
const bill=fs.readFileSync(new URL('../js/bill.js',import.meta.url),'utf8');
assert(bill.includes('if(staging&&!testMode)'));assert(bill.includes('registerDemo||testMode'));assert(!bill.includes('https://wa.me/'));assert(!bill.includes('location.assign(url)'));assert(bill.includes('TEST ONLY - DO NOT FULFIL.'));
const complaint=fs.readFileSync(new URL('../customer-complaint.js',import.meta.url),'utf8');
assert(complaint.includes("TEST_ADMIN+'/api/public-complaints'"));assert(!complaint.includes('leafy-panda-558fad.netlify.app/api/public-complaints'));assert(complaint.includes("if(!test)throw Error('unavailable')"));
for(const name of ['index','cart','products','product','track','complaint','terms','delivery','privacy','returns','offline']){
 const html=fs.readFileSync(new URL('../'+name+'.html',import.meta.url),'utf8');assert(html.includes('js/test-safety.js'),name);assert(html.includes('noindex,nofollow'),name);assert(!/href=["'](?:tel:|mailto:|https:\/\/wa\.me\/)/i.test(html),name)
}
console.log('PASS: dedicated TEST origin, register endpoint, legacy TEST tracking protocol, blocked other destinations, no real WhatsApp checkout, test-only complaint and noindex/contact safeguards.');
