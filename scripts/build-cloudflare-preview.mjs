// Review by default. Live output requires the explicit production CI switch. No source changes.
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {createHash} from 'node:crypto';
import {buildUpiUri} from './upi-qr-review.mjs';
import {enhancePaymentReview} from './shop-payment-review.mjs';
import {enhanceShareReview,enhanceSharePDF} from './shop-share-review.mjs';
import {enhanceSaleCheckout,enhanceSalePDF,enhanceSaleHandoff} from './staff-sale-live.mjs';
import {enhanceApprovedBill,enhanceApprovedHandoff} from './staff-device-live-build.mjs';
import {enhanceServiceCheckout,serviceCheckoutReleaseReady} from './service-checkout-live.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '.cloudflare-preview');
const live = process.env.VE_CLOUDFLARE_LIVE === 'PUBLISH LIVE STOREFRONT' &&
  process.env.WORKERS_CI === '1' && process.env.WORKERS_CI_BRANCH === 'main';
// Deliberately separate, explicit activation for the unlinked one-owner acceptance page.
const approvedDeviceLive=live&&process.env.VE_STAFF_APPROVED_DEVICE_LIVE==='ENABLE APPROVED BILLING DEVICES';
if(approvedDeviceLive&&process.env.VE_STAFF_SALE_PAYMENT_LIVE!=='ENABLE STAFF SALE PAYMENT')throw Error('Approved devices require the existing staff sale payment release');
// Owner-controlled public merchant configuration. Preview builds never read it.
const upiLive=live&&process.env.VE_STAFF_UPI_LIVE==='ENABLE UPI QR';
let upiMerchant=null,upiVersion='';
if(upiLive){
  if(!approvedDeviceLive)throw Error('UPI QR requires approved billing devices');
  const vpa=process.env.VE_STAFF_UPI_VPA||'',name=process.env.VE_STAFF_UPI_PAYEE_NAME||'';
  try{buildUpiUri({vpa,name,reference:'VE-ABCDEFGH-0123456789abcdef',amount:1});}
  catch{throw Error('Invalid or missing owner merchant UPI configuration');}
  if(vpa!==vpa.trim()||name!==name.trim()||/@(?:invalid|example|test)$/i.test(vpa))throw Error('Invalid or missing owner merchant UPI configuration');
  upiMerchant=Object.freeze({vpa,name});
  upiVersion=createHash('sha256').update(JSON.stringify(upiMerchant)).digest('hex').slice(0,8);
}
const ownerFcmAcceptance=live&&process.env.VE_CUSTOMER_FCM_OWNER_ACCEPTANCE==='ENABLE OWNER FCM ACCEPTANCE';
const publicFcmRelease=live&&process.env.VE_CUSTOMER_FCM_PUBLIC_RELEASE==='ENABLE CUSTOMER FCM CONSENT';
if(ownerFcmAcceptance&&publicFcmRelease)throw Error('Choose exactly one Firebase release mode');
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
if((ownerFcmAcceptance||publicFcmRelease)&&newAppId!=='25d16bf7-106c-49c4-a728-ea011b943504')throw Error('Firebase release requires the existing OneSignal production app configuration');
const pages = ['index.html','products.html','product.html','cart.html','track.html','order-notifications.html','order-notification-verify.html','complaint.html','terms.html','privacy.html','delivery.html','returns.html','offline.html','user-guide.html'];
const images = ['business-logo-original.png','logo.png','shop1.jpeg','shop2.jpeg','shop3.jpeg','app-icon.svg','app-icon-192.png','app-icon-512.png','app-icon-maskable.png','apple-touch-icon.png','product-placeholder.svg'];
// Explicit, reviewed motion assets (not the original editable artwork).
const orderMotion = ['delivery-time','success-check','box','truck-delivery-service','truck-delivery-done'].map(name=>'images/order-motion/'+name+'.webp');
const guideImages = ['home','search','brands','product','size','add','delivery','complaint','delivery-time-still','success-check-still','box-still','truck-delivery-service-still','truck-delivery-done-still'].map(name=>'images/user-guide/'+name+'.webp');
const files = [...pages, 'fonts/eczar-bold.woff','fonts/eczar-OFL.txt', ...orderMotion, ...guideImages, 'vendor/lottie-light-5.13.0.min.js', ...images.map(name => 'images/'+name), 'manifest.json','service-worker.js','app-release.json','customer-complaint.js','customer-complaint.css','complaint-motion.js','intro/vishwakarma_enterprises_4k_intro_showcase.html','push/onesignal/OneSignalSDKWorker.js','data/catalogue-controls.json','data/delivery-settings.json','data/offers.json'];
// The actual customer FID page ships disabled in review, or unlinked in the explicitly approved owner-only live build.
if (!live||ownerFcmAcceptance||publicFcmRelease) files.push('firebase-notifications.html','push/firebase/config.js','push/firebase/firebase-messaging-sw.js');
for (const [dir, extension] of [['js','.js'],['css','.css']]) {
  for (const name of readdirSync(join(root,dir))) {
    if (name.endsWith(extension) && (!live || ownerFcmAcceptance || publicFcmRelease || !name.startsWith('customer-firebase-'))) files.push(dir+'/'+name);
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
if (ownerFcmAcceptance||publicFcmRelease) {
  // Only generated customer config changes; public release adds an isolated opt-in link.
  edit('push/firebase/config.js',s=>{
    if(!s.includes('"ownerAcceptance": true'))throw Error('Owner-only Firebase config required');
    const enabled=once(once(s,'"enabled": false','"enabled": true'),'"releaseApproved": false','"releaseApproved": true');
    return publicFcmRelease?once(enabled,'"ownerAcceptance": true','"ownerAcceptance": false'):enabled;
  });
}
if(publicFcmRelease){
  edit('index.html',s=>once(s,'<section id="ve-push-settings"',"<section id=\"ve-firebase-settings\" class=\"ve-push-settings\" aria-labelledby=\"ve-firebase-title\"><h2 id=\"ve-firebase-title\">ऑफ़र सूचना सेटिंग</h2><p>अपनी ऑफ़र सूचनाओं की पसंद बदलें।</p><a href=\"firebase-notifications.html\">सूचना सेटिंग</a></section><section id=\"ve-push-settings\" data-unified-fcm=\"true\""));
  // Local controller loads on the homepage only, provider SDKs still wait for consent.
  edit('index.html',s=>once(once(once(s,'</head>','<script src="push/firebase/config.js"></script><script type="module" src="js/customer-firebase-consent.js?v=inline1"></script></head>'),'<p data-push="status" role="status"></p>','<p data-push="status" role="status"></p><p id="ve-fcm-home-status" role="status" aria-live="polite"></p><div id="ve-fcm-home-challenge" hidden></div>'),'js/notifications.js?v=phase17c1','js/notifications.js?v=inline4').replace('css/notifications.css?v=phase14d1','css/notifications.css?v=inline1'));
  edit('privacy.html',s=>{const start=s.indexOf('id="section-8"'),end=s.indexOf('</section>',start);if(start<0||end<0)throw Error('Notification privacy section changed');return s.slice(0,end)+"<p><span data-policy-lang=\"hi\" lang=\"hi\">मुख्य पेज से ऑफ़र की सूचनाएँ चालू करने पर आप OneSignal और Google Firebase दोनों से दुकान की सूचनाओं के लिए सहमति देते हैं। Firebase सत्यापित डिवाइस पहचान और अनुमति की स्थिति संसाधित करता है। खरीदारी के लिए यह आवश्यक नहीं है। दोनों सेवाओं की सेटिंग अलग से बदल सकते हैं। ऑर्डर की सूचना के लिए अलग सत्यापन आवश्यक है।</span><span data-policy-lang=\"en\" lang=\"en\" hidden>Enabling shop offer notifications on the homepage gives consent to both OneSignal and Google Firebase for shop notifications. Firebase processes verified device identity and consent status. This is optional for shopping. You can change either service separately. Order notifications require separate verification.</span> <a href=\"https://firebase.google.com/support/privacy\">Firebase privacy information</a>.</p>"+s.slice(end);});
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
  // Triple gate: actual live origin/build + explicit operator activation + server capability.
  if(process.env.VE_STAFF_SALE_PAYMENT_LIVE==='ENABLE STAFF SALE PAYMENT'){
    edit('js/bill.js',s=>enhanceSaleCheckout(s,once));
    edit('js/staff-price-handoff.js',s=>enhanceSaleHandoff(s,once));
    writeFileSync(join(out,'js/bill-sale-pdf.js'),enhanceSalePDF(readFileSync(join(root,'js/bill-pdf.js'),'utf8'),once));
    copyFileSync(join(root,'scripts/shop-payment-review.css'),join(out,'css/staff-sale.css'));
    edit('cart.html',s=>once(once(s,'js/bill.js?v=24e1','js/bill.js?v=selfclose2'),'</head>','<link rel="stylesheet" href="css/staff-sale.css?v=28c1"></head>'));
    if(approvedDeviceLive){
      edit('js/staff-price-handoff.js',s=>enhanceApprovedHandoff(s,once));
      edit('js/bill.js',s=>enhanceApprovedBill(s,once));
      edit('cart.html',s=>once(once(once(s,'js/bill.js?v=selfclose2','js/bill.js?v=approveddevice2'),'<div id="alerts" role="status"></div>','<div id="alerts" role="status"></div><a id="staff-device-setup" class="staff-setup-link" href="staff-device-settings.html" hidden>दुकान डिवाइस सेटिंग / Billing device settings</a>'),'</head>','<link rel="stylesheet" href="css/staff-device-settings.css?v=2"></head>'));
      for(const [src,dst] of [['staff-approved-client.mjs','js/staff-approved-client.js'],['staff-device-settings.mjs','js/staff-device-settings.js'],['staff-device-settings.html','staff-device-settings.html'],['staff-device-settings.css','css/staff-device-settings.css']]){
        copyFileSync(join(root,'scripts',src),join(out,dst));files.push(dst);
      }
    }
    if(serviceCheckoutReleaseReady()&&approvedDeviceLive&&process.env.VE_STAFF_SERVICE_LIVE==='ENABLE STAFF SERVICE BILLING'){
      edit('js/bill.js',s=>enhanceServiceCheckout(s,once));
      copyFileSync(join(root,'scripts/service-billing-model.mjs'),join(out,'js/service-billing-model.mjs'));files.push('js/service-billing-model.mjs');
      copyFileSync(join(root,'scripts/service-checkout.css'),join(out,'css/service-checkout.css'));files.push('css/service-checkout.css');
      edit('cart.html',s=>once(once(s,'class="ve-bill','class="ve-bill ve-service-checkout'),'</head>','<link rel="stylesheet" href="css/service-checkout.css?v=1"></head>'));
    }
    if(upiLive){
      // Separate fixed module, no merchant editable fields or runtime URL inputs.
      const model=readFileSync(join(root,'scripts/upi-qr-review.mjs'),'utf8');
      writeFileSync(join(out,'js/upi-qr-live.mjs'),once(model,'const MERCHANT=null;','const MERCHANT=Object.freeze('+JSON.stringify(upiMerchant)+');'));
      for(const [src,dst] of [['upi-qr-encoder.mjs','js/upi-qr-encoder.mjs'],['upi-qr-encoder-LICENSE.txt','js/upi-qr-encoder-LICENSE.txt'],['upi-qr-review.css','css/upi-qr-live.css']]){
        copyFileSync(join(root,'scripts',src),join(out,dst));files.push(dst);
      }
      edit('js/bill.js',s=>{
        s="import {qrPanel,syncQrPanel} from './upi-qr-live.mjs?v="+upiVersion+"';\n"+s;
        s=once(s,"+'<label for=\"sale-mode\">'","+(!locked&&!confirmed&&!demo?qrPanel(t):'')+'<label for=\"sale-mode\">'");
        return once(s,"  const r=evaluatePayment(saleTotal(),saleDraft);","  syncQrPanel(document.querySelector('.ve-upi-review'),{total:saleTotal(),amounts:saleDraft.amounts,mode:saleDraft.mode,key:saleFingerprint(),locked:!!saleAttempt||saleBusy,reference:estimate?.number,t,money});\n  const r=evaluatePayment(saleTotal(),saleDraft);");
      });
      edit('cart.html',s=>once(once(s,'js/bill.js?v=approveddevice2','js/bill.js?v=upi-'+upiVersion),'</head>','<link rel="stylesheet" href="css/upi-qr-live.css?v=1"></head>'));
      files.push('js/upi-qr-live.mjs');
    }
    // Refresh the guarded checkout script and styling without touching original storefront assets.
    edit('cart.html',s=>s.replace(/(js\/bill\.js\?v=[^"]+)"/, '$1-share1"').replace('css/staff-sale.css?v=28c1','css/staff-sale.css?v=28c1share1'));
    // The version detector compares the embedded page marker to the manifest.
    // Derive a mode-specific release from the base release so future updates still propagate.
    const baseRelease=JSON.parse(readFileSync(join(out,'app-release.json'),'utf8')).version;
    const versionPattern=/^[0-9]{4}\.[0-9]{2}\.[0-9]{2}-[a-z0-9][a-z0-9.-]{0,39}$/;
    const staffRelease=baseRelease+(approvedDeviceLive?'.staff5ui3':'.staff4share1')+(upiLive?'.upi1.'+upiVersion:'');
    if(typeof baseRelease!=='string'||!versionPattern.test(baseRelease)||!versionPattern.test(staffRelease))throw Error('Invalid staff release marker');
    for(const page of ['index.html','products.html'])edit(page,html=>{
      const matches=[...html.matchAll(/(<script defer src="js\/app-updates\.js\?[^"]+" data-release=")([^"]+)("><\/script>)/g)];
      if(matches.length!==1||matches[0][2]!==baseRelease)throw Error('Release marker mismatch: '+page);
      return once(html,matches[0][0],matches[0][1]+staffRelease+matches[0][3]);
    });
    edit('app-release.json',s=>JSON.stringify({...JSON.parse(s),version:staffRelease},null,2)+'\n');
    files.push('js/bill-sale-pdf.js','css/staff-sale.css');
  }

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
// A separate, generated-only My Orders visual review uses the actual renderer with
// an in-memory adapter. Live track.html, its origin gates and private store are untouched.
const reviewScript = readFileSync(join(root,'js/order-tracking.js'),'utf8');
let sampleScript=once(reviewScript,"import {createOrderPilot} from './order-push-pilot.js?v=17c5';",'');
sampleScript=once(sampleScript,"import {createTrackingStore,createTransport,validToken,trackingLink,savedListLink} from './tracking-client.js';",'');
sampleScript=once(sampleScript,"import {trackingEnabled} from './tracking-config.js';",'');
sampleScript=once(sampleScript,"const enabled=trackingEnabled(location,'track');",`const enabled=true;
const samples=[
 ['demo-awaiting','UNCONFIRMED','delivery'],['demo-confirmed','CONFIRMED','delivery'],
 ['demo-ready','READY','pickup'],['demo-delivery','OUT_FOR_DELIVERY','delivery'],
 ['demo-completed','COMPLETED','delivery'],['demo-cancelled','CANCELLED','delivery'],
 ['demo-collected','COMPLETED','pickup']
];
const validToken=v=>samples.some(s=>s[0]===v);
const trackingLink=v=>{if(!validToken(v))throw Error('SAMPLE_ONLY');return 'track-review.html#'+v;};
const savedListLink=()=> 'track-review.html';
const sampleDate='2026-12-27T04:00:00.000Z';
const sampleRecord=v=>{
 const entry=samples.find(s=>s[0]===v);if(!entry)throw Error('SAMPLE_ONLY');
 const [key,status,method]=entry;
 const steps=['UNCONFIRMED','CONFIRMED',method==='pickup'?'READY':'OUT_FOR_DELIVERY','COMPLETED'];
 const reached=status==='CANCELLED'?['UNCONFIRMED','CANCELLED']:steps.slice(0,steps.indexOf(status)+1);
 const milestones=reached.map((status,i)=>({status,at:new Date(Date.parse(sampleDate)+i*3600000).toISOString()}));
 return {order:{reference:'DEMO-'+key.slice(5).toUpperCase(),status,method,registeredAt:sampleDate,updatedAt:milestones.at(-1).at,milestones,
 confirmed:['UNCONFIRMED','CANCELLED'].includes(status)?null:{itemsPaise:125000,deliveryPaise:method==='pickup'?0:5000,totalPaise:method==='pickup'?125000:130000}}};
};
const sampleEntries=new Map(samples.map(([key])=>[key,{reference:sampleRecord(key).order.reference,token:key,state:'ready',createdAt:Date.parse(sampleDate),expiresAt:'2099-01-01T00:00:00Z'}]));
const emptySample=new URLSearchParams(location.search).get('empty')==='1';
const memory=new Map();
const localStorage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
const sampleStore={list:()=>emptySample?[]:[...sampleEntries.values()],read:ref=>[...sampleEntries.values()].find(e=>e.reference===ref),lookup:async v=>sampleRecord(v),keep:async()=>{},forget:async ref=>{for(const [key,e] of sampleEntries)if(e.reference===ref)sampleEntries.delete(key);}};
const samplePilot={update(v){const panel=$('orderPushPilot');panel.hidden=!validToken(v);$('orderPushIntro').textContent=document.documentElement.lang==='en'?'Preview only — notifications disabled.':'केवल नमूना — सूचनाएँ बंद हैं।';$('orderPushBegin').disabled=true;}};
`);
sampleScript=once(sampleScript,'const store=enabled?createTrackingStore({storage,transport:createTransport()}):null;','const store=sampleStore;');
sampleScript=once(sampleScript,'const orderPilot=enabled?createOrderPilot({transport:createTransport()}):{update(){}};','const orderPilot=samplePilot;');
// No real copy, contact, persistent storage, transport or notification permission.
const copyStart=sampleScript.indexOf('async function copy(value,success){'),copyEnd=sampleScript.indexOf('function renderSaved(){',copyStart);
if(copyStart<0||copyEnd<0)throw Error('Review clipboard target changed');
sampleScript=sampleScript.slice(0,copyStart)+'async function copy(){}\n'+sampleScript.slice(copyEnd);
if(/from '\.\/(?:tracking-client|tracking-config|order-push-pilot)/.test(sampleScript))throw Error('Review imported live tracking');
writeFileSync(join(out,'js/order-review.js'),sampleScript);
let sampleHtml=readFileSync(join(out,'track.html'),'utf8');
sampleHtml=once(sampleHtml,'js/order-tracking.js?v=22a1','js/order-review.js?v=22a1');
sampleHtml=once(sampleHtml,"connect-src https://script.google.com https://script.googleusercontent.com","connect-src 'none'");
sampleHtml=once(sampleHtml,'<link rel="manifest" href="manifest.json">','');
sampleHtml=once(sampleHtml,'<script defer src="js/pwa.js?v=phase11a4"></script>','');
sampleHtml=sampleHtml.replaceAll('href="tel:+919006073802"','href="#preview-note" aria-disabled="true"');
for(const id of ['copyRef','saveLink','saveDevice','support'])sampleHtml=once(sampleHtml,'id="'+id+'"','id="'+id+'" disabled');
sampleHtml=once(sampleHtml,'<main class="shell">',`<main class="shell"><section class="preview-note" id="preview-note"><strong>केवल नमूना / REVIEW ONLY</strong><p>असली ऑर्डर नहीं। नीचे अलग-अलग स्थितियाँ देखें। All details and amounts are fictional.</p><div class="preview-links"><a href="track-review.html">सभी नमूने</a><a href="track-review.html?empty=1">खाली सूची</a><a href="#demo-awaiting">पुष्टि बाकी</a><a href="#demo-confirmed">पक्का</a><a href="#demo-ready">तैयार</a><a href="#demo-delivery">रास्ते में</a><a href="#demo-completed">पूरा</a><a href="#demo-cancelled">रद्द</a><a href="#demo-collected">पिकअप पूरा</a></div></section>`);
sampleHtml=once(sampleHtml,'href="track.html" aria-current="page"','href="track-review.html" aria-current="page"');
writeFileSync(join(out,'track-review.html'),sampleHtml);
files.push('track-review.html','js/order-review.js');
edit('track.html',s=>once(s,'<a id="openDemo"','<a class="btn primary" href="track-review.html">नया ऑर्डर पेज देखें / Review sample</a><a id="openDemo"'));
// A separate generated-only interactive checkout preview. It uses the same renderer,
 // existing isolated demo pricing/register, and fixed fictional controls, never live transport.
// Ten fictional hardware lines make the compact A4 estimate easy to review.
let demoSource=readFileSync(join(root,'js/offer-demo.js'),'utf8');
const originalSample=demoSource.match(/const sample=\[[\s\S]*?\];/);
if(!originalSample)throw Error('Sample catalogue fixture not found');
const sampleItems=[
 ['यूपीवीसी पाइप','UPVC pipe','25 mm',450,2],
 ['यूपीवीसी एल्बो','UPVC elbow','25 mm',45,4],
 ['सीपीवीसी टी','CPVC tee','20 mm',68,2],
 ['ब्रास एमटीए','Brass MTA','20 mm',110,2],
 ['टैंक निप्पल','Tank nipple','32 mm',95,1],
 ['सॉकेट','Socket','25 mm',39,3],
 ['बॉल वाल्व','Ball valve','25 mm',220,1],
 ['पाइप क्लैंप','Pipe clamp','32 mm',24,5],
 ['एंड कैप','End cap','20 mm',27,2],
 ['यूनियन','Union','25 mm',105,1]
].map(([hi,en,size,price,qty],i)=>({id:'DEMO-'+String(i+1).padStart(2,'0'),brand:'Sample',name:{hi,en},size,price,qty}));
demoSource=once(demoSource,originalSample[0],'const sample='+JSON.stringify(sampleItems)+';');
writeFileSync(join(out,'js/offer-demo-review.js'),demoSource);
let cartSample=readFileSync(join(root,'js/bill.js'),'utf8');
cartSample=once(cartSample,"from './offer-demo.js?v=20261217-4-vis';","from './offer-demo-review.js';");

cartSample=once(cartSample,"const staffAllowed=!demo&&!staging&&staffPageAllowed(location);","const staffAllowed=false;");
cartSample=once(cartSample,"const demo=query.get('offer-demo')==='1';","const demo=true;");
cartSample=once(cartSample,"const registerDemo=demo&&query.get('register-demo')==='1';","const registerDemo=true;");
cartSample=once(cartSample,"if(query.get('delivery-demo')==='1')","if(true)");
cartSample=once(cartSample,"const fetchCatalogue=async()=>demo?{products:demoProducts(),controls:await getStoreControls(true)}:refreshCatalogueSnapshot();", "const fetchCatalogue=async()=>({products:demoProducts(),controls:{schemaVersion:2,mrpMode:'inquire',orders:true,delivery:true,pickup:true,offers:true,install:false,tracking:false,announcement:false,announcementText:'',maxQuantity:9999,minDelivery:0}});");
cartSample=once(cartSample,"try{if(!demo&&!staging&&trackingEnabled(location,'cart'))trackingStore=createTrackingStore({storage:localStorage,transport:createTransport()});}catch{}","");
cartSample=once(cartSample,"response=staff.active?await handoff.submit(payload,staff.overrides(list)):registerDemo?await demoRegistration(payload,catalogue,rules,deliverySettings,(storeControls?.minDelivery??0)*100):await sendRegistration(REGISTER_ENDPOINT,payload);","response=await demoRegistration(payload,catalogue,rules,deliverySettings,(storeControls?.minDelivery??0)*100);");
cartSample=once(cartSample,"} else location.assign(url);","} else return;");
cartSample=cartSample.replaceAll('href="tel:9006073802"','href="#cart-preview-note"').replaceAll('https://wa.me/918709820193','cart-review.html');
cartSample=once(cartSample,"<a class=\"plain\" href=\"register-demo.html\">${t('दुकान का नमूना रजिस्टर देखें','View sample owner register')}</a>","");
cartSample=once(cartSample,"$('#back').href=demo?'cart.html':'products.html';","$('#back').href='cart-review.html';");
writeFileSync(join(out,'js/cart-review.js'),cartSample);
let cartReview=readFileSync(join(out,'cart.html'),'utf8');
cartReview=once(cartReview,'js/bill.js?v=24e1','js/cart-review.js?v=23a3');
cartReview=once(cartReview,'<link rel="manifest" href="manifest.json">','');
cartReview=once(cartReview,'<script defer src="js/pwa.js?v=phase11a4"></script>','');
cartReview=once(cartReview,'<script src="js/slip.js?v=phase11a4"></script>','');
cartReview=once(cartReview,'<meta name="referrer" content="no-referrer">',`<meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'">`);
cartReview=once(cartReview,'<main class="shell">',`<main class="shell"><section id="cart-preview-note" class="cart-review-note"><strong>केवल नमूना / REVIEW ONLY</strong><p>10 काल्पनिक सामान, दाम और छूट। A4 प्रिंट और PDF जाँचें। घर पर डिलीवरी जाँचने के लिए गाँव: काल्पनिक गाँव, PIN: 123456. केवल काल्पनिक नाम, मोबाइल व पता भरें। कोई असली ऑर्डर या WhatsApp नहीं जाएगा।</p></section>`);
cartReview=once(cartReview,'href="cart.html" aria-current="page"','href="cart-review.html" aria-current="page"');
writeFileSync(join(out,'cart-review.html'),cartReview);
files.push('cart-review.html','js/cart-review.js','js/offer-demo-review.js');
// Separate fictional shop payment preview. All files generated only within !live.
const paymentCart=enhanceShareReview(enhancePaymentReview(cartSample,once),once)
  .replaceAll('cart-review.html','cart-payment-review.html')
  .replaceAll('ve-offer-demo-','ve-payment-review-')
  .replace("from './offer-demo-review.js';","from './offer-demo-payment-review.js';");
writeFileSync(join(out,'js/cart-payment-review.js'),paymentCart);
writeFileSync(join(out,'js/offer-demo-payment-review.js'),demoSource.replaceAll('ve-offer-demo-','ve-payment-review-'));
copyFileSync(join(root,'scripts/shop-payment-review.mjs'),join(out,'js/shop-payment-review.js'));
copyFileSync(join(root,'scripts/shop-payment-review.css'),join(out,'css/shop-payment-review.css'));
let paymentPDF=once(readFileSync(join(root,'js/bill-pdf.js'),'utf8'),"  const terms=b.terms.map(term=>wrap(term,WIDTH-27,14));",`  for(const line of b.paymentLines||[]){
    for(const part of wrap(line,WIDTH-14,14)){await space(19);text(part,PAD+6,y+10,14,ink,false,false,WIDTH-14);y+=19;}
  }
  const terms=b.terms.map(term=>wrap(term,WIDTH-27,14));`);
paymentPDF=enhanceSharePDF(paymentPDF,once);
writeFileSync(join(out,'js/bill-payment-review-pdf.js'),paymentPDF);
const paymentHtml=cartReview.replaceAll('cart-review.html','cart-payment-review.html')
  .replace('js/cart-review.js?v=23a3','js/cart-payment-review.js?v=28a2')
  .replace('</head>','<link rel="stylesheet" href="css/shop-payment-review.css"></head>')
  .replace('10 काल्पनिक सामान, दाम और छूट। A4 प्रिंट और PDF जाँचें।','नमूना ऑफर कोड STAFF-23456789 डालें। केवल काल्पनिक दुकान मोड। अंतिम चरण में भुगतान, वैकल्पिक नोट और नोट छापने का विकल्प जाँचें।');
writeFileSync(join(out,'cart-payment-review.html'),paymentHtml);
files.push('cart-payment-review.html','js/cart-payment-review.js','js/offer-demo-payment-review.js','js/shop-payment-review.js','js/bill-payment-review-pdf.js','css/shop-payment-review.css');
// Run the same acknowledged-sale renderer with fictional checkout/receipt adapters.
const saleSample=enhanceSaleCheckout(cartSample,once,{sample:true})
  .replaceAll('cart-review.html','cart-sale-review.html')
  .replaceAll('ve-offer-demo-','ve-sale-review-')
  .replace("from './offer-demo-review.js';","from './offer-demo-sale-review.js';");
writeFileSync(join(out,'js/cart-sale-review.js'),saleSample);
writeFileSync(join(out,'js/offer-demo-sale-review.js'),demoSource.replaceAll('ve-offer-demo-','ve-sale-review-'));
writeFileSync(join(out,'js/bill-sale-pdf.js'),enhanceSalePDF(readFileSync(join(root,'js/bill-pdf.js'),'utf8'),once));
const saleHtml=paymentHtml.replaceAll('cart-payment-review.html','cart-sale-review.html').replace('js/cart-payment-review.js?v=28a2','js/cart-sale-review.js?v=28c1')
  .replace('अंतिम चरण में भुगतान, वैकल्पिक नोट और नोट छापने का विकल्प जाँचें।','अंतिम चरण में बिक्री और भुगतान दर्ज करें, फिर नमूना PDF/JPG या प्रिंट लें। असली भुगतान नहीं होगा।');
writeFileSync(join(out,'cart-sale-review.html'),saleHtml);
files.push('cart-sale-review.html','js/cart-sale-review.js','js/offer-demo-sale-review.js','js/bill-sale-pdf.js');
// UPI QR review uses the same fictional sale renderer. It never emits a real payment URI.
let upiSample=saleSample.replaceAll('cart-sale-review.html','cart-upi-review.html')
  .replaceAll('ve-sale-review-','ve-upi-review-')
  .replace("from './offer-demo-sale-review.js';","from './offer-demo-upi-review.js';");
upiSample="import {qrPanel,syncQrPanel} from './upi-qr-review.mjs';\n"+upiSample;
upiSample=once(upiSample,"+'<label for=\"sale-mode\">'","+(!locked&&!confirmed?qrPanel(t):'')+'<label for=\"sale-mode\">'");
upiSample=once(upiSample,"  const r=evaluatePayment(saleTotal(),saleDraft);","  syncQrPanel(document.querySelector('.ve-upi-review'),{total:saleTotal(),amounts:saleDraft.amounts,mode:saleDraft.mode,key:saleFingerprint(),locked:!!saleAttempt||saleBusy,t,money});\n  const r=evaluatePayment(saleTotal(),saleDraft);");
writeFileSync(join(out,'js/cart-upi-review.js'),upiSample);
writeFileSync(join(out,'js/offer-demo-upi-review.js'),demoSource.replaceAll('ve-offer-demo-','ve-upi-review-'));
const upiHtml=saleHtml.replaceAll('cart-sale-review.html','cart-upi-review.html')
  .replace('js/cart-sale-review.js?v=28c1','js/cart-upi-review.js?v=upi1')
  .replace('</head>','<link rel="stylesheet" href="css/upi-qr-review.css"></head>')
  .replace('अंतिम चरण में बिक्री और भुगतान दर्ज करें, फिर नमूना PDF/JPG या प्रिंट लें। असली भुगतान नहीं होगा।','अंतिम चरण में वैकल्पिक UPI QR देखें। QR केवल नमूना है, असली भुगतान नहीं होगा।');
writeFileSync(join(out,'cart-upi-review.html'),upiHtml);
for(const [src,dst] of [['upi-qr-review.mjs','js/upi-qr-review.mjs'],['upi-qr-encoder.mjs','js/upi-qr-encoder.mjs'],['upi-qr-encoder-LICENSE.txt','js/upi-qr-encoder-LICENSE.txt'],['upi-qr-review.css','css/upi-qr-review.css']]){
 copyFileSync(join(root,'scripts',src),join(out,dst));files.push(dst);
}
files.push('cart-upi-review.html','js/cart-upi-review.js','js/offer-demo-upi-review.js');
// Only review builds emit the approved-device simulation.
const deviceSample=once(saleSample,"const createStaffHandoff=()=>({unlock:async code=>({ok:code==='STAFF-23456789',paymentAvailable:code==='STAFF-23456789'}),close(){},completeSale:async(reference,payment)=>{const total=saleTotal(),paid=payment.allocations.reduce((n,a)=>n+a.amount,0);return {ok:true,reference,totalPaise:total,paidPaise:paid,duePaise:total-paid};}});","import {createDeviceReviewHandoff,wire} from './staff-device-review.js';\nconst createStaffHandoff=()=>createDeviceReviewHandoff(()=>saleTotal());\nwire();").replaceAll('cart-sale-review.html','cart-device-review.html').replaceAll('ve-sale-review-','ve-device-checkout-review-').replace("from './offer-demo-sale-review.js';","from './offer-demo-device-review.js';");
writeFileSync(join(out,'js/cart-device-review.js'),deviceSample);
writeFileSync(join(out,'js/offer-demo-device-review.js'),demoSource.replaceAll('ve-offer-demo-','ve-device-checkout-review-'));
const deviceHtml=once(saleHtml.replaceAll('cart-sale-review.html','cart-device-review.html').replace('js/cart-sale-review.js?v=28c1','js/cart-device-review.js?v=device2'),'<main class="shell">',`<main class="shell"><aside class="device-checkout-notice" aria-label="Test billing device"><span id="device-review-status" role="status">Checking billing device...</span><a href="device-owner-review.html">Billing device settings</a></aside>`).replace('</head>','<link rel="stylesheet" href="css/staff-device-review.css"></head>');
writeFileSync(join(out,'cart-device-review.html'),deviceHtml);
copyFileSync(join(root,'scripts/staff-device-review.mjs'),join(out,'js/staff-device-review.js'));
copyFileSync(join(root,'scripts/device-owner-review.mjs'),join(out,'js/device-owner-review.js'));
copyFileSync(join(root,'scripts/device-owner-review.html'),join(out,'device-owner-review.html'));
copyFileSync(join(root,'scripts/staff-device-review.css'),join(out,'css/staff-device-review.css'));
copyFileSync(join(root,'scripts/staff-device-settings.css'),join(out,'css/staff-device-settings-review.css'));
files.push('css/staff-device-settings-review.css');
files.push('cart-device-review.html','js/cart-device-review.js','js/offer-demo-device-review.js','js/staff-device-review.js','js/device-owner-review.js','device-owner-review.html','css/staff-device-review.css');



// Integrated checkout preview uses the actual staff-sale renderer and offline mock acknowledgement.
const integratedService=enhanceServiceCheckout(saleSample,once,{sample:true}).replaceAll('cart-sale-review.html','cart-service-checkout-review.html').replaceAll('ve-sale-review-','ve-service-checkout-review-').replace("from './offer-demo-sale-review.js';","from './offer-demo-service-checkout-review.js';");
writeFileSync(join(out,'js/cart-service-checkout-review.js'),integratedService);
writeFileSync(join(out,'js/offer-demo-service-checkout-review.js'),demoSource.replaceAll('ve-offer-demo-','ve-service-checkout-review-'));
const integratedServiceHtml=saleHtml.replaceAll('cart-sale-review.html','cart-service-checkout-review.html').replace('js/cart-sale-review.js?v=28c1','js/cart-service-checkout-review.js?v=service4').replace('अंतिम चरण में बिक्री और भुगतान दर्ज करें, फिर नमूना PDF/JPG या प्रिंट लें। असली भुगतान नहीं होगा।','STAFF-23456789 · सेवा जोड़ें, भुगतान जाँचें और नमूना PDF / प्रिंट लें। कोई वास्तविक बिक्री नहीं।');
copyFileSync(join(root,'scripts/service-checkout.css'),join(out,'css/service-checkout.css'));
writeFileSync(join(out,'cart-service-checkout-review.html'),once(once(integratedServiceHtml,'class="ve-bill','class="ve-bill ve-service-checkout'),'</head>','<link rel="stylesheet" href="css/service-checkout.css?v=1"></head>'));
files.push('cart-service-checkout-review.html','js/cart-service-checkout-review.js','js/offer-demo-service-checkout-review.js','css/service-checkout.css');
// Smart Service Billing: isolated review-only simulation. It receives no live grants, register or payment transport.
for(const [src,dst] of [['service-billing-review.html','cart-service-review.html'],['service-billing-review.css','css/service-billing-review.css'],['service-billing-review.mjs','js/service-billing-review.mjs'],['service-billing-review-model.mjs','js/service-billing-review-model.mjs'],['service-billing-model.mjs','js/service-billing-model.mjs'],['shop-payment-review.mjs','js/shop-payment-review.mjs']]){
  copyFileSync(join(root,'scripts',src),join(out,dst));files.push(dst);
}
edit('cart.html',s=>once(s,'<main class="shell">','<main class="shell"><p class="cart-review-note"><a href="cart-review.html">नई पर्ची का सुरक्षित नमूना देखें / Review sample checkout</a> · <a href="cart-device-review.html">Approved-device billing preview</a> · <a href="cart-upi-review.html">UPI QR checkout preview</a> · <a href="cart-service-review.html">सेवा बिलिंग / Service billing preview</a> · <a href="cart-service-checkout-review.html">Integrated service billing review</a></p>'));
// Phase 35I: review-only consent UX. No source homepage change or live output.
copyFileSync(join(root,'scripts/firebase-consent-review.html'),join(out,'firebase-consent-review.html'));
copyFileSync(join(root,'scripts/firebase-consent-review.mjs'),join(out,'js/firebase-consent-review.js'));
copyFileSync(join(root,'scripts/firebase-consent-review.css'),join(out,'css/firebase-consent-review.css'));
files.push('firebase-consent-review.html','js/firebase-consent-review.js','css/firebase-consent-review.css');
edit('index.html',s=>once(s,'<section id="ve-push-settings"','<section class="ve-push-settings" aria-label="सूचना सेटिंग का नमूना"><h2>सूचना सेटिंग</h2><p>नया सुरक्षित नमूना — असली सूचनाएँ बंद हैं।</p><a href="firebase-consent-review.html">नई सूचना सेटिंग देखें</a></section><section id="ve-push-settings"'));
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


