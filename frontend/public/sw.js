/**
 * Examlyn Enterprise Service Worker
 * Features:
 * 1. Background Push Notifications (Live Test Alerts, Daily Speed Quizzes)
 * 2. Instant Cache Purging (Zero-stale deployment guarantee)
 * 3. Does NOT intercept JS/HTML fetches to ensure browsers ALWAYS load fresh code
 */

// Purge all legacy caches on activate
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.map((key) => caches.delete(key)));
    }).then(() => self.clients.claim())
  );
});

// Remote cache clearing message support
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && (event.data.type === 'CLEAR_CACHE' || event.data.type === 'PURGE')) {
    caches.keys().then((keys) => {
      return Promise.all(keys.map((key) => caches.delete(key)));
    });
  }
});

// NOTE: Fetch listener is intentionally omitted.
// The browser native HTTP cache + Vercel Cache-Control headers handle asset versioning cleanly
// without any risk of stale chunk traps or MIME type errors during new deployments.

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
