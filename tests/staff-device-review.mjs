import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {authority,createKey,sign} from '../scripts/staff-device-review.mjs';
const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};let now=1700000000000;
const a=authority(storage,webcrypto,()=>now),ref='VE-ABCDEFGH',code='STAFF-23456789',x=await createKey(webcrypto),y=await createKey(webcrypto);
assert.equal(x.privateKey.extractable,false);await assert.rejects(webcrypto.subtle.exportKey('jwk',x.privateKey));
assert.equal(a.challenge(x.id,'unlock',ref,code),null);assert(await a.request(x));assert.equal(a.challenge(x.id,'unlock',ref,code),null);assert(!a.approve(y.id));assert(a.approve(x.id));assert.equal(a.challenge(y.id,'unlock',ref,code),null);assert.equal(a.challenge(x.id,'unlock',ref,'STAFF-22222222'),null);
const reopened=authority(storage,webcrypto,()=>now);assert.equal(reopened.status(x.id),'approved');assert(await reopened.request(x));assert.equal(reopened.status(x.id),'approved');const repeat=reopened.challenge(x.id,'unlock','VE-ABCDEFGJ',code);assert(await reopened.verify(repeat,await sign(x,repeat,webcrypto)));
let c=a.challenge(x.id,'unlock',ref,code),s=await sign(x,c,webcrypto);assert(await a.verify(c,s));assert.equal(await a.verify(c,s),false);
c=a.challenge(x.id,'unlock',ref,code);assert.equal(await a.verify(c,await sign(y,c,webcrypto)),false);
c=a.challenge(x.id,'sale',ref);s=await sign(x,c,webcrypto);assert.equal(await a.verify({...c,reference:'VE-ABCDEFGJ'},s),false);
c=a.challenge(x.id,'sale',ref);s=await sign(x,c,webcrypto);now+=30001;assert.equal(await a.verify(c,s),false);
c=a.challenge(x.id,'sale',ref);s=await sign(x,c,webcrypto);assert(a.revoke(x.id));assert.equal(await a.verify(c,s),false);assert.equal(a.challenge(x.id,'unlock',ref,code),null);assert.equal(await a.request(x),false);
assert(await a.request(y));now+=600001;assert(!a.approve(y.id));assert.equal(a.status(y.id),'expired');
console.log('PASS: mock device approval, non-exportable key, stolen code, wrong key, replay, reference binding, expiry and revocation.');

