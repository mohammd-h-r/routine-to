const V='routine-to-10',FILES=['./','index.html','style.css','web.js','app.js','font.woff2','manifest.webmanifest','icon-192.png','icon-512.png','apple.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('routine-to-')&&x!==V).map(x=>caches.delete(x))))));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))));
