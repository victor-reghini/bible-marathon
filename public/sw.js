const CACHE_NAME = "bible-marathon-static-v2";
const STATIC_ASSETS = ["/icons/icon-192.png", "/icons/icon-512.png"];

function isLocalDevHost() {
  const host = self.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

self.addEventListener("install", (event) => {
  if (!isLocalDevHost()) {
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {}),
    );
  }
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => isLocalDevHost() || k !== CACHE_NAME)
          .map((k) => caches.delete(k)),
      ),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (isLocalDevHost()) return;

  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API calls, HMR chunks, or dev assets
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.includes("hot-update") ||
    url.pathname.startsWith("/_next/static/development/")
  ) {
    return;
  }

  // Cache-first for static icons and Next.js immutable production chunks
  if (url.pathname.startsWith("/icons/") || url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
    return;
  }

  // Network-first for HTML pages
  event.respondWith(
    fetch(request).catch(() => caches.match(request)),
  );
});
