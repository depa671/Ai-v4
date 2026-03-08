// FX APEX Ultra v4 — Service Worker
const CACHE = 'fxapex-v4';
const SHELL = ['/', '/index.html', '/app.js', '/manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.url.includes('anthropic.com') || e.request.url.includes('tradingview.com')) return;
  e.respondWith(
    caches.match(e.request).then(hit => {
      if (hit) return hit;
      return fetch(e.request).then(resp => {
        if (resp && resp.status === 200 && e.request.method === 'GET') {
          caches.open(CACHE).then(c => c.put(e.request, resp.clone()));
        }
        return resp;
      }).catch(() => caches.match('/index.html'));
    })
  );
});

self.addEventListener('push', e => {
  const data = e.data?.json() || {};
  const title = data.title || 'FX APEX Signal';
  const body  = data.body  || 'New ICT/SMC signal — tap to view';
  const type  = data.type  || 'info';
  const vibrate = type === 'buy' ? [80,40,80,40,160] : type === 'sell' ? [40,30,160,30,40] : [100,50,100];
  e.waitUntil(
    self.registration.showNotification(title, {
      body, tag: 'fxapex-signal', renotify: true, vibrate,
      data: { url: '/?screen=signals' },
      actions: [{ action: 'view', title: '📊 View Signal' }, { action: 'dismiss', title: 'Dismiss' }]
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'dismiss') return;
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(all => {
      const open = all.find(c => c.url.includes(self.location.origin));
      if (open) { open.focus(); open.postMessage({ type: 'navigate', screen: 'signals' }); }
      else clients.openWindow('/?screen=signals');
    })
  );
});
