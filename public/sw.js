const CACHE = 'dhangro-v1'
const OFFLINE = '/offline.html'
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([OFFLINE, '/manifest.json'])))
  self.skipWaiting()
})
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()) })
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  e.respondWith(fetch(req).catch(() => caches.match(req).then(r => r || caches.match(OFFLINE))))
})
