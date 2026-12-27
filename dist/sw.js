const CACHE="travel-ledger-pwa-v1.0.4-release";
const SHELL=["./","index.html","styles.css?v=1.0.4-release","app.js?v=1.0.4-release","ui.js?v=1.0.4-release","STKaiti.woff2?v=1.0.4-release"];
const commonFont="STKaiti-common.woff2?v=1.0.4-release";
const OPTIONAL=[commonFont,"manifest.webmanifest?v=1.0.4-release","icons/icon.svg?v=1.0.4-release","icons/apple-touch-icon.png?v=1.0.4-release","icons/icon-192.png?v=1.0.4-release","icons/icon-512.png?v=1.0.4-release"];
const assetUrls=new Set([...SHELL,...OPTIONAL].map(path=>new URL(path,self.registration.scope).href));
// Let an update wait until the pages using the previous worker have closed.
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(SHELL.map(path=>new Request(path,{cache:"reload"})));
  // Prepare note glyphs before an offline restart. Retry via the optional cache if unavailable.
  await cache.add(commonFont).catch(()=>{});
})()));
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
