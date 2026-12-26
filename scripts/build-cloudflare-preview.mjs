// Review by default. Live output requires the explicit production CI switch. No source changes.
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '.cloudflare-preview');
const live = process.env.VE_CLOUDFLARE_LIVE === 'PUBLISH LIVE STOREFRONT' &&
  process.env.WORKERS_CI === '1' && process.env.WORKERS_CI_BRANCH === 'main';
// Log statuses only, never environment values or credentials.
console.log('Activation checks: switch='+(!Object.hasOwn(process.env,'VE_CLOUDFLARE_LIVE')?'MISSING':process.env.VE_CLOUDFLARE_LIVE==='PUBLISH LIVE STOREFRONT'?'MATCH':'MISMATCH')+'; Cloudflare CI='+(process.env.WORKERS_CI==='1'?'MATCH':'MISSING_OR_MISMATCH')+'; main branch='+(process.env.WORKERS_CI_BRANCH==='main'?'MATCH':'MISSING_OR_MISMATCH'));
const oldOrigin = 'https://amitbhai-2152.github.io';
const newOrigin = 'https://vishwakarma-enterprises.navodaya2152.workers.dev';
const oldRoot = oldOrigin + '/Vishwakarma-Enterprises/';
const newRoot = newOrigin + '/';
const newAppId = live ? (process.env.VE_CLOUDFLARE_ONESIGNAL_APP_ID || '') : '';
if (newAppId && (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(newAppId) ||
  ['00000000-0000-0000-0000-000000000000','2bf9dc55-536d-4750-af42-7d2c1adca286'].includes(newAppId.toLowerCase()))) {
  throw Error('A separate valid OneSignal app ID is required for the new origin');
}
const pages = ['index.html','products.html','product.html','cart.html','track.html','order-notifications.html','order-notification-verify.html','complaint.html','terms.html','privacy.html','delivery.html','returns.html','offline.html','user-guide.html'];
const images = ['logo.png','shop1.jpeg','shop2.jpeg','shop3.jpeg','app-icon.svg','app-icon-192.png','app-icon-512.png','app-icon-maskable.png','apple-touch-icon.png','product-placeholder.svg'];
// Explicit, reviewed motion assets (not the original editable artwork).
const orderMotion = ['delivery-time','success-check','box','truck-delivery-service','truck-delivery-done'].map(name=>'images/order-motion/'+name+'.webp');
const guideImages = ['home','search','brands','product','size','add','delivery','complaint','delivery-time-still','success-check-still','box-still','truck-delivery-service-still','truck-delivery-done-still'].map(name=>'images/user-guide/'+name+'.webp');
const files = [...pages, ...orderMotion, ...guideImages, 'vendor/lottie-light-5.13.0.min.js', ...images.map(name => 'images/'+name), 'manifest.json','service-worker.js','app-release.json','customer-complaint.js','customer-complaint.css','complaint-motion.js','intro/vishwakarma_enterprises_4k_intro_showcase.html','push/onesignal/OneSignalSDKWorker.js','data/catalogue-controls.json','data/delivery-settings.json','data/offers.json'];
for (const [dir, extension] of [['js','.js'],['css','.css']]) {
  for (const name of readdirSync(join(root,dir))) {
    if (name.endsWith(extension)) files.push(dir+'/'+name);
  }
}
if (files.length > 20000) throw Error('Cloudflare file limit exceeded');
for (const path of files) {
  const src = join(root,path);
  const stat = lstatSync(src);
  if (!stat.isFile() || stat.isSymbolicLink() || realpathSync(src) !== resolve(src)) throw Error('Not a regular source file: '+path);
  if (stat.size > 25 * 1024 * 1024) throw Error('Cloudflare asset size limit exceeded: '+path);
}
// Refuse to clean a symlink or an unrelated directory.
const marker = '.ve-preview-generated';
if (existsSync(out)) {
  if (lstatSync(out).isSymbolicLink() || !existsSync(join(out,marker))) throw Error('Refusing to overwrite unrecognised preview directory');
  rmSync(out,{recursive:true});
}
mkdirSync(out,{recursive:true});
writeFileSync(join(out,marker),live?'Generated live build.\n':'Generated review build; not production.\n');
for (const path of files) {
  const target = join(out,path);
  mkdirSync(dirname(target),{recursive:true});
  copyFileSync(join(root,path),target);
}
// Change origin gates ONLY in generated live output; the Github checkout remains unchanged.
function edit(path, fn) {
  const file=join(out,path),original=readFileSync(file,'utf8');
  writeFileSync(file,fn(original));
}
function once(text, from, to) {
  if(text.split(from).length!==2)throw Error('Origin migration target changed: '+from);
  return text.replace(from,to);
}
if (live) {
  edit('js/register-config.js',s=>once(once(s,oldOrigin,newOrigin),String.raw`/^\/Vishwakarma-Enterprises\/(?:cart\.html)?$/i.test(page.pathname)`, "page.pathname==='/cart.html'"));
  edit('js/tracking-config.js',s=>once(once(s,oldOrigin,newOrigin),"const root='/Vishwakarma-Enterprises/';","const root='/';"));
  edit('customer-complaint.js',s=>once(once(s,oldOrigin,newOrigin),String.raw`/^\/Vishwakarma-Enterprises\/complaint\.html$/i.test(location.pathname)`,"location.pathname==='/complaint.html'"));
  edit('js/pwa.js',s=>once(once(s,oldOrigin,newOrigin),"root.pathname === '/Vishwakarma-Enterprises/'","root.pathname === '/'"));
  edit('js/notifications.js',s=>{
    s=once(once(s,oldOrigin,newOrigin),"root.pathname==='/Vishwakarma-Enterprises/'","root.pathname==='/'");
    // No SDK or browser prompt until an owner-configured separate app ID is available.
    return once(s,"production:{enabled:true,freePlanConfirmed:true,privacyReviewed:true,appId:'2bf9dc55-536d-4750-af42-7d2c1adca286'}",
      "production:{enabled:"+Boolean(newAppId)+",freePlanConfirmed:"+Boolean(newAppId)+",privacyReviewed:"+Boolean(newAppId)+",appId:"+JSON.stringify(newAppId)+"}");
  });
  edit('js/order-push-device.js',s=>once(s,'const ORDER_DEVICE_LIVE=false;','const ORDER_DEVICE_LIVE='+Boolean(newAppId==='25d16bf7-106c-49c4-a728-ea011b943504')+';'));
  for (const page of ['index.html','products.html'])edit(page,s=>s.replaceAll(oldRoot,newRoot));
  edit('index.html',s=>once(s,'rel="canonical" href="'+newRoot+'"','rel="canonical" href="'+newRoot+'index.html"'));
  writeFileSync(join(out,'sitemap.xml'),readFileSync(join(root,'sitemap.xml'),'utf8').replaceAll(oldRoot,newRoot).replace('<loc>'+newRoot+'</loc>','<loc>'+newRoot+'index.html</loc>'));
  writeFileSync(join(out,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+newRoot+'sitemap.xml\n');
} else {
// Deactivate store actions only in the generated review copy, not source data.
const controlsFile = join(out,'data/catalogue-controls.json');
const controls = JSON.parse(readFileSync(controlsFile,'utf8'));
if (controls.schemaVersion !== 2) throw Error('Unexpected control schema');
Object.assign(controls,{orders:false,delivery:false,pickup:false,offers:false,install:false,tracking:false,announcement:false});
writeFileSync(controlsFile,JSON.stringify(controls,null,2)+'\n');
// Only the generated REVIEW homepage receives a static design sample. Keep the real
// #ve-app hidden by install:false, with no live listener, manifest change or settings bypass.
edit('index.html',html=>{
  const top=html.match(/<!-- ve-install-top-start -->([\s\S]*?)<!-- ve-install-top-end -->/);
  if(!top)throw Error('Install preview design missing');
  const liveButton='<button type="button" class="ve-app-primary" data-app="primary" aria-controls="ve-app-guide" aria-expanded="false"></button>';
  const sample=once(top[1],liveButton,'<button type="button" class="ve-app-primary" disabled data-i18n="homeInstallPreviewAction">ऐप इंस्टॉल करें</button>');
  return once(html,'<!-- ve-install-preview-slot -->','<div class="ve-app-entry ve-install-promo ve-wrap" data-ve-install-review="true">'+sample+'<p class="ve-install-preview-note" data-i18n="homeInstallPreviewNote">केवल डिज़ाइन का पूर्वावलोकन · इंस्टॉलेशन बंद है।</p></div>');
});
const banner = '<div role="status" style="padding:10px;text-align:center;background:#fff4d3;color:#512b00;font:600 14px system-ui">केवल परीक्षण — असली ऑर्डर न करें। / REVIEW ONLY — no real orders.</div>';
for (const path of pages) {
  const file = join(out,path);
  const html = readFileSync(file,'utf8');
  if (!/<body(?:\s[^>]*)?>/i.test(html)) throw Error('Missing body: '+path);
  writeFileSync(file,html.replace(/<body(?:\s[^>]*)?>/i,tag=>tag+banner));
}
writeFileSync(join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
}
writeFileSync(join(out,'_headers'),`/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(), microphone=(), camera=()
  ${live?'':'X-Robots-Tag: noindex, nofollow\n  '}Cache-Control: no-store, must-revalidate
`);
writeFileSync(join(out,'_redirects'),'/ /index.html 302\n');
writeFileSync(join(out,'.assetsignore'),marker+'\n');
console.log((live?'Live output prepared for the exact approved host':'Review-only deployment prepared; checkout disabled')+': '+files.length+' assets; source untouched.');

