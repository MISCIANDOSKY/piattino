const cacheName='piattino-v4'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','index.html','mazzo.jpg','192.png','512.png','app.webmanifest','profile.js','table.js','table.css','euro/10.png','euro/100.png','euro/10cent.gif','euro/1euro_800.jpg','euro/20.png','euro/200.png','euro/20cent_800.jpg','euro/2euro_800.jpg','euro/5.png','euro/50.png','euro/50cent_800.jpg'].map(path=>new Request(path,{cache:"reload"})))))
self.onfetch=e=>e.respondWith(caches.open(cacheName).then(async c=>await c.match(e.request)||fetch(e.request)))

self.onactivate=e=>e.waitUntil(Promise.all([self.clients.claim(),caches.delete("piattino-v3")]))


self.onmessage=e=>{if(e.data==='activate')e.waitUntil(self.skipWaiting())}
