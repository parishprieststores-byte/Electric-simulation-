const C='es2-v11',F=['./','index.html','art.js','app.js','ph-psu.png','ph-bat.png','ph-bulb.png','ph-led.png','ph-sw.png','ph-no.png','ph-nc.png','ph-mot.png','ph-brk.png','ph-fuse.png','ph-res.png','ph-dio.png','ph-cap.png','ph-q.png','ph-tr.png','ph-relay.png','ph-km.png','game.js','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('es2-')&&n!=C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true}))));
