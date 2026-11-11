/*
 * Service worker Ads Auto (minimal) : une page « hors ligne » si le réseau manque à l'ouverture.
 * Aucune donnée privée n'est mise en cache : seules la page hors ligne et les icônes publiques le sont.
 * Les positions non envoyées sont gardées par l'écran chauffeur lui-même (localStorage), pas ici.
 */
const CACHE = "adsauto-coquille-v1";
const SHELL = ["/hors-ligne.html", "/brand/adsauto-plaque.svg", "/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Navigation : toujours le réseau ; la page hors ligne seulement s'il ne répond pas.
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match("/hors-ligne.html")));
    return;
  }
  // Fichiers de la coquille (publics) : depuis le cache s'ils y sont.
  if (SHELL.includes(url.pathname)) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
  }
});
