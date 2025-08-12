// Service Worker for PWA with performance optimizations
const CACHE_NAME = 'taksi-app-v2';
const STATIC_CACHE = 'static-v2';
const DYNAMIC_CACHE = 'dynamic-v2';

const urlsToCache = [
  '/',
  '/index.html',
  '/style.css',
  '/script.js',
  '/manifest.json',
  '/pwa.js'
];

const externalResources = [
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
];

// Install event with better caching strategy
self.addEventListener('install', function(event) {
  console.log('Service Worker installing...');
  event.waitUntil(
    Promise.all([
      caches.open(STATIC_CACHE).then(function(cache) {
        console.log('Caching static assets');
        return cache.addAll(urlsToCache);
      }),
      caches.open(DYNAMIC_CACHE).then(function(cache) {
        console.log('Caching external resources');
        return cache.addAll(externalResources);
      })
    ])
  );
  self.skipWaiting();
});

// Fetch event with network-first strategy for dynamic content
self.addEventListener('fetch', function(event) {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }
  
  // Handle external resources
  if (externalResources.includes(request.url)) {
    event.respondWith(
      caches.match(request).then(function(response) {
        return response || fetch(request).then(function(fetchResponse) {
          return caches.open(DYNAMIC_CACHE).then(function(cache) {
            cache.put(request, fetchResponse.clone());
            return fetchResponse;
          });
        });
      })
    );
    return;
  }
  
  // Handle static assets with cache-first strategy
  if (urlsToCache.includes(url.pathname) || url.pathname === '/') {
    event.respondWith(
      caches.match(request).then(function(response) {
        return response || fetch(request);
      })
    );
    return;
  }
  
  // Handle other requests with network-first strategy
  event.respondWith(
    fetch(request).then(function(response) {
      // Cache successful responses
      if (response.status === 200) {
        const responseClone = response.clone();
        caches.open(DYNAMIC_CACHE).then(function(cache) {
          cache.put(request, responseClone);
        });
      }
      return response;
    }).catch(function() {
      // Return cached version if network fails
      return caches.match(request);
    })
  );
});

// Activate event with cache cleanup
self.addEventListener('activate', function(event) {
  console.log('Service Worker activating...');
  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames.map(function(cacheName) {
          if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
}); 