import assert from 'node:assert/strict';
import {webcrypto,createPublicKey,verify} from 'node:crypto';
import {makeKey,fingerprint,unlockApprovedDevice} from '../scripts/staff-approved-client.mjs';
const key=await makeKey(webcrypto),other=await makeKey(webcrypto),ref='VE-ABCDEFGH',code='STAFF-23456789',id=await fingerprint(key,webcrypto);
let approved=true,calls=[],seq=0,pending=new Map();
const request=async b=>{
 calls.push(b.action);
 if(!approved||b.publicKey.x!==key.publicKey.x)return {ok:false,code:'DEVICE_DENIED'};
 if(b.action==='challenge'){
  const c={nonce:(++seq).toString(16).padStart(32,'0'),token:'a'.repeat(64),expiresAt:123456};
  pending.set(c.nonce,{reference:b.reference,channel:b.channel,c});return {ok:true,challenge:c};
 }
 const p=pending.get(b.challenge.nonce);if(!p)return {ok:false};
 pending.delete(b.challenge.nonce);
 assert.equal(b.reference,p.reference);assert.equal(b.channel,p.channel);assert.deepEqual(b.challenge,p.c);
 const msg=['VE_DEVICE_UNLOCK_V1',id,b.reference,b.channel,b.challenge.nonce,b.challenge.expiresAt,b.challenge.token,b.code].join('\n');
 const pk=createPublicKey({key:{kty:'EC',crv:'P-256',...b.publicKey},format:'jwk'});
 assert(verify('sha256',Buffer.from(msg),{key:pk,dsaEncoding:'ieee-p1363'},Buffer.from(b.signature,'base64url')));
 return b.code===code?{ok:true,reference:b.reference,grant:'b'.repeat(64),expiresAt:234567,paymentAvailable:true,walkInAvailable:true}:{ok:false,code:'DEVICE_DENIED'};
};
const opts={keyReader:async()=>key,request,api:webcrypto};
assert.equal(key.privateKey.extractable,false);await assert.rejects(webcrypto.subtle.exportKey('jwk',key.privateKey));
assert.equal((await unlockApprovedDevice(code,ref,{...opts,keyReader:async()=>null})).code,'DEVICE_SETUP');assert.equal(calls.length,0);
assert.equal((await unlockApprovedDevice(code,ref,{...opts,keyReader:async()=>other})).ok,false);
assert.equal((await unlockApprovedDevice('STAFF-22222222',ref,opts)).ok,false);
const first=await unlockApprovedDevice(code,ref,opts);assert(first.ok&&first.paymentAvailable&&first.walkInAvailable);assert.equal(first.credential.privateKey,key.privateKey);assert.equal(first.credential.reference,ref);
const second=await unlockApprovedDevice(code,'VE-ABCDEFGJ',opts);assert(second.ok);assert.notEqual(first.credential.channel,second.credential.channel);
approved=false;assert.equal((await unlockApprovedDevice(code,ref,opts)).ok,false);
assert.equal((await unlockApprovedDevice(code,ref,{...opts,request:async()=>{throw Error('network');}})).code,'DEVICE_UNAVAILABLE');
console.log('PASS approved-device client signature, server clock, per-sale channel, repeat authorization, unknown/revoked device and offline failure');
