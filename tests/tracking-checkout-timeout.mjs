import assert from 'node:assert/strict';
import fs from 'node:fs';
// Source contract: the network deadline must be independent of the UX wait.
const bill=fs.readFileSync(new URL('../js/bill.js',import.meta.url),'utf8');
const client=fs.readFileSync(new URL('../js/tracking-client.js',import.meta.url),'utf8');
assert.match(bill,/transport:createTransport\(\)/);
assert.doesNotMatch(bill,/transport:createTransport\(\{timeout:3500\}\)/);
assert.match(client,/timeout=12000/);
assert.match(bill,/finishTrackingBeforeWhatsApp\(\(\)=>beginTracking\(\),3500\)/);
// A timed-out wait does not cancel the outstanding tracking task.
const {finishTrackingBeforeWhatsApp}=await import('../js/tracking-client.js');
let resolve,done=false;
const work=new Promise(r=>{resolve=r}).then(()=>{done=true});
assert.equal(await finishTrackingBeforeWhatsApp(()=>work,5),false);
assert.equal(done,false);
resolve();await work;assert.equal(done,true);
console.log('PASS: checkout transport deadline independent of bounded WhatsApp wait; late enrolment remains retryable.');
