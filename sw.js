/* FJK Gestão Piscicultura — funcionamento sem internet.
   Guarda o sistema (index.html, config, rascunho, ícones) e as bibliotecas usadas (Supabase, planilha, PDF, mapa)
   para abrir mesmo sem sinal. Os dados ficam no aparelho (cópia local + fila de envio) e sobem quando a internet volta.
   O banco (Supabase) nunca passa por aqui. A Venda direta tem o próprio controle (venda-direta/sw.js). */
const CACHE='gp-v1';
const APP=['./','./index.html','./config.js','./rascunho.js','./logo_fjk.png','./manifest.json','./venda-direta/icone-192.png','./venda-direta/icone-512.png'];
const LIBS=['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js','https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js','https://unpkg.com/leaflet@1.9.4/dist/leaflet.js','https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled([
  ...APP.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>r.ok&&c.put(u,r))),
  ...LIBS.map(u=>fetch(new Request(u,{mode:'no-cors'})).then(r=>c.put(u,r)))])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gp-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const url=new URL(req.url);
  if(/supabase\.co$|api\.github\.com$|arcgisonline|openstreetmap/.test(url.hostname))return; // banco e mapas: sempre direto
  if(url.origin===location.origin){
    if(url.pathname.includes('/venda-direta/')&&!/icone-\d+\.png$/.test(url.pathname))return;
    if(/\.(webp|jpg|jpeg)$/i.test(url.pathname))return; // ortofotos grandes: não guarda
    /* sistema: sempre a versão mais nova da internet; sem sinal, a guardada */
    e.respondWith(fetch(new Request(req.url,{cache:'no-cache'})).then(r=>{if(r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(url.pathname.endsWith('/')?'./':req,cp))}return r})
      .catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||(req.mode==='navigate'?caches.match('./index.html').then(x=>x||caches.match('./')):undefined))));return}
  if(LIBS.includes(url.href)){ /* bibliotecas (versão fixa): do aparelho, buscando da internet só se faltar */
    e.respondWith(caches.match(url.href).then(r=>r||fetch(req).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(url.href,cp));return res})))}
});
