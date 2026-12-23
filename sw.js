// Each installation scope has its own immutable app-shell cache.
const PREFIX='travelbook:'+self.registration.scope+':';
const CACHE=PREFIX+'4.4.0';
const ASSETS=['./','./assets/companion.webp','./assets/jeju-journal.webp','./assets/coast.js','./atlas.js','./assets/motifs.webp','./assets/landmarks.webp','./assets/scenes.webp','./poster.js','./assets/island.webp','./assets/vignettes.webp','./assets/travel.webp','./assets/Caveat.ttf','./index.html','./style.css','./core.js','./app.js','./planner.js','./tools.js','./travelbook-print.js','./assistant.js','./media.js','./cloud.js','./cloud-ui.js','./sync.js','./manifest.webmanifest','./assets/jeju.svg','./assets/icon-192.png','./assets/icon-512.png','./assets/icon-192.png?v=440','./assets/icon-512.png?v=440','./assets/icon-maskable-512.png?v=440','./assets/apple-touch-icon.png?v=440','./assets/icon.svg','./assets/TravelBook_User_Guide.pdf'];
const SHELL=new Set([...ASSETS,'./cloud-config.js'].map(x=>new URL(x,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 try{await c.addAll(ASSETS.map(x=>new Request(new URL(x,self.registration.scope),{cache:'reload'})));try{await c.add(new Request(new URL('./cloud-config.js',self.registration.scope),{cache:'reload'}))}catch{ /* local mode */ }}catch(err){await caches.delete(CACHE);throw err}
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
 if(r.mode==='navigate'&&(u.pathname===new URL('./',self.registration.scope).pathname||u.pathname===new URL('./index.html',self.registration.scope).pathname)){
  e.respondWith(caches.open(CACHE).then(c=>c.match(new URL('./index.html',self.registration.scope))).then(v=>v||fetch(r)));return;
 }
 if(SHELL.has(u.href))e.respondWith(caches.open(CACHE).then(c=>c.match(r)).then(v=>v||fetch(r)));
});
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')e.waitUntil(self.skipWaiting())});
