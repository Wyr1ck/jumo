// Réseau d'abord, copie locale si pas de connexion : une mise à jour du site est visible tout de suite.
const C = "jumo-1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !(u.origin === location.origin || u.hostname === "www.gstatic.com" || u.hostname.startsWith("fonts."))) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok || r.type === "opaque") { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
