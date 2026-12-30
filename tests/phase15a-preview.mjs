import assert from 'node:assert/strict';
import vm from 'node:vm';
import { mkdtempSync, mkdirSync, copyFileSync, cpSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const base = join(dirname(fileURLToPath(import.meta.url)), '..');
const customerTest=spawnSync(process.execPath,[join(base,'tests/customer-firebase-enrollment.mjs')],{encoding:'utf8'});
assert.equal(customerTest.status,0,customerTest.stdout+customerTest.stderr);
const fixture = mkdtempSync(join(tmpdir(),'ve-preview-'));
try {
  for (const path of ['js','css','data','intro','push','images','vendor','fonts']) cpSync(join(base,path),join(fixture,path),{recursive:true});
  for (const path of ['index.html','products.html','product.html','cart.html','track.html','order-notifications.html','order-notification-verify.html','firebase-notifications.html','complaint.html','terms.html','privacy.html','delivery.html','returns.html','offline.html','user-guide.html','manifest.json','service-worker.js','app-release.json','customer-complaint.js','customer-complaint.css','complaint-motion.js','sitemap.xml']) copyFileSync(join(base,path),join(fixture,path));
  // Fixture-only stand-ins for assets not present in a text-only audit checkout.
  for (const name of ['logo.png','shop1.jpeg','shop2.jpeg','shop3.jpeg','app-icon.svg']) {
    const file=join(fixture,'images',name);
    if(!existsSync(file)) writeFileSync(file,'fixture');
  }
  mkdirSync(join(fixture,'scripts'));for(const file of ['build-cloudflare-preview.mjs','shop-payment-review.mjs','shop-payment-review.css','shop-share-review.mjs','staff-sale-live.mjs','firebase-consent-review.html','firebase-consent-review.mjs','firebase-consent-review.css'])copyFileSync(join(base,'scripts',file),join(fixture,'scripts',file));
  writeFileSync(join(fixture,'private-secret.txt'),'not public');
  writeFileSync(join(fixture,'images/order-motion/unapproved.json'),'not public');
  const motion=['delivery-time','success-check','box','truck-delivery-service','truck-delivery-done'].map(n=>'images/order-motion/'+n+'.webp').concat('vendor/lottie-light-5.13.0.min.js');
  const checkMotion=()=>{
    assert(existsSync(join(out,'user-guide.html')));
    for(const path of ['fonts/eczar-bold.woff','fonts/eczar-OFL.txt'])assert.deepEqual(readFileSync(join(out,path)),readFileSync(join(fixture,path)),path);
    for(const name of ['home','search','brands','product','size','add','delivery','complaint','delivery-time-still','success-check-still','box-still','truck-delivery-service-still','truck-delivery-done-still']){const path='images/user-guide/'+name+'.webp';assert.deepEqual(readFileSync(join(out,path)),readFileSync(join(fixture,path)),path);}
    assert(existsSync(join(out,'js/user-guide.js')));assert(existsSync(join(out,'css/user-guide.css')));
    for(const path of motion) assert.deepEqual(readFileSync(join(out,path)),readFileSync(join(fixture,path)),path);
    assert(!existsSync(join(out,'images/order-motion/unapproved.json')));
  };
  const original=readFileSync(join(fixture,'data/catalogue-controls.json'),'utf8');
  const env={...process.env,VE_CLOUDFLARE_LIVE:'',VE_STAFF_SALE_PAYMENT_LIVE:'',VE_CLOUDFLARE_ONESIGNAL_APP_ID:'',VE_CUSTOMER_FCM_OWNER_ACCEPTANCE:'',VE_CUSTOMER_FCM_PUBLIC_RELEASE:'',WORKERS_CI:'',WORKERS_CI_BRANCH:''};
  const run=(extra={})=>spawnSync(process.execPath,[join(fixture,'scripts/build-cloudflare-preview.mjs')],{encoding:'utf8',env:{...env,...extra}});
  const out=join(fixture,'.cloudflare-preview');
  const releaseFiles=['index.html','products.html','app-release.json'];
  const originalReleaseFiles=releaseFiles.map(path=>readFileSync(join(fixture,path),'utf8'));
  const sourceRelease=JSON.parse(originalReleaseFiles[2]).version;
  const checkRelease=expected=>{
    const actualRelease=JSON.parse(readFileSync(join(out,'app-release.json'),'utf8')).version;
    for (const page of releaseFiles.slice(0,2)){
      const html=readFileSync(join(out,page),'utf8');
      const markers=[...html.matchAll(/<script defer src="js\/app-updates\.js\?[^"]+" data-release="([^"]+)"><\/script>/g)];
      assert.equal(markers.length,1,page);
      assert.equal(markers[0][1],actualRelease,page+' release marker must match manifest');
    }
    assert.equal(actualRelease,expected);
    for (let i=0;i<releaseFiles.length;i++)assert.equal(readFileSync(join(fixture,releaseFiles[i]),'utf8'),originalReleaseFiles[i]);
  };
  assert.equal(run().status,0);
  checkRelease(sourceRelease);
  assert.equal(run().status,0,'repeat build should be safe');
  checkMotion();
  assert.equal(readFileSync(join(fixture,'data/catalogue-controls.json'),'utf8'),original);
  const controls=JSON.parse(readFileSync(join(out,'data/catalogue-controls.json'),'utf8'));
  for(const key of ['orders','delivery','pickup','offers','install','tracking','announcement']) assert.equal(controls[key],false);
  assert.match(readFileSync(join(out,'index.html'),'utf8'),/REVIEW ONLY/);
  assert.match(readFileSync(join(out,'index.html'),'utf8'),/href="firebase-consent-review.html"/);
  assert.match(readFileSync(join(out,'firebase-consent-review.html'),'utf8'),/connect-src 'none'; worker-src 'none'/);
  assert(existsSync(join(out,'firebase-notifications.html')));const builtConfig=vm.createContext({});vm.runInContext(readFileSync(join(out,'push/firebase/config.js'),'utf8'),builtConfig);
  assert.equal(builtConfig.VE_CUSTOMER_FCM.enabled,false);assert.equal(builtConfig.VE_CUSTOMER_FCM.releaseApproved,false);
  assert.equal(builtConfig.veCustomerFcmConfig('https://vishwakarma-enterprises.navodaya2152.workers.dev','/firebase-notifications.html'),null);
  assert.equal(builtConfig.veCustomerFcmConfig('https://vishwakarma-enterprises.navodaya2152.workers.dev','/push/firebase/firebase-messaging-sw.js'),null);
  assert(!readFileSync(join(out,'js/firebase-consent-review.js'),'utf8').includes('fetch('));

  const reviewHome=readFileSync(join(out,'index.html'),'utf8');
  assert.equal((reviewHome.match(/id="ve-app"/g)||[]).length,1);
  const sample=reviewHome.match(/data-ve-install-review="true"[^>]*>([\s\S]*?)<p class="ve-install-preview-note"/);
  assert(sample,'visual install card present in generated review HTML');
  assert.match(sample[1],/<button type="button" class="ve-app-primary" disabled data-i18n="homeInstallPreviewAction">/);
  assert(!sample[1].includes('data-app='),'sample has no live install handler');
  assert(!readFileSync(join(fixture,'index.html'),'utf8').includes('data-ve-install-review="true"'));
  assert.equal(readFileSync(join(out,'js/pwa.js'),'utf8'),readFileSync(join(fixture,'js/pwa.js'),'utf8'));

  const orderReview=readFileSync(join(out,'track-review.html'),'utf8');
  const orderSample=readFileSync(join(out,'js/order-review.js'),'utf8');
  assert.match(orderReview,/REVIEW ONLY/);assert.match(orderReview,/connect-src 'none'/);
  assert.match(orderReview,/js\/order-review.js/);assert(!orderReview.includes('js/pwa.js'));
  assert(!orderReview.includes('href="tel:'));assert(!orderReview.includes('js/order-tracking.js'));
  assert.equal(spawnSync(process.execPath,['--check','--input-type=module'],{input:orderSample,encoding:'utf8'}).status,0);
  assert.match(orderSample,/const store=sampleStore;/);assert.match(orderSample,/const orderPilot=samplePilot;/);
  assert(!/createTransport|createTrackingStore|createOrderPilot|navigator\.clipboard|from '\.\/(?:tracking-client|tracking-config|order-push-pilot)/.test(orderSample));
  assert.match(orderSample,/const localStorage=\{getItem:k=>memory.get/);
  assert.match(readFileSync(join(out,'track.html'),'utf8'),/href="track-review.html"/);
  assert.equal(readFileSync(join(out,'js/order-tracking.js'),'utf8'),readFileSync(join(fixture,'js/order-tracking.js'),'utf8'));
  const cartReview=readFileSync(join(out,'cart-review.html'),'utf8');
  const cartSample=readFileSync(join(out,'js/cart-review.js'),'utf8');
  assert.match(cartReview,/REVIEW ONLY/);assert.match(cartReview,/connect-src 'none'/);
  assert.match(cartReview,/js\/cart-review.js/);assert(!cartReview.includes('js/pwa.js'));assert(!cartReview.includes('js/slip.js'));assert(!cartReview.includes('js/bill.js'));
  const demoReview=readFileSync(join(out,'js/offer-demo-review.js'),'utf8');
  assert.match(cartSample,/offer-demo-review\.js/);assert.equal((demoReview.match(/"id":"DEMO-\d{2}"/g)||[]).length,10);
  assert.match(cartSample,/const staffAllowed=false;/);assert(!cartSample.includes('await handoff.submit('));
  assert.match(cartSample,/const demo=true;/);assert.match(cartSample,/const registerDemo=true;/);
  assert.match(cartSample,/products:demoProducts\(\),controls:/);
  assert.match(cartSample,/response=await demoRegistration/);assert(!cartSample.includes('await sendRegistration('));assert(!cartSample.includes('https://wa.me/'));assert(!cartSample.includes('href="tel:'));
  assert(!cartSample.includes('trackingStore=createTrackingStore('));assert(!cartSample.includes('await getStoreControls(true)'));
  assert.equal(spawnSync(process.execPath,['--check','--input-type=module'],{input:cartSample,encoding:'utf8'}).status,0);
  assert.equal(readFileSync(join(out,'js/bill.js'),'utf8'),readFileSync(join(fixture,'js/bill.js'),'utf8'));
  const paymentHtml=readFileSync(join(out,'cart-payment-review.html'),'utf8');
  const paymentJs=readFileSync(join(out,'js/cart-payment-review.js'),'utf8');
  assert.match(paymentHtml,/STAFF-23456789/);assert.match(paymentHtml,/connect-src 'none'/);
  assert.match(paymentJs,/staffAllowed=true/);assert.match(paymentJs,/staff.active&&stage===2/);
  assert.match(paymentJs,/payment=blankPayment\(\)/);assert.match(paymentJs,/paymentPrintLines/);
  assert(!paymentJs.includes('await handoff.submit('));assert(!paymentJs.includes('await sendRegistration('));
  assert(!paymentJs.includes('staff-price-handoff.js'));assert(!paymentJs.includes('https://wa.me/'));
  assert.equal(spawnSync(process.execPath,['--check','--input-type=module'],{input:paymentJs,encoding:'utf8'}).status,0);
  assert.match(readFileSync(join(out,'js/bill-payment-review-pdf.js'),'utf8'),/b.paymentLines/);
  assert(!cartSample.includes('paymentPanel(info)'));
  assert.match(paymentJs,/shareCustomerNumber\(normalizeMobile\(details.mobile\)\)/);
  assert.match(paymentJs,/preparedShare.key!==shareSnapshot\(\)/);
  assert.match(paymentJs,/navigator.share\(\{files:preparedShare.files/);
  assert.match(paymentJs,/Open customer WhatsApp · disabled in TEST/);
  assert.match(paymentJs,/shareSnapshot\(\)!==key/);
  assert.match(readFileSync(join(out,'js/bill-payment-review-pdf.js'),'utf8'),/format==='jpg'\?sheets/);
  assert(!cartSample.includes('billSharePanel'));
  const saleHtml=readFileSync(join(out,'cart-sale-review.html'),'utf8'),saleJs=readFileSync(join(out,'js/cart-sale-review.js'),'utf8');
  assert.match(saleHtml,/connect-src 'none'/);assert.match(saleJs,/SAMPLE PAYMENT/);
  assert.match(saleJs,/staffAllowed=true/);assert.match(saleJs,/paymentAvailable:code==='STAFF-23456789'/);
  assert(!saleJs.includes('https://wa.me/'));assert(!saleJs.includes('await handoff.submit('));assert(!saleJs.includes('await sendRegistration('));assert(!saleJs.includes('staff-price-handoff.js'));
  assert.match(saleJs,/validSaleAck\(result,estimate.number,total,paid\)/);
  assert.match(saleJs,/salePrintKey!==JSON.stringify\(saleLines\(\)\)/);
  assert.equal(spawnSync(process.execPath,['--check','--input-type=module'],{input:saleJs,encoding:'utf8'}).status,0);



  assert.match(readFileSync(join(out,'cart.html'),'utf8'),/href="cart-review.html"/);
  assert.match(readFileSync(join(out,'_headers'),'utf8'),/X-Robots-Tag: noindex/);
  assert.match(readFileSync(join(out,'_redirects'),'utf8'),/^\/ \/index\.html 302/);
  for(const path of ['private-secret.txt','register-demo.html','apps-script','tests','scripts','sitemap.xml']) assert.equal(existsSync(join(out,path)),false,path);
  for(const path of ['js/register-config.js','js/tracking-config.js','js/notifications.js','customer-complaint.js']) assert.equal(readFileSync(join(out,path),'utf8'),readFileSync(join(fixture,path),'utf8'));
  const live={VE_CLOUDFLARE_LIVE:'PUBLISH LIVE STOREFRONT',WORKERS_CI:'1',WORKERS_CI_BRANCH:'main'};
  assert.equal(run({...live,WORKERS_CI_BRANCH:'review',VE_STAFF_SALE_PAYMENT_LIVE:'ENABLE STAFF SALE PAYMENT'}).status,0);
  assert.equal(readFileSync(join(out,'js/bill.js'),'utf8'),readFileSync(join(fixture,'js/bill.js'),'utf8'));
  assert.match(readFileSync(join(out,'index.html'),'utf8'),/REVIEW ONLY/);
  assert.equal(run({...live,WORKERS_CI:''}).status,0);
  assert.match(readFileSync(join(out,'index.html'),'utf8'),/REVIEW ONLY/);
  const result=run(live);assert.equal(result.status,0,result.stderr);
  checkRelease(sourceRelease);
  checkMotion();
  assert.equal(readFileSync(join(out,'data/catalogue-controls.json'),'utf8'),original);
  assert.doesNotMatch(readFileSync(join(out,'index.html'),'utf8'),/REVIEW ONLY/);
  assert(!existsSync(join(out,'cart-review.html')));assert(!existsSync(join(out,'js/cart-review.js')));assert(!existsSync(join(out,'js/offer-demo-review.js')));assert(!readFileSync(join(out,'cart.html'),'utf8').includes('cart-review.html'));
  for(const path of ['cart-payment-review.html','js/cart-payment-review.js','js/offer-demo-payment-review.js','js/shop-payment-review.js','js/bill-payment-review-pdf.js','css/shop-payment-review.css','cart-sale-review.html','js/cart-sale-review.js','js/bill-sale-pdf.js','js/offer-demo-sale-review.js','css/staff-sale.css'])assert(!existsSync(join(out,path)),path);
  assert(!existsSync(join(out,'track-review.html')));assert(!existsSync(join(out,'js/order-review.js')));
  assert(!readFileSync(join(out,'track.html'),'utf8').includes('track-review.html'));
  const liveHome=readFileSync(join(out,'index.html'),'utf8');
  assert(!liveHome.includes('data-ve-install-review="true"'),'visual-only sample never ships to live output');
  assert(!liveHome.includes('firebase-consent-review.html'));
  for(const p of ['firebase-notifications.html','push/firebase/config.js','push/firebase/firebase-messaging-sw.js','js/customer-firebase-core.js','js/customer-firebase-consent.js','css/customer-firebase-consent.css'])assert(!existsSync(join(out,p)),p+' must not ship to default live output');
  for(const p of ['firebase-consent-review.html','js/firebase-consent-review.js','css/firebase-consent-review.css'])assert(!existsSync(join(out,p)),p+' must never ship to live output');

  assert.match(liveHome,/<div id="ve-app" class="ve-app-entry ve-install-promo ve-wrap" hidden>/);
  assert.equal(JSON.parse(readFileSync(join(out,'data/catalogue-controls.json'),'utf8')).install,JSON.parse(original).install);

  assert.doesNotMatch(readFileSync(join(out,'_headers'),'utf8'),/X-Robots-Tag/);
  assert.match(readFileSync(join(out,'sitemap.xml'),'utf8'),/vishwakarma-enterprises.navodaya2152.workers.dev/);
  assert.match(readFileSync(join(out,'js/notifications.js'),'utf8'),/production:\{enabled:false/);
  const loadModule=async path=>import('data:text/javascript;base64,'+Buffer.from(readFileSync(join(out,path),'utf8')).toString('base64'));
  const reg=await loadModule('js/register-config.js'),track=await loadModule('js/tracking-config.js');
  const origin='https://vishwakarma-enterprises.navodaya2152.workers.dev';
  assert.equal(reg.isProductionRegisterPage(new URL(origin+'/cart.html')),true);
  assert.equal(track.productionPage(new URL(origin+'/track.html'),'track'),true);
  for(const base of ['https://preview-vishwakarma-enterprises.navodaya2152.workers.dev','https://amitbhai-2152.github.io','https://vishwakarma-enterprises-test.netlify.app']) {
    assert.equal(reg.isProductionRegisterPage(new URL(base+'/cart.html')),false);
    assert.equal(track.productionPage(new URL(base+'/track.html'),'track'),false);
  }
  assert.equal(track.productionPage(new URL(origin+'/track.html?test=1'),'track'),false);
  assert.notEqual(run({...live,VE_CLOUDFLARE_ONESIGNAL_APP_ID:'2bf9dc55-536d-4750-af42-7d2c1adca286'}).status,0);
  assert.equal(run({...live,VE_CLOUDFLARE_ONESIGNAL_APP_ID:'12345678-1234-1234-1234-123456789abc'}).status,0);
  assert.match(readFileSync(join(out,'js/notifications.js'),'utf8'),/production:\{enabled:true/);
  assert.match(readFileSync(join(out,'js/order-push-device.js'),'utf8'),/ORDER_DEVICE_LIVE=false/);
  assert.equal(run({...live,VE_CLOUDFLARE_ONESIGNAL_APP_ID:'25d16bf7-106c-49c4-a728-ea011b943504'}).status,0);
  assert.match(readFileSync(join(out,'js/order-push-device.js'),'utf8'),/ORDER_DEVICE_LIVE=true/);
  // Compare all existing generated bytes with and without the owner-only acceptance switch.
  const snapshot=(dir,relative='')=>{
    const rows=new Map();
    for(const item of readdirSync(dir,{withFileTypes:true})){
      const rel=relative+item.name,path=join(dir,item.name);
      if(item.isDirectory())for(const [key,value] of snapshot(path,rel+'/'))rows.set(key,value);
      else rows.set(rel,readFileSync(path));
    }
    return rows;
  };
  const baseline=snapshot(out),ownerLive={...live,VE_CLOUDFLARE_ONESIGNAL_APP_ID:'25d16bf7-106c-49c4-a728-ea011b943504',VE_CUSTOMER_FCM_OWNER_ACCEPTANCE:'ENABLE OWNER FCM ACCEPTANCE'};
  assert.notEqual(run({...ownerLive,VE_CLOUDFLARE_ONESIGNAL_APP_ID:''}).status,0);
  assert.notEqual(run({...ownerLive,VE_CLOUDFLARE_ONESIGNAL_APP_ID:'12345678-1234-1234-1234-123456789abc'}).status,0);
  assert.equal(run(ownerLive).status,0);
  const ownerOutput=snapshot(out),expectedNew=['firebase-notifications.html','push/firebase/config.js','push/firebase/firebase-messaging-sw.js','js/customer-firebase-core.js','js/customer-firebase-consent.js','css/customer-firebase-consent.css'];
  assert.deepEqual([...ownerOutput.keys()].filter(k=>!baseline.has(k)).sort(),expectedNew.sort());
  for(const [p,bytes] of baseline)assert.deepEqual(ownerOutput.get(p),bytes,'existing production asset changed: '+p);
  const ownerConfig=vm.createContext({});vm.runInContext(readFileSync(join(out,'push/firebase/config.js'),'utf8'),ownerConfig);
  assert.equal(ownerConfig.VE_CUSTOMER_FCM.enabled,true);assert.equal(ownerConfig.VE_CUSTOMER_FCM.releaseApproved,true);assert.equal(ownerConfig.VE_CUSTOMER_FCM.ownerAcceptance,true);
  const ownerOrigin='https://vishwakarma-enterprises.navodaya2152.workers.dev';
  assert(ownerConfig.veCustomerFcmConfig(ownerOrigin,'/firebase-notifications.html').ownerAcceptance);assert(ownerConfig.veCustomerFcmConfig(ownerOrigin,'/push/firebase/firebase-messaging-sw.js').ownerAcceptance);
  assert.equal(ownerConfig.veCustomerFcmConfig('https://preview.invalid','/firebase-notifications.html'),null);
  assert.equal(ownerConfig.veCustomerFcmConfig(ownerOrigin,'/'),null);
  assert(!readFileSync(join(out,'index.html'),'utf8').includes('firebase-notifications.html'));
  assert(!readFileSync(join(out,'sitemap.xml'),'utf8').includes('firebase-notifications.html'));
  const originalConfig=vm.createContext({});vm.runInContext(readFileSync(join(fixture,'push/firebase/config.js'),'utf8'),originalConfig);
  assert.equal(originalConfig.VE_CUSTOMER_FCM.enabled,false);assert.equal(originalConfig.VE_CUSTOMER_FCM.releaseApproved,false);
  assert.equal(run({...ownerLive,WORKERS_CI_BRANCH:'review'}).status,0);
  const previewConfig=vm.createContext({});vm.runInContext(readFileSync(join(out,'push/firebase/config.js'),'utf8'),previewConfig);
  assert.equal(previewConfig.VE_CUSTOMER_FCM.enabled,false);assert.equal(previewConfig.VE_CUSTOMER_FCM.releaseApproved,false);
  const publicLive={...ownerLive,VE_CUSTOMER_FCM_OWNER_ACCEPTANCE:'',VE_CUSTOMER_FCM_PUBLIC_RELEASE:'ENABLE CUSTOMER FCM CONSENT'};
  assert.notEqual(run({...publicLive,VE_CUSTOMER_FCM_OWNER_ACCEPTANCE:ownerLive.VE_CUSTOMER_FCM_OWNER_ACCEPTANCE}).status,0);
  assert.notEqual(run({...publicLive,VE_CLOUDFLARE_ONESIGNAL_APP_ID:''}).status,0);
  assert.equal(run(publicLive).status,0);
  const publicOutput=snapshot(out),publicConfig=vm.createContext({});vm.runInContext(readFileSync(join(out,'push/firebase/config.js'),'utf8'),publicConfig);
  assert.equal(publicConfig.VE_CUSTOMER_FCM.enabled,true);assert.equal(publicConfig.VE_CUSTOMER_FCM.releaseApproved,true);assert.equal(publicConfig.VE_CUSTOMER_FCM.ownerAcceptance,false);
  assert.equal(publicConfig.veCustomerFcmConfig(ownerOrigin,'/firebase-notifications.html').ownerAcceptance,false);
  assert.deepEqual([...publicOutput.keys()].filter(k=>!baseline.has(k)).sort(),expectedNew.sort());
  const firebaseLink="<section id=\"ve-firebase-settings\" class=\"ve-push-settings\" aria-labelledby=\"ve-firebase-title\"><h2 id=\"ve-firebase-title\">दुकान के ऑफ़र की सूचनाएँ</h2><p>Firebase से वैकल्पिक ऑफ़र सूचनाएँ पाएँ या उन्हें बंद करें। आपकी मौजूदा ऑर्डर सूचना सेटिंग अलग है।</p><a href=\"firebase-notifications.html\">Firebase सूचना सेटिंग</a></section>";
  assert.equal(publicOutput.get('index.html').toString().split(firebaseLink).length,2);
  assert.equal(publicOutput.get('index.html').toString().replace(firebaseLink,''),baseline.get('index.html').toString());
  for(const [p,bytes] of baseline)if(p!=='index.html')assert.deepEqual(publicOutput.get(p),bytes,'existing production asset changed: '+p);
  assert.equal(run({...publicLive,WORKERS_CI_BRANCH:'review'}).status,0);
  const privateConfig=vm.createContext({});vm.runInContext(readFileSync(join(out,'push/firebase/config.js'),'utf8'),privateConfig);assert.equal(privateConfig.VE_CUSTOMER_FCM.enabled,false);
  assert.equal(run({...ownerLive,VE_CUSTOMER_FCM_OWNER_ACCEPTANCE:''}).status,0);assert.deepEqual(snapshot(out),baseline);

  const {verifyTap}=await import(new URL('file://'+join(out,'js/order-push-verify.js')).href);
  const id='b1111111-2222-4333-8444-555555555555',ticket='a'.repeat(64),proof='b'.repeat(64),key='ve-order-push-ticket:'+id;
  const page={origin,pathname:'/order-notification-verify.html',search:'',hash:'#'+id+':'+proof};
  const records=new Map([[key,JSON.stringify({ticket,expires:Date.now()+100000})]]);
  const storage={getItem:k=>records.get(k)||null,removeItem:k=>records.delete(k)};
  let calls=0,cleared=false;
  const fetcher=async (url,opts)=>{calls++;assert.equal(cleared,true);const body=JSON.parse(opts.body);assert.deepEqual(body,{version:1,mode:'PRODUCTION',action:'push_confirm_tap',challengeId:id,browserTicket:ticket,tapProof:proof});assert.equal(opts.referrerPolicy,'no-referrer');return {ok:true,json:async()=>({ok:true,version:1,mode:'PRODUCTION',state:'ACTIVE'})};};
  const opts={page,storage,fetcher,clearFragment:()=>{cleared=true;},wait:async()=>{}};
  assert.equal(await verifyTap({...opts,page:{...page,origin:'https://example.com'}}),'UNAVAILABLE');assert.equal(calls,0);
  assert.equal(await verifyTap(opts),'ACTIVE');assert.equal(calls,1);assert(!records.has(key));
  assert.equal(await verifyTap(opts),'UNAVAILABLE');assert.equal(calls,1);
  records.set(key,JSON.stringify({ticket,expires:Date.now()-1000}));assert.equal(await verifyTap(opts),'UNAVAILABLE');assert.equal(calls,1);
  assert.equal(run().status,0);
  assert.match(readFileSync(join(out,'js/order-push-device.js'),'utf8'),/ORDER_DEVICE_LIVE=false/);
  assert.match(readFileSync(join(out,'index.html'),'utf8'),/REVIEW ONLY/);
  assert.equal(run({...live,VE_STAFF_SALE_PAYMENT_LIVE:'ENABLE STAFF SALE PAYMENT'}).status,0);
  checkRelease(sourceRelease+'.staff2');
  const liveSale=readFileSync(join(out,'js/bill.js'),'utf8');
  assert.match(liveSale,/saleCapable=r.paymentAvailable===true/);assert.match(liveSale,/handoff.completeSale/);assert.match(liveSale,/https:\/\/wa.me\//);
  assert.match(readFileSync(join(out,'js/staff-price-handoff.js'),'utf8'),/action:'completeSale'/);
  assert(!existsSync(join(out,'cart-sale-review.html')));assert(!existsSync(join(out,'cart-payment-review.html')));
  assert.equal(spawnSync(process.execPath,['--check','--input-type=module'],{input:liveSale,encoding:'utf8'}).status,0);
  assert.equal(run(live).status,0,'disable staff payment restores base release');
  checkRelease(sourceRelease);
  // A changed page marker must fail closed rather than deploy an endless update prompt.
  writeFileSync(join(fixture,'products.html'),originalReleaseFiles[1].replace('data-release="'+sourceRelease+'"','data-release="2026.12.28-mismatch"'));
  const inconsistent=run({...live,VE_STAFF_SALE_PAYMENT_LIVE:'ENABLE STAFF SALE PAYMENT'});
  assert.notEqual(inconsistent.status,0);
  assert.match(inconsistent.stderr,/Release marker mismatch: products.html/);
  writeFileSync(join(fixture,'products.html'),originalReleaseFiles[1]);
  rmSync(join(fixture,'images/logo.png'));
  assert.notEqual(run().status,0,'missing asset must fail before deploy');
  console.log('PASS review build, isolation, repeat build, source preservation, missing asset guard');
} finally {rmSync(fixture,{recursive:true,force:true});}
