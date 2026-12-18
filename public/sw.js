// Minimaler Service Worker nur für die Installierbarkeit als PWA.
// Kein Caching und kein fetch-Handler: Offline-Betrieb ist kein Ziel.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
