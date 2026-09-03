/**
 * Examlyn Service Worker (Web Push & Notification Handler)
 * Enables background test alerts, daily speed quiz reminders, and offline caching.
 */

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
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
