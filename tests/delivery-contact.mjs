import assert from 'node:assert/strict';
import {normalizePin,deliveryAddress,deliveryFieldIssues,clearDeliveryFields,clearInactiveAddress,registrationVersion,legacyExactDelivery,ADDRESS_LIMIT} from '../js/delivery-contact.js';
const d={method:'delivery',village:' Sample village ',pin:'१२३४५६',address:'Near sample landmark'};
for(const [v,want] of [['123456','123456'],['१२३४५६','123456'],['１２３４５６','123456'],[' 123456 ','123456'],['023456',null],['12345',null],['1234567',null],['12 3456',null],['12345x',null],[null,null]])assert.equal(normalizePin(v),want);
assert.deepEqual(deliveryFieldIssues(d),[]);
assert.equal(deliveryAddress(d),'Village: Sample village | PIN: 123456 | Address: Near sample landmark');
assert.deepEqual(deliveryFieldIssues({...d,village:'',pin:''}),['village','pin']);
assert.ok(deliveryFieldIssues({...d,village:'a\nb'}).includes('village'));
assert.ok(deliveryFieldIssues({...d,village:'x'.repeat(73)}).includes('village'));
assert.ok(deliveryFieldIssues({...d,address:'x'.repeat(280)}).includes('address'));
assert.ok(deliveryFieldIssues({...d,address:'\u0000'}).includes('address'));
const prefix=deliveryAddress({...d,address:''}).length,limit={...d,address:'x'.repeat(ADDRESS_LIMIT-prefix)};
assert.equal(deliveryAddress(limit).length,280);assert.deepEqual(deliveryFieldIssues(limit),[]);
assert.ok(deliveryFieldIssues({...limit,address:limit.address+'x'}).includes('address'));
const pickup={...d,method:'pickup'};assert.equal(deliveryAddress(pickup),'');assert.deepEqual(deliveryFieldIssues(pickup),[]);
clearDeliveryFields(pickup);assert.deepEqual(pickup,{method:'pickup',village:'',pin:'',address:''});
const legacy={method:'delivery',address:'Original address',pin:'',village:''},r={requestId:'a'.repeat(32),fingerprint:'exact',conflict:false};
assert.equal(deliveryAddress(legacy),'Original address');assert.equal(legacyExactDelivery(legacy,r,'exact'),true);assert.equal(legacyExactDelivery(legacy,r,'different'),false);assert.equal(legacyExactDelivery(legacy,{...r,conflict:true},'exact'),false);assert.equal(legacyExactDelivery(legacy,null,'exact'),false);assert.equal(legacyExactDelivery(d,r,'exact'),false);
console.log('PASS: bilingual PIN normalization, required delivery fields, combined address bound, pickup clearing, canonical address, unchanged legacy request recognition.');

// Verify the actual checkout wiring, not only the pure helper.
import fs from 'node:fs';
const bill=fs.readFileSync(new URL('../js/bill.js',import.meta.url),'utf8');
assert.ok(bill.includes('address:deliveryAddress(details)'));
assert.ok(bill.includes('checkoutIssues(true).length===0'));
assert.ok(bill.includes('autocomplete="postal-code"'));
assert.ok(bill.includes('id="customer-village"'));
assert.ok(bill.includes('clearInactiveAddress(details)'));
console.log('PASS: checkout wiring and existing address payload.');

const pickupWith={method:'pickup',pickupAddress:' Sample pickup village ',address:'old delivery address',pin:'123456',village:'Old'};
assert.equal(deliveryAddress(pickupWith),'Sample pickup village');
assert.deepEqual(deliveryFieldIssues(pickupWith),[]);
assert.equal(registrationVersion(pickupWith),2);
assert.equal(registrationVersion({...pickupWith,pickupAddress:''}),1);
assert.equal(registrationVersion({...pickupWith,method:'delivery'}),1);
assert.deepEqual(deliveryFieldIssues({...pickupWith,pickupAddress:'x'.repeat(281)}),['pickupAddress']);
assert.deepEqual(deliveryFieldIssues({...pickupWith,pickupAddress:'\u0000'}),['pickupAddress']);
clearInactiveAddress(pickupWith);assert.equal(pickupWith.pickupAddress,' Sample pickup village ');assert.equal(pickupWith.address,'');
pickupWith.method='delivery';clearInactiveAddress(pickupWith);assert.equal(pickupWith.pickupAddress,'');
assert.ok(bill.includes('name="pickupAddress"'));assert.ok(bill.includes('version:pricedDelivery?3:registrationVersion(details)'));
console.log('PASS: optional pickup address, separate address drafts and safe request version.');

const {matchingAck}=await import('../js/register-client.js');
const payload={version:2,requestId:'a'.repeat(32),estimate:{reference:'VE-AAAAAAAA'}};
const ack={ok:true,version:1,status:'registered',reference:payload.estimate.reference,requestId:payload.requestId};
assert.equal(matchingAck(ack,payload),false);assert.equal(matchingAck({...ack,pickupAddressSaved:true},payload),true);assert.equal(matchingAck(ack,{...payload,version:1}),true);
console.log('PASS: pickup acknowledgement requires server confirmation while tracking retains v1 proof.');
