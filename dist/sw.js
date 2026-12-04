const CACHE="travel-ledger-pwa-v1.0.4";
const ASSETS=["./","index.html","styles.css?v=1.0.4","app.js?v=1.0.4","ui.js?v=1.0.4","STKaiti.woff2?v=1.0.4","STKaiti-common.woff2?v=1.0.4","manifest.webmanifest?v=1.0.4","icons/icon.svg?v=1.0.4","icons/apple-touch-icon.png?v=1.0.4","icons/icon-192.png?v=1.0.4","icons/icon-512.png?v=1.0.4"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  const oldCaches=keys.filter(key=>key!==CACHE&&/^(?:trip|travel)-ledger-pwa-v/.test(key));
  await Promise.all(oldCaches.map(key=>caches.delete(key)));
  await self.clients.claim();

  // Earlier pages have no controllerchange handler to refresh after an upgrade.
  if(!oldCaches.some(key=>/^trip-ledger-pwa-v/.test(key)||/^travel-ledger-pwa-v1\.0\.[0-3](?:-|$)/.test(key)))return;
  const windows=await self.clients.matchAll({type:"window"});
  const home=new URL(self.registration.scope).pathname;
  for(const client of windows){
    const path=new URL(client.url).pathname;
    if(path===home||path===`${home}index.html`||path===`${home}%69ndex.html`){
      // The navigation must not hold the activating worker open.
      void client.navigate(client.url).catch(()=>{});
    }
  }
})()));
self.addEventListener("fetch",event=>{
  const {request}=event;
  if(request.method!=="GET"||new URL(request.url).origin!==self.location.origin)return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(request.mode==="navigate"){
      try{
        const response=await fetch(request,{cache:"no-cache"});
        if(response.ok)return response;
      }catch{}
      return (await cache.match("index.html"))||Response.error();
    }
    const cached=await cache.match(request);
    if(cached)return cached;
    return fetch(request);
  })());
});
