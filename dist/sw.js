const CACHE="travel-ledger-pwa-v1.0.8";
const SHELL=["./","index.html","styles.css?v=1.0.8","app.js?v=1.0.8","ui.js?v=1.0.8"];
const OPTIONAL=["STKaiti.woff2?v=1.0.8","STKaiti-common.woff2?v=1.0.8","manifest.webmanifest?v=1.0.8","icons/icon.svg?v=1.0.8","icons/apple-touch-icon.png?v=1.0.8","icons/icon-192.png?v=1.0.8","icons/icon-512.png?v=1.0.8"];
const assetUrls=new Set([...SHELL,...OPTIONAL].map(path=>new URL(path,self.registration.scope).href));
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting())));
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
self.addEventListener("message",event=>{
  if(event.data!=="cache-optional-assets")return;
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await Promise.allSettled(OPTIONAL.map(async path=>{
      if(!await cache.match(path))await cache.add(path);
    }));
  })());
});
self.addEventListener("fetch",event=>{
  const {request}=event;
  if(request.method!=="GET"||new URL(request.url).origin!==self.location.origin)return;
  event.respondWith((async()=>{
    const navigation=request.mode==="navigate";
    const cache=await caches.open(CACHE).catch(()=>null);
    const cached=await cache?.match(request,{ignoreSearch:navigation});
    if(cached)return cached;
    try{
      const response=navigation?await fetch(request,{cache:"no-cache"}):await fetch(request);
      if(response.ok){
        if(cache&&assetUrls.has(request.url))event.waitUntil(cache.put(request,response.clone()).catch(()=>{}));
        return response;
      }
      if(!navigation)return response;
    }catch(error){
      if(!navigation)throw error;
    }
    return (await cache?.match("index.html"))||Response.error();
  })());
});
