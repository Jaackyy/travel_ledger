const CACHE="travel-ledger-pwa-v1.0.3";
const ASSETS=["./","index.html","styles.css?v=1.0.3","app.js?v=1.0.3","ui.js?v=1.0.3","STKaiti.woff2?v=1.0.3","STKaiti-common.woff2?v=1.0.3","manifest.webmanifest?v=1.0.3","icons/icon.svg?v=1.0.3","icons/apple-touch-icon.png?v=1.0.3","icons/icon-192.png?v=1.0.3","icons/icon-512.png?v=1.0.3"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)));await self.clients.claim()})()));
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
