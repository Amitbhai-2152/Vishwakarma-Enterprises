import assert from 'node:assert/strict';
import { mkdtempSync,mkdirSync,copyFileSync,readFileSync,readdirSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root=mkdtempSync(join(tmpdir(),'ve-test-preview-'));
try{
 mkdirSync(join(root,'scripts'));
 const src=fileURLToPath(new URL('../scripts/build-cloudflare-preview.mjs',import.meta.url));
 const build=join(root,'scripts','build-cloudflare-preview.mjs');copyFileSync(src,build);
 const out=join(root,'.cloudflare-preview');
 const run=branch=>spawnSync(process.execPath,[build],{env:{...process.env,WORKERS_CI:'1',WORKERS_CI_BRANCH:branch,VE_CLOUDFLARE_LIVE:'PUBLISH LIVE STOREFRONT'},encoding:'utf8'});
 assert.notEqual(run('main').status,0);
 assert.notEqual(run('').status,0);
 const first=run('ve-test-customer');assert.equal(first.status,0,first.stderr);
 assert.deepEqual(readdirSync(out).sort(),['.assetsignore','.ve-test-cloudflare-preview','_headers','_redirects','index.html','robots.txt']);
 const html=readFileSync(join(out,'index.html'),'utf8');assert.match(html,/TEST review only/);assert(!/<script|<form|manifest|serviceWorker|onesignal|script\.google\.com/i.test(html));
 assert.equal(run('phase16a-test-order-centre-sync').status,0);
 rmSync(out,{recursive:true});mkdirSync(out);writeFileSync(join(out,'unrelated.txt'),'preserve');assert.notEqual(run('ve-test-customer').status,0);assert.equal(readFileSync(join(out,'unrelated.txt'),'utf8'),'preserve');
 const cfg=JSON.parse(readFileSync(new URL('../wrangler.jsonc',import.meta.url),'utf8'));assert.equal(cfg.assets.directory,'./.cloudflare-preview');assert.deepEqual(cfg.previews,{});
 console.log('PASS: TEST-only inert preview, main/missing CI branch rejection, live switch ignored, safe output and unrelated-directory protection.');
}finally{rmSync(root,{recursive:true,force:true});}
