// Service worker: deixa o app abrir sem internet.
// Páginas: busca na rede primeiro (para pegar atualizações) e usa o cache se estiver offline.
// Bibliotecas e ícones: cache primeiro (não mudam).
// Chamadas às APIs de IA, Firebase e Open Food Facts nunca são guardadas.
const CACHE = "calorias-v3";
const STATIC = ["./vendor/firebase.js", "./vendor/zxing.min.js", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./manifest.webmanifest"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", ...STATIC])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const isStatic = STATIC.some(p => url.pathname.endsWith(p.slice(1)));
  if (isStatic) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res;
    })));
    return;
  }
  // páginas: sempre confere no servidor (sem usar o cache HTTP de 10 min do GitHub Pages)
  const req = e.request.mode === "navigate" ? new Request(e.request.url, { cache: "no-cache", credentials: "same-origin" }) : e.request;
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./"))));
});
