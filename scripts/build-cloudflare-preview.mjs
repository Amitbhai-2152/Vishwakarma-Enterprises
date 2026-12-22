// Dedicated TEST branch: Cloudflare preview is an inert notice, never a storefront.
// The working TEST deployment remains the canonical Netlify site.
import { existsSync, lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=join(root,'.cloudflare-preview');
const marker='.ve-test-cloudflare-preview';
if(process.env.WORKERS_CI_BRANCH==='main')throw Error('TEST preview cannot build main');
if(process.env.WORKERS_CI==='1'&&!process.env.WORKERS_CI_BRANCH)throw Error('TEST preview requires an identified non-main CI branch');
// No live activation variable or production config is read. No customer source is copied.
if(existsSync(out)){
  const stat=lstatSync(out);
  if(!stat.isDirectory()||stat.isSymbolicLink()||!existsSync(join(out,marker))||!lstatSync(join(out,marker)).isFile()||readFileSync(join(out,marker),'utf8')!=='VE TEST preview only\n')throw Error('Refusing to overwrite unrecognised preview directory');
  rmSync(out,{recursive:true});
}
mkdirSync(out,{recursive:true});
writeFileSync(join(out,marker),'VE TEST preview only\n');
writeFileSync(join(out,'index.html'),`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>TEST review only · Vishwakarma Enterprises</title></head>
<body><main><h1>TEST review only</h1><p>This Cloudflare preview is intentionally inactive. No checkout, customer tracking, data access, messages or notifications are available here.</p><p>Use the dedicated Netlify TEST website to verify fictional orders.</p><a href="https://vishwakarma-enterprises-test.netlify.app/">Open TEST website</a></main></body></html>\n`);
writeFileSync(join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
writeFileSync(join(out,'_headers'),`/*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store
  Content-Security-Policy: default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
`);
writeFileSync(join(out,'_redirects'),'/ /index.html 302\n');
writeFileSync(join(out,'.assetsignore'),marker+'\n');
console.log('TEST-only Cloudflare preview prepared; no storefront or production service assets.');
