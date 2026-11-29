const V='vocab-v1';
const SHELL=['./','index.html','app.js','words.json','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(V);await c.addAll(SHELL);try{const w=await (await fetch('words.json',{cache:'no-cache'})).json();await c.addAll(w.map(x=>x.image))}catch{}self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==V)await caches.delete(k);await clients.claim()})())});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(V);
    if(/\.(webp|png)$/.test(r.url)){const m=await c.match(r);if(m)return m}
    try{const n=await fetch(r);if(n.ok)c.put(r,n.clone());return n}
    catch{return(await c.match(r))||(await c.match('index.html'))}
  })());
});
