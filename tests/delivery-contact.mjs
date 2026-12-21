import assert from 'node:assert/strict';
import {normalizePin,deliveryAddress,deliveryFieldIssues,clearDeliveryFields,legacyExactDelivery,ADDRESS_LIMIT} from '../js/delivery-contact.js';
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
assert.ok(bill.includes('clearDeliveryFields(details)'));
console.log('PASS: checkout wiring and existing address payload.');
