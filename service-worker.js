const CACHE="investor-lab-v27";
const FILES=["./","./index.html","./styles.css","./app.js","./engines.js","./news.js","./rank.js","./radar.js","./explorer.js","./manifest.webmanifest","./utp/runtime.js","./update-manager.js","./app-version.json","./data/news-latest.json","./data/market-latest.json"];
self.addEventListener("install",event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(FILES);await self.skipWaiting()})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith("investor-lab-")&&key!==CACHE).map(key=>caches.delete(key)));await self.clients.claim()})()));
self.addEventListener("fetch",event=>{
 const request=event.request;if(request.method!=="GET")return;
 const url=new URL(request.url);if(url.origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{const response=await fetch(request,{cache:"no-store"});if(response&&response.ok)cache.put(request,response.clone());return response}
  catch(error){const cached=await cache.match(request);if(cached)return cached;if(request.mode==="navigate")return(await cache.match("./index.html"))||Response.error();throw error}
 })());
});