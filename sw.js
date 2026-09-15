// Service Worker - caches all game files for offline play
var CACHE_NAME = 'arpg-v2';

var FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './js/lib/three.min.js',
  './js/data/classes.js',
  './js/data/items.js',
  './js/data/maps.js',
  './js/data/quests.js',
  './js/state.js',
  './js/systems/hud.js',
  './js/systems/inventory.js',
  './js/systems/skills.js',
  './js/systems/combat.js',
  './js/systems/companions.js',
  './js/systems/animations.js',
  './js/systems/player.js',
  './js/systems/world.js',
  './js/main.js'
];

// Install: cache everything
self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(FILES);
    })
  );
});

// Activate: clean old caches
self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; })
            .map(function(k) { return caches.delete(k); })
      );
    })
  );
});

// Fetch: serve from cache, fallback to network
self.addEventListener('fetch', function(e) {
  e.respondWith(
    caches.match(e.request).then(function(r) {
      return r || fetch(e.request);
    })
  );
});
