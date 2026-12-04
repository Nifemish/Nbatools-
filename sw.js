const CACHE_NAME = 'trackport-shell-v4';
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request).then(r => r || caches.match('/index.html'))));
});

/* Tapping a phone-bar notification opens (or focuses) the app */
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) { if ('focus' in client) return client.focus(); }
      return self.clients.openWindow(target);
    })
  );
});

/* Real push messages (used once server push / Firebase Cloud Messaging is connected) */
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) { try { data = { body: event.data.text() }; } catch (__) {} }
  const n = data.notification || data;
  const title = n.title || 'Nbatools';
  event.waitUntil(self.registration.showNotification(title, {
    body: n.body || '',
    tag: n.tag || 'tp-push',
    renotify: true,
    vibrate: [200, 100, 200],
    data: { url: (data.data && data.data.url) || n.url || './' }
  }));
});
