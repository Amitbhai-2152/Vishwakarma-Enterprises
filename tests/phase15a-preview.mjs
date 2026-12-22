import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, copyFileSync, cpSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const base = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixture = mkdtempSync(join(tmpdir(),'ve-preview-'));
try {
  for (const path of ['js','css','data','intro','push','images']) cpSync(join(base,path),join(fixture,path),{recursive:true});
  for (const path of ['index.html','products.html','product.html','cart.html','track.html','complaint.html','terms.html','privacy.html','delivery.html','returns.html','offline.html','manifest.json','service-worker.js','app-release.json','customer-complaint.js','customer-complaint.css','complaint-motion.js']) copyFileSync(join(base,path),join(fixture,path));
  // Fixture-only stand-ins for assets not present in a text-only audit checkout.
  for (const name of ['logo.png','shop1.jpeg','shop2.jpeg','shop3.jpeg','app-icon.svg']) {
    const file=join(fixture,'images',name);
    if(!existsSync(file)) writeFileSync(file,'fixture');
  }
  mkdirSync(join(fixture,'scripts'));copyFileSync(join(base,'scripts/build-cloudflare-preview.mjs'),join(fixture,'scripts/build-cloudflare-preview.mjs'));
  writeFileSync(join(fixture,'private-secret.txt'),'not public');
  const original=readFileSync(join(fixture,'data/catalogue-controls.json'),'utf8');
  const run=()=>spawnSync(process.execPath,[join(fixture,'scripts/build-cloudflare-preview.mjs')],{encoding:'utf8'});
  const out=join(fixture,'.cloudflare-preview');
  assert.equal(run().status,0);
  assert.equal(run().status,0,'repeat build should be safe');
  assert.equal(readFileSync(join(fixture,'data/catalogue-controls.json'),'utf8'),original);
  const controls=JSON.parse(readFileSync(join(out,'data/catalogue-controls.json'),'utf8'));
  for(const key of ['orders','delivery','pickup','offers','install','tracking','announcement']) assert.equal(controls[key],false);
  assert.match(readFileSync(join(out,'index.html'),'utf8'),/REVIEW ONLY/);
  assert.match(readFileSync(join(out,'_headers'),'utf8'),/X-Robots-Tag: noindex/);
  assert.match(readFileSync(join(out,'_redirects'),'utf8'),/^\/ \/index\.html 302/);
  for(const path of ['private-secret.txt','register-demo.html','apps-script','tests','scripts','sitemap.xml']) assert.equal(existsSync(join(out,path)),false,path);
  for(const path of ['js/register-config.js','js/tracking-config.js','js/notifications.js','customer-complaint.js']) assert.equal(readFileSync(join(out,path),'utf8'),readFileSync(join(fixture,path),'utf8'));
  rmSync(join(fixture,'images/logo.png'));
  assert.notEqual(run().status,0,'missing asset must fail before deploy');
  console.log('PASS review build, isolation, repeat build, source preservation, missing asset guard');
} finally {rmSync(fixture,{recursive:true,force:true});}
