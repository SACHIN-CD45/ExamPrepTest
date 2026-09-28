/**
 * Examlyn Enterprise Service Worker
 * Features:
 * 1. PWA Offline App Shell & Static Asset Caching (Cache-First / Stale-While-Revalidate)
 * 2. Background Push Notifications (Live Test Alerts, Admit Cards, Habit Reminders)
 * 3. Offline Test Taking Resilience
 */

const CACHE_NAME = 'examlyn-offline-v2';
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
        console.warn('ServiceWorker static precache partial note:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate: Clean up stale caches and claim clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Stale-While-Revalidate for navigations & Cache-First for static assets
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Never intercept API, analytics, or WebSocket calls
  if (
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/socket.io') ||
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

  // Static fonts, images, scripts, styles: Cache-first with background revalidation
  if (
    url.origin === self.location.origin ||
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com')
  ) {
    event.respondWith(
      caches.match(req).then((cachedRes) => {
        if (cachedRes) {
          // Fetch fresh copy in background to keep cache up to date
          fetch(req).then((networkRes) => {
            if (networkRes && networkRes.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(req, networkRes));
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
          return new Response('', { status: 408, statusText: 'Request Timeout Offline' });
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
