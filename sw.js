// Versiunea noua a aplicatiei nu mai foloseste cache offline.
// Acest service worker sterge cache-ul vechi si se dezinstaleaza,
// astfel incat utilizatorii existenti sa primeasca imediat versiunea noua.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach((c) => c.navigate(c.url));
  })());
});
