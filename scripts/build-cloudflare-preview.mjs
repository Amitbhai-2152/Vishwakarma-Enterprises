// Isolated review build. No source files or live configuration are changed.
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '.cloudflare-preview');
const pages = ['index.html','products.html','product.html','cart.html','track.html','complaint.html','terms.html','privacy.html','delivery.html','returns.html','offline.html'];
const images = ['logo.png','shop1.jpeg','shop2.jpeg','shop3.jpeg','app-icon.svg','app-icon-192.png','app-icon-512.png','app-icon-maskable.png','apple-touch-icon.png','product-placeholder.svg'];
const files = [...pages, ...images.map(name => 'images/'+name), 'manifest.json','service-worker.js','app-release.json','customer-complaint.js','customer-complaint.css','complaint-motion.js','intro/vishwakarma_enterprises_4k_intro_showcase.html','push/onesignal/OneSignalSDKWorker.js','data/catalogue-controls.json','data/delivery-settings.json','data/offers.json'];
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
writeFileSync(join(out,marker),'Generated review build; not production.\n');
for (const path of files) {
  const target = join(out,path);
  mkdirSync(dirname(target),{recursive:true});
  copyFileSync(join(root,path),target);
}
// Deactivate store actions only in the generated review copy, not source data.
const controlsFile = join(out,'data/catalogue-controls.json');
const controls = JSON.parse(readFileSync(controlsFile,'utf8'));
if (controls.schemaVersion !== 2) throw Error('Unexpected control schema');
Object.assign(controls,{orders:false,delivery:false,pickup:false,offers:false,install:false,tracking:false,announcement:false});
writeFileSync(controlsFile,JSON.stringify(controls,null,2)+'\n');
const banner = '<div role="status" style="padding:10px;text-align:center;background:#fff4d3;color:#512b00;font:600 14px system-ui">केवल परीक्षण — असली ऑर्डर न करें। / REVIEW ONLY — no real orders.</div>';
for (const path of pages) {
  const file = join(out,path);
  const html = readFileSync(file,'utf8');
  if (!/<body(?:\s[^>]*)?>/i.test(html)) throw Error('Missing body: '+path);
  writeFileSync(file,html.replace(/<body(?:\s[^>]*)?>/i,tag=>tag+banner));
}
writeFileSync(join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
writeFileSync(join(out,'_headers'),`/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(), microphone=(), camera=()
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store, must-revalidate
`);
writeFileSync(join(out,'_redirects'),'/ /index.html 302\n');
writeFileSync(join(out,'.assetsignore'),marker+'\n');
console.log('Review-only deployment prepared: '+files.length+' assets; checkout disabled; source untouched.');
