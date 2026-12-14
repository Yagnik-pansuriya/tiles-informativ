// Persistent 3D model cache. Every .glb the site loads is kept in Cache Storage for a year,
// so repeat visits (and other pages showing the same model) load it instantly from disk.
// Bump VERSION to drop every cached model, e.g. after regenerating public/seed/models.
const VERSION = 1;
const CACHE = `glb-v${VERSION}`;
const MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 80;
const STORED_AT = "x-sw-stored-at";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("glb-") && k !== CACHE).map((k) => caches.delete(k)));
      await prune();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.toLowerCase().endsWith(".glb")) return;
  event.respondWith(cacheFirst(request));
});

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit && Date.now() - Number(hit.headers.get(STORED_AT) || 0) < MAX_AGE_MS) return hit;

  try {
    const response = await fetch(request);
    if (response.ok && response.status === 200) {
      const body = await response.clone().blob();
      const headers = new Headers(response.headers);
      headers.set(STORED_AT, String(Date.now()));
      await cache.put(request, new Response(body, { status: 200, statusText: response.statusText, headers }));
      prune();
    }
    return response;
  } catch (err) {
    // Offline or server down: an expired copy beats no model at all.
    if (hit) return hit;
    throw err;
  }
}

// Removes expired models and keeps the cache under MAX_ENTRIES (oldest first).
async function prune() {
  const cache = await caches.open(CACHE);
  const entries = await Promise.all(
    (await cache.keys()).map(async (req) => {
      const res = await cache.match(req);
      return { req, storedAt: Number(res?.headers.get(STORED_AT) || 0) };
    }),
  );
  entries.sort((a, b) => a.storedAt - b.storedAt);
  const now = Date.now();
  const excess = entries.length - MAX_ENTRIES;
  await Promise.all(
    entries.filter((e, i) => i < excess || now - e.storedAt >= MAX_AGE_MS).map((e) => cache.delete(e.req)),
  );
}
