
/* Only static, same-origin application assets are cached. API requests always use the network. */
const CACHE='recruitment-workspace-shell-1.1.1';
const PREFIX='recruitment-workspace-shell-';
const ASSETS=['/','/styles.css?v=1.1.1','/app.mjs?v=1.1.1','/analysis.mjs?v=1.1.1','/appearance.mjs?v=1.1.1','/draft.mjs?v=1.1.1','/pwa.mjs?v=1.1.1','/pdf-extract.mjs?v=1.1.1','/mountains.svg','/bg-mountains.svg','/bg-clouds.svg','/bg-waves.svg','/bg-topography.svg','/bg-grid.svg','/manifest.webmanifest','/icon-192.png','/icon-512.png'];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(ASSETS.map(path=>new Request(path,{cache:'reload'})));})());
 // No skipWaiting: active review windows keep their current version until all are closed.
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);await self.clients.claim();})());
});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
 const path=url.pathname+url.search;
 if(req.mode==='navigate'&&url.pathname==='/'){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match('/')||fetch(req);})());return;
 }
 if(url.pathname.startsWith('/vendor/pdfjs-6.5.438/')&&!url.search){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(req);if(cached)return cached;const response=await fetch(req);if(response.ok)await cache.put(req,response.clone());return response;})());return;
 }
 if(!ASSETS.includes(path))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(req)||fetch(req);})());
});
