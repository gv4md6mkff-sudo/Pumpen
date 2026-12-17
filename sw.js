// Offline-Cache. Bei Updates VERSION erhöhen.
const VERSION = 'ringform-v38';
const FILES = ['./', 'index.html', 'config.js', 'styles.css', 'desc.js', 'data.js', 'figure.js', 'anim.js', 'art.js', 'app.js', 'rf3d.js', 'media3d/male.json', 'media3d/hair.json', 'media3d/skin.jpg', 'media3d/hair.jpg', 'media3d/eye.jpg', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Netz zuerst (damit Updates ankommen), Cache als Fallback offline
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); if (r.ok && new URL(e.request.url).origin === location.origin) caches.open(VERSION).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
