import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const groups={'index.html':0,'products.html':1,'product.html':1,'cart.html':2,'track.html':3,'complaint.html':4,'user-guide.html':4,'terms.html':4,'privacy.html':4,'delivery.html':4,'returns.html':4};
for(const [page,current] of Object.entries(groups)){
 const html=read(page);
 assert.equal((html.match(/class="ve-bottom-nav"/g)||[]).length,1,page);
 assert.match(html,/<body class="[^"]*ve-app-nav-page"/);
 assert.match(html,/<link rel="stylesheet" href="css\/app-navigation\.css\?v=21b1">/);
 const nav=html.match(/<nav class="ve-bottom-nav"[^>]*>([\s\S]*?)<\/nav>/)[1];
 const links=[...nav.matchAll(/<a href="([^"]+)"([^>]*)>(.*?)<\/a>/g)];
 assert.deepEqual(links.map(m=>m[1]),['index.html','products.html','cart.html','track.html',page==='index.html'?'#help':'index.html#help']);
 assert.deepEqual(links.map(m=>m[2].includes('aria-current')),Array.from({length:5},(_,i)=>i===current));
 for(const [i,m] of links.entries()){
  assert.match(m[3],/class="ve-nav-icon" aria-hidden="true"/);
  assert(m[3].includes(['होम','उत्पाद','पर्ची','ऑर्डर','मदद'][i]));
  assert(m[3].includes(['Home','Products','List','Orders','Help'][i]));
 }
 assert(!nav.includes('<script')&&!nav.includes('<form'));
}
for(const page of ['offline.html','order-notifications.html','order-notification-verify.html','register-demo.html'])assert(!read(page).includes('ve-bottom-nav'));
const css=read('css/app-navigation.css');
assert.match(css,/@media screen and \(max-width:768px\)/);
assert.match(css,/safe-area-inset-bottom/);
assert.match(css,/#ve-view,\.ve-app-nav-page.below #jump:not\(\[hidden\]\)/);
assert.match(css,/\.lesson-footer\{bottom:var\(--ve-nav-height\)/);
assert.match(css,/@media print/);
assert.match(css,/prefers-reduced-motion:no-preference/);
assert.match(css,/html\[lang="en"\]/);
assert(!read('css/home-refresh.css').includes('.ve-home .ve-bottom-nav{display:none}'));
console.log('PASS: 11 customer pages, 5 same-origin destinations, active states, bilingual labels, safe spacing and temporary-flow isolation.');
