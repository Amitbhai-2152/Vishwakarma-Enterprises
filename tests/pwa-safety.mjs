import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
const manifest=JSON.parse(fs.readFileSync(new URL('../manifest.json',import.meta.url),'utf8'));
assert.equal(manifest.name,'Vishwakarma Enterprises');
assert.equal(manifest.short_name,manifest.name);
assert.equal(manifest.id,'./');
assert.equal(manifest.scope,'./');
assert.equal(manifest.start_url,'./');
const expectedIcons = [...manifest.icons.map(icon=>[icon.src,Number(icon.sizes.split('x')[0])]),['images/apple-touch-icon.png',180]];
for(const [path,size] of expectedIcons){
  const png=fs.readFileSync(new URL('../'+path,import.meta.url));
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16),size);
  assert.equal(png.readUInt32BE(20),size);
}
for(const page of ['index.html','products.html','product.html','cart.html','track.html']){
  assert.match(fs.readFileSync(new URL('../'+page,import.meta.url),'utf8'), /rel="apple-touch-icon" href="images\/apple-touch-icon\.png"/);
}

for(const root of ['https://example.test/Vishwakarma-Enterprises/','https://example.test/','https://example.test/preview/commit/']){
  const handlers={}, deleted=[], requests=[], stored=new Map(), cachesByName=new Map([['another-project',new Map()],['ve-pwa:'+new URL(root).pathname+':old',new Map()],['ve-pwa:/unrelated/:old',new Map()]]);
  let online=true,claimed=false,skipped=false;
  const urlOf=x=>typeof x==='string'?x:x.url;
  const context={URL,Response,Set,Error,self:{registration:{scope:root},addEventListener:(n,fn)=>handlers[n]=fn,skipWaiting:async()=>{skipped=true},clients:{claim:async()=>{claimed=true}}},
    caches:{open:async n=>{if(!cachesByName.has(n))cachesByName.set(n,new Map());const m=cachesByName.get(n);return {put:async(k,v)=>{m.set(urlOf(k),v);stored.set(urlOf(k),v)},match:async k=>m.get(urlOf(k))}},
      keys:async()=>[...cachesByName.keys()],delete:async n=>{deleted.push(n);return cachesByName.delete(n)}},
    fetch:async (r,opts)=>{requests.push([urlOf(r),opts]);if(!online)throw Error('offline');return {ok:true,type:'basic',clone(){return this},label:urlOf(r)}}};
  vm.runInNewContext(source,context);
  const lifecycle=async n=>{let promise;handlers[n]({waitUntil:p=>promise=p});await promise;};
  await lifecycle('install');await lifecycle('activate');
  assert(skipped&&claimed);
  assert.deepEqual(deleted,['ve-pwa:'+new URL(root).pathname+':old']);
  assert(stored.has(root+'offline.html'));
  assert.equal(new URL(manifest.start_url,root+'manifest.json').href,root);
  assert.equal(new URL(manifest.icons[0].src,root+'manifest.json').href,root+'images/app-icon-192.png');
  const respond=(path,options={})=>{let promise;handlers.fetch({request:{url:new URL(path,root).href,method:'GET',mode:'cors',destination:'',cache:'default',...options},respondWith:p=>promise=p});return promise;};
  for(const path of ['cart.html','track.html?private=example','products.html']){
    assert.equal((await respond(path,{mode:'navigate'})).label,root+path);
    assert(!stored.has(root+path));
  }
  for(const path of ['js/bill.js','css/bill.css','data/offers.json','data/products.json','https://script.google.com/macros/s/example/exec','https://other.example/image.png']){
    assert.equal(respond(path),undefined);
  }
  assert.equal((await respond('js/bill.js',{destination:'script'})).label,root+'js/bill.js');
  assert.equal(requests.at(-1)[1].cache,'no-cache');
  assert.equal((await respond('css/bill.css',{destination:'style'})).label,root+'css/bill.css');
  assert.equal(requests.at(-1)[1].cache,'no-cache');
  assert.equal(respond('js/bill.js',{destination:'script',cache:'no-store'}),undefined);
  assert(!stored.has(root+'js/bill.js')&&!stored.has(root+'css/bill.css'));
  assert.equal(respond('cart.html',{method:'POST'}),undefined);
  assert.equal(respond('images/business-logo-original.png',{destination:'image',cache:'no-store'}),undefined);
  assert.equal(respond('images/business-logo-original.png?random=1',{destination:'image'}),undefined);
  if(new URL(root).pathname!=='/')assert.equal(respond('/unrelated/index.html',{mode:'navigate'}),undefined);
  assert.equal((await respond('images/business-logo-original.png',{destination:'image'})).label,root+'images/business-logo-original.png');
  online=false;
  assert.equal((await respond('cart.html',{mode:'navigate'})).label,root+'offline.html');
  assert.equal((await respond('track.html',{mode:'navigate'})).label,root+'offline.html');
  assert.equal((await respond('images/business-logo-original.png',{destination:'image'})).label,root+'images/business-logo-original.png');
  assert.equal(stored.size,2);
}
console.log('PWA safety: root, subfolder and preview scopes; isolated caches; no cached checkout/tracking/data; offline fallback passed.');
