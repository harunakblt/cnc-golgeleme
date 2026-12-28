const CACHE='vardiya-shell-v7';
const ASSETS=['./','./index.html','./style.css','./app.js','./style.css?v=7','./app.js?v=7','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install', event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('vardiya-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
if(req.mode==='navigate'){event.respondWith(fetch(req).then(r=>{if(!r.ok)throw new Error('offline');return r}).catch(()=>caches.match('./index.html')));return}
if(ASSETS.some(x=>new URL(x,self.registration.scope).pathname===new URL(req.url).pathname)){event.respondWith(caches.match(req).then(c=>c||fetch(req)))}});
