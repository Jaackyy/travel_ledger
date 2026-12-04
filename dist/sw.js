const CACHE="travel-ledger-pwa-v0.0.1";
const SHELL=["./","index.html","styles.css?v=0.0.1","app.js?v=0.0.1","ui.js?v=0.0.1"];
const OPTIONAL=["STKaiti.woff2?v=0.0.1","STKaiti-common.woff2?v=0.0.1","manifest.webmanifest?v=0.0.1","icons/icon.svg?v=0.0.1","icons/apple-touch-icon.png?v=0.0.1","icons/icon-192.png?v=0.0.1","icons/icon-512.png?v=0.0.1"];
const assetUrls=new Set([...SHELL,...OPTIONAL].map(path=>new URL(path,self.registration.scope).href));
// Let an update wait until the pages using the previous worker have closed.
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL.map(path=>new Request(path,{cache:"reload"}))))));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  const oldCaches=keys.filter(key=>key!==CACHE&&/^(?:trip|travel)-ledger-pwa-v/.test(key));
  await Promise.all(oldCaches.map(key=>caches.delete(key)));
  await self.clients.claim();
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
