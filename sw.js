const CACHE='jeova-rafa-infantil-v7';
const FILES=['./','./index.html','./style.css','./kids.css','./app.js','./diary-pdf.js','./vendor/jspdf.umd.min.js','./diary-print.js','./journey.js','./core.js','./campaign.js','./manifest.webmanifest','./assets/capa.png','./assets/personagens-v2.png','./assets/criancas-orando.png','./assets/icon-v2-32.png','./assets/icon-v2-180.png','./assets/icon-v2.svg','./assets/icon-v2-192.png','./assets/icon-v2-512.png'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('jeova-rafa-infantil-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  // Never cache API responses, the wall, tokens or third-party requests.
  if(request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  const base=new URL(self.registration.scope).pathname;
  const relative='./'+url.pathname.slice(base.length);
  if(!FILES.includes(relative))return;
  event.respondWith(fetch(request,{cache:'no-cache'}).then(response=>{if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy)));}return response;}).catch(()=>caches.match(request).then(cached=>cached||Response.error())));
});
