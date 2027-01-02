// Scope-aware offline fallback. Never cache checkout, tracking, offers or catalogue data.
const ROOT=new URL(self.registration.scope);
const PREFIX='ve-pwa:'+ROOT.pathname+':';
const CACHE=PREFIX+'v9pwa4';
const OFFLINE=new URL('offline.html',ROOT).href;
// Only fixed, public branding assets are eligible for reuse; no unbounded cache.
const IMAGES=new Set(['images/business-logo-original.png','images/logo.png','images/app-icon.svg','images/app-icon-192.png','images/app-icon-512.png','images/app-icon-maskable.png','images/apple-touch-icon.png','images/shop1.jpeg','images/shop2.jpeg','images/shop3.jpeg'].map(p=>new URL(p,ROOT).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  const response=await fetch(OFFLINE,{cache:'reload'});
  if(!response.ok)throw Error('Offline page unavailable');
  await cache.put(OFFLINE,response);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  // Never remove another project or service worker's cache.
  for(const name of await caches.keys()){
    if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==ROOT.origin||!url.pathname.startsWith(ROOT.pathname))return;
  if(request.mode==='navigate'){
    event.respondWith((async()=>{
      try{return await fetch(request,{cache:'no-cache'});}
      catch{
        const cache=await caches.open(CACHE);
        return await cache.match(OFFLINE)||new Response('You are offline. Please reconnect.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());return;
  }
  // JS/CSS are revalidated online, never stored in CacheStorage. Preserve explicit no-store.
  if(['script','style'].includes(request.destination)){
    if(!['no-store','reload','no-cache'].includes(request.cache))event.respondWith(fetch(request,{cache:'no-cache'}));
    return;
  }
  // All live data and requests to external order services bypass this cache.
  if(request.destination!=='image'||!IMAGES.has(url.href)||['no-store','reload','no-cache'].includes(request.cache))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(request,{cache:'no-cache'});
      if(response.ok&&response.type==='basic'){
        try{await cache.put(request,response.clone());}catch{}
      }
      return response;
    }catch{const cached=await cache.match(request);if(cached)return cached;throw Error('Offline');}
  })());
});
