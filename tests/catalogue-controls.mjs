import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({});
vm.runInContext(read('js/product-repository.js').split('async function requestCatalogue()')[0]+'\n'+read('js/estimate-model.js').replace(/^export /gm,''),ctx);
const run=s=>vm.runInContext(s,ctx);
run(`const raw=[
 {id:'P001',brand:'Prince',unit:'piece',sizes:[{name:'20 mm',mrp:0},{name:'20 mm',mrp:25},{name:'25 mm',mrp:null}]},
 {id:'P002',brand:'Prince',unit:'piece',sizes:[],mrp:0},
 {id:'P003',brand:'Prince',unit:'piece',sizes:[],mrp:100},
 {id:'P004',brand:'Prince',unit:'piece',availability:'unavailable',sizes:[],mrp:100},
 {id:'P005',brand:'Prince',unit:'piece',sizes:[null,{name:'A',mrp:true},{name:'B',mrp:-1},{name:'C',mrp:'20.50'}]}
];const products=raw.map(p=>normalizeProduct(p.id,p));
const row={id:'P001',brand:'Prince',size:'20 mm',occurrence:0,unit:'piece',qty:2,price:0};
const priced={...row,occurrence:1,price:25};`);
for (const mode of ['inquire','disable','hide']){
  assert.equal(run(`validateCatalogueControls({schemaVersion:1,mrpMode:'${mode}'})`),mode);
  assert.equal(run(`priceRow(row,applyCatalogueControls(products,'${mode}'),true).blocked`),mode!=='inquire');
  assert.equal(run(`priceRow(priced,applyCatalogueControls(products,'${mode}'),true).amount`),5000);
  assert.equal(run(`applyCatalogueControls(products,'${mode}')[0].sizes.length`),3);
}
assert.equal(run("applyCatalogueControls(products,'hide').some(p=>p.id==='P002')"),false);
assert.equal(run("applyCatalogueControls(products,'hide').some(p=>p.id==='P003')"),true);
assert.equal(run("products[4].sizes[0].mrp"),0);assert.equal(run("products[4].sizes[1].mrp"),0);
assert.equal(run("products[4].sizes[2].mrp"),20.5);
for(const v of ['null','{}','{schemaVersion:2,mrpMode:"disable"}','{schemaVersion:1,mrpMode:"other"}','{schemaVersion:1,mrpMode:"disable",secret:"x"}'])assert.throws(()=>run('validateCatalogueControls('+v+')'));
assert.equal(run("priceRow({...row,id:'P004',size:'',price:100},applyCatalogueControls(products,'inquire'),true).blocked"),true);
console.log('Catalogue rules: three modes, stable duplicate-size identity, unsized products, malformed controls, invalid MRP and stock status passed.');
