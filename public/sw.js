const name = 'seven-static-5'
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      let cache = await caches.open(name)
      let assets = await (
        await fetch('/assets.json', { cache: 'no-store' })
      ).json()
      await cache.addAll(['/', ...assets])
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (let key of await caches.keys())
        if (key.startsWith('seven-static-') && key !== name)
          await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (
    event.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api') ||
    url.search
  )
    return
  if (
    event.request.mode === 'navigate' &&
    ['/', '/local'].includes(url.pathname)
  )
    event.respondWith(
      fetch(event.request).catch(() =>
        caches.match('/', { cacheName: name, ignoreVary: true }),
      ),
    )
  else if (
    url.pathname.startsWith('/assets/') ||
    /\.(webp|png|webmanifest)$/.test(url.pathname)
  )
    event.respondWith(
      caches
        .match(event.request, { cacheName: name, ignoreVary: true })
        .then((res) => res || fetch(event.request)),
    )
})
