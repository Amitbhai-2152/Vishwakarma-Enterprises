import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const base='https://amitbhai-2152.github.io/Vishwakarma-Enterprises/';
const pages=['index.html','products.html'];
const urls=[base,base+'products.html'];
const locs=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert.deepEqual(locs,urls);
assert(read('robots.txt').includes('Sitemap: '+base+'sitemap.xml'));
for(const [i,p] of pages.entries()){
  const head=read(p).split('</head>')[0];
  assert.equal([...head.matchAll(/rel="canonical"/g)].length,1);
  assert(head.includes('rel="canonical" href="'+urls[i]+'"'));
  assert(head.includes('property="og:url" content="'+urls[i]+'"'));
  assert(head.includes('name="description"'));
  assert(!/noindex/i.test(head));
}
const schema=JSON.parse(read('index.html').match(/<script type="application\/ld\+json" id="local-business-schema">([^<]+)<\/script>/)[1]);
assert.equal(schema['@type'],'HardwareStore');
assert.equal(schema.url,base);
assert.equal(schema.image,base+'images/business-logo-original.png');
assert.equal(schema.address.addressRegion,'Bihar');
for(const p of ['cart.html','track.html','product.html','offline.html']) assert(/<meta name="robots" content="noindex/i.test(read(p)),p);
const translations=read('js/translations.js');
assert(translations.includes('Hardware Store in Kajpa, Rafiganj'));
assert(translations.includes('catalogueSeoTitle:'));
const app=read('js/app.js');
for(const mode of ['canonical','noindex']){
  const writes=[];
  const ctx=vm.createContext({
    document:{addEventListener(){},querySelector(selector){if(mode==='canonical'&&selector.includes('canonical'))return {href:base};if(mode==='noindex'&&selector.includes('robots'))return {content:'noindex,nofollow'};return null;},head:{querySelector(){return null;},appendChild(){}} ,createElement(){return {setAttribute(k,v){writes.push([k,v]);}}}},
    location:{get href(){throw Error('Private or duplicate URL must not enter metadata');}}
  });
  vm.runInContext(app+'\nsetProductionSEO();',ctx);
  assert(!writes.some(([k,v])=>/canonical|og:url/.test(v)));
}
console.log('SEO PASS: two canonical pages, correct sitemap, hardware-store schema, bilingual title, noindex safety and static canonical guard.');
