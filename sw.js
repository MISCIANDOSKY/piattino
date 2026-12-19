const cacheName='piattino-v1'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','index.html','mazzo.jpg','192.png','512.png','app.webmanifest'])))
self.onfetch=e=>e.respondWith(caches.open(cacheName).then(async c=>await c.match(e.request)||fetch(e.request)))
