// sw.js - Service Worker di root directory
const CACHE_NAME = 'dino-stories-v1.2.0';
const API_CACHE_NAME = 'dino-stories-api-v1.2.0';

// Assets yang akan di-cache saat install
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/src/main.js',
  '/src/App.js',
  '/src/router.js',
  '/src/styles/main.css',
  '/src/styles/components.css',
  '/src/styles/responsive.css',
  '/src/styles/transitions.css',
  '/src/styles/critical.css',
  '/src/utils/api.js',
  '/src/utils/auth.js',
  '/src/utils/helpers.js',
  '/src/utils/db.js',
  '/src/utils/notifications.js',
  '/src/pages/Home.js',
  '/src/pages/Stories.js',
  '/src/pages/AddStory.js',
  '/src/pages/StoryDetail.js',
  '/src/pages/Login.js',
  '/src/pages/Register.js',
  '/src/components/Header.js',
  '/src/components/Footer.js',
  '/src/components/StoryCard.js',
  '/src/components/MapComponent.js',
  '/src/components/CameraCapture.js',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Caching static assets');
        return cache.addAll(STATIC_ASSETS).catch(error => {
          console.log('Cache addAll error:', error);
        });
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - cleanup old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== API_CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch event - cache strategy dengan fallback
self.addEventListener('fetch', (event) => {
  const { request } = event;
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  // API requests - Network First dengan fallback ke cache
  if (url.pathname.startsWith('/v1/') || url.hostname === 'story-api.dicoding.dev') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache successful API responses
          if (response.status === 200) {
            const responseClone = response.clone();
            caches.open(API_CACHE_NAME)
              .then((cache) => cache.put(request, responseClone));
          }
          return response;
        })
        .catch(() => {
          // Fallback to cache when offline
          return caches.match(request)
            .then((cachedResponse) => {
              if (cachedResponse) {
                return cachedResponse;
              }
              // Return offline page for API requests
              return new Response(
                JSON.stringify({ error: true, message: 'You are offline' }),
                { 
                  status: 503,
                  headers: { 'Content-Type': 'application/json' }
                }
              );
            });
        })
    );
    return;
  }

  // Static assets - Cache First strategy
  event.respondWith(
    caches.match(request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }

        return fetch(request)
          .then((response) => {
            // Cache new requests
            if (response.status === 200) {
              const responseClone = response.clone();
              caches.open(CACHE_NAME)
                .then((cache) => cache.put(request, responseClone));
            }
            return response;
          })
          .catch(() => {
            // Fallback untuk halaman
            if (request.headers.get('accept')?.includes('text/html')) {
              return caches.match('/index.html');
            }
            return new Response('Offline', { status: 503 });
          });
      })
  );
});

// Push Notification event
self.addEventListener('push', (event) => {
  console.log('Push event received:', event);

  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    console.error('Error parsing push data:', error);
    data = {
      title: 'Dinosaur Stories',
      body: 'New update available!',
      icon: '/src/assets/icon-192x192.png'
    };
  }

  const options = {
    body: data.body || 'New dinosaur story has been shared!',
    icon: data.icon || '/src/assets/icon-192x192.png',
    badge: '/src/assets/badge-72x72.png',
    image: data.image || '/src/assets/placeholder-image.jpg',
    data: {
      url: data.url || '/#stories',
      storyId: data.storyId
    },
    actions: [
      {
        action: 'view',
        title: 'View Story',
        icon: '/src/assets/eye-icon.png'
      },
      {
        action: 'dismiss',
        title: 'Dismiss',
        icon: '/src/assets/close-icon.png'
      }
    ],
    tag: data.tag || 'dino-story-update',
    renotify: true,
    requireInteraction: true
  };

  event.waitUntil(
    self.registration.showNotification(
      data.title || 'Dinosaur Stories Update',
      options
    )
  );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('Notification click received:', event);

  event.notification.close();

  if (event.action === 'view' && event.notification.data) {
    // Navigate to specific story
    const url = event.notification.data.url;
    event.waitUntil(
      clients.matchAll({ type: 'window' })
        .then((windowClients) => {
          // Check if window is already open
          for (let client of windowClients) {
            if (client.url.includes(url) && 'focus' in client) {
              return client.focus();
            }
          }
          // Open new window
          if (clients.openWindow) {
            return clients.openWindow(url);
          }
        })
    );
  } else if (event.action === 'dismiss') {
    // Notification dismissed
    console.log('Notification dismissed');
  } else {
    // Default click behavior
    event.waitUntil(
      clients.matchAll({ type: 'window' })
        .then((windowClients) => {
          // Focus on existing window or open new one
          if (windowClients.length > 0) {
            return windowClients[0].focus();
          }
          return clients.openWindow('/');
        })
    );
  }
});