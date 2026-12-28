// V16 retires mauriresults-v15-app-shell and the old navigation preload.
// Never cache HTML, RSC, API, student data or administration responses.
const CACHE="mauriresults-v16-shell";
self.addEventListener("install",event=>event.waitUntil((async()=>{
  try { await (await caches.open(CACHE)).add("/offline.html"); } catch {}
  await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  await self.registration.navigationPreload?.disable();
  for(const key of await caches.keys()) if(key.startsWith("mauriresults-v") && key!==CACHE) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener("message",e=>{if(e.data?.type==="SKIP_WAITING")self.skipWaiting()});
self.addEventListener("fetch",event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin||/^\/(admin|api)(\/|$)/.test(u.pathname))return;
  if(r.mode==="navigate"){
    event.respondWith(fetch(r).catch(async()=>await caches.match("/offline.html")||Response.error()));
  }
});
