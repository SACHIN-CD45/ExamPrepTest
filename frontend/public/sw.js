/**
 * Examlyn Enterprise Service Worker
 * Features:
 * 1. PWA Offline App Shell & Static Asset Caching
 * 2. Background Push Notifications (Live Test Alerts, Admit Cards, Habit Reminders)
 * 3. Offline Test Taking Resilience
 * 4. Safe MIME Validation & Zero Cache Poisoning for ES Modules
 */

const CACHE_NAME = 'examlyn-offline-v5';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/examlyn.webp',
  '/weblogoexamlyn.webp',
  '/mobileappexamlyn.webp'
];

// Install: Cache critical app shell assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[ServiceWorker] Static precache partial note:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate: Immediately purge all stale caches (v1, v2, v3, v4) and claim clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[ServiceWorker] Purging stale cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Message listener for remote cache clearing or forced skipWaiting
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    caches.keys().then((keys) => {
      return Promise.all(keys.map((key) => caches.delete(key)));
    });
  }
});

// Fetch: Safe handling without script MIME corruption or fake 408 responses
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Never intercept API, socket.io, analytics, or non-GET requests
  if (
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/socket.io') ||
    url.hostname.includes('api.examlyn.in') ||
    req.method !== 'GET'
  ) {
    return;
  }

  // HTML navigation requests: Network-first with offline cache fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          const fallback = await caches.match('/index.html');
          return fallback || new Response('<h1>Examlyn Offline</h1><p>Please check your internet connection.</p>', {
            headers: { 'Content-Type': 'text/html' }
          });
        })
    );
    return;
  }

  // Static JavaScript / CSS bundles in /assets/:
  // NEVER cache HTML responses for JS/CSS files (prevents MIME corruption on missing chunks)
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const cType = networkRes.headers.get('content-type') || '';
            // Only cache if it is truly JS/CSS, never HTML
            if (!cType.includes('text/html')) {
              const copy = networkRes.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
          }
          return networkRes;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          // If neither network nor cache, let it fail naturally with proper offline status
          return new Response('Asset Unavailable Offline', { status: 503, statusText: 'Service Unavailable' });
        })
    );
    return;
  }

  // Static fonts, images, webp, manifest: Cache-first with background revalidation
  if (
    url.pathname.match(/\.(webp|png|jpg|jpeg|svg|ico|woff2?|ttf|json)$/) ||
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com')
  ) {
    event.respondWith(
      caches.match(req).then((cachedRes) => {
        if (cachedRes) {
          fetch(req).then((networkRes) => {
            if (networkRes && networkRes.status === 200) {
              const copy = networkRes.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
          }).catch(() => {});
          return cachedRes;
        }

        return fetch(req).then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return networkRes;
        }).catch(() => {
          return new Response('', { status: 503, statusText: 'Offline Asset' });
        });
      })
    );
  }
});

// Handle Push Events
self.addEventListener('push', (event) => {
  let data = {
    title: 'Examlyn Test Alert',
    body: 'New Free Mock Test & Speed Quiz are live now!',
    icon: '/weblogoexamlyn.webp',
    badge: '/weblogoexamlyn.webp',
    url: '/user/tests'
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || '/weblogoexamlyn.webp',
    badge: data.badge || '/weblogoexamlyn.webp',
    vibrate: [100, 50, 100],
    data: {
      url: data.url || '/user/tests'
    }
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Handle Notification Click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/user/tests';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus().then(() => client.navigate(targetUrl));
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
