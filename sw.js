// Cache do app para funcionar 100% offline. Mude a versão ao alterar arquivos.
const VERSION = 'rotina-v13';
const ASSETS = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Normaliza a chave do cache removendo query strings (?t=..., ?email=...) para evitar crescimento infinito.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const cleanUrl = url.origin + url.pathname;

  // vagas.json: network-first para sempre mostrar vagas recentes quando online, com fallback offline.
  if (url.pathname.endsWith('/vagas.json') || url.pathname === '/vagas.json') {
    e.respondWith(caches.open(VERSION).then(async cache => {
      try {
        const res = await fetch(e.request);
        if (res.ok) await cache.put(cleanUrl, res.clone());
        return res;
      } catch {
        return (await cache.match(cleanUrl)) || new Response('{"jobs":[]}', {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }));
    return;
  }

  // Demais arquivos do app: stale-while-revalidate com chave normalizada e e.waitUntil.
  e.respondWith(caches.open(VERSION).then(async cache => {
    const cacheKey = e.request.mode === 'navigate' ? new URL('./', self.registration.scope).href : cleanUrl;
    const hit = await cache.match(cacheKey);
    const net = fetch(e.request).then(async r => {
      if (r.ok && r.type === 'basic') await cache.put(cacheKey, r.clone());
      return r;
    });
    if (hit) {
      e.waitUntil(net.catch(() => {}));
      return hit;
    }
    try {
      return await net;
    } catch {
      if (e.request.mode === 'navigate') {
        const fallback = await cache.match(new URL('index.html', self.registration.scope).href);
        if (fallback) return fallback;
      }
      return new Response('Offline', { status: 503, statusText: 'Offline' });
    }
  }));
});
