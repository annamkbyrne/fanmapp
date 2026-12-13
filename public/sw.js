// The FANM Collective service worker. Plain classic script (no imports).
// Served with Cache-Control: no-cache (netlify.toml) so updates are found on each visit.
//
// BUILD ID: the build must replace the string __BUILD_ID__ below with a value that is
// different on every deploy (commit SHA or timestamp), because /app/* is not hashed.
// Unstamped (local dev), shell assets go network-first so nothing goes stale.
//
// PRIVACY: never caches /api/*, /console/*, non-GET requests or cross-origin requests.
// The routing functions below mirror src/pwa/sw-routes.ts; the parity test keeps them equal.

const VERSION = "__BUILD_ID__";
const STAMPED = VERSION !== "__BUILD_" + "ID__";
const CACHE_PREFIX = "fanm-";
const NAV_TIMEOUT_MS = 4000;
const REQUIRED = ["/", "/index.html"];
const OPTIONAL = [
  "/app/main.js",
  "/app/app.css",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/fonts/jost.woff2",
  "/fonts/bodoni-moda.woff2",
  "/fonts/playfair-italic.woff2",
  "/fonts/dm-mono-400.woff2",
  "/fonts/dm-mono-500.woff2",
];

function cacheName(kind, version) {
  return CACHE_PREFIX + kind + "-" + version;
}

function staleCaches(keys, version) {
  const keep = [cacheName("shell", version), cacheName("data", version)];
  return keys.filter(function (k) { return keep.indexOf(k) === -1; });
}

function isShellAsset(path) {
  if (path.endsWith(".map")) return false;
  return (
    path === "/" ||
    path === "/index.html" ||
    path === "/manifest.webmanifest" ||
    path.startsWith("/app/") ||
    path.startsWith("/icons/") ||
    path.startsWith("/fonts/")
  );
}

function decideRoute(i) {
  if (i.method !== "GET") return "network-only";
  let u;
  try { u = new URL(i.url); } catch (e) { return "network-only"; }
  if (u.origin !== i.origin) return "network-only";
  const path = u.pathname;
  if (/^\/api(\/|$)/.test(path) || /^\/console(\/|$)/.test(path) || /^\/sw\.js$/.test(path)) return "network-only";
  if (i.mode === "navigate") return "navigation";
  if (path.startsWith("/data/")) return "stale-while-revalidate";
  if (isShellAsset(path)) return i.stamped ? "cache-first" : "network-first";
  return "network-only";
}

const SHELL = cacheName("shell", VERSION);
const DATA = cacheName("data", VERSION);

self.addEventListener("install", function (event) {
  event.waitUntil((async function () {
    const cache = await caches.open(SHELL);
    // "reload" skips the HTTP cache so a new deploy never precaches old files.
    await cache.addAll(REQUIRED.map(function (p) { return new Request(p, { cache: "reload" }); }));
    // A missing optional file (for example a skipped build step) must not fail the install.
    await Promise.allSettled(OPTIONAL.map(function (p) { return cache.add(new Request(p, { cache: "reload" })); }));
  })());
  // No skipWaiting() here: the page asks for it when she taps "Update".
});

self.addEventListener("activate", function (event) {
  event.waitUntil((async function () {
    const keys = await caches.keys();
    await Promise.all(staleCaches(keys, VERSION).map(function (k) { return caches.delete(k); }));
    await self.clients.claim();
  })());
});

self.addEventListener("message", function (event) {
  const d = event.data;
  if (d === "SKIP_WAITING" || (d && d.type === "SKIP_WAITING")) self.skipWaiting();
});

self.addEventListener("fetch", function (event) {
  const req = event.request;
  const strategy = decideRoute({
    url: req.url, method: req.method, mode: req.mode,
    origin: self.location.origin, stamped: STAMPED,
  });
  if (strategy === "network-only") return; // browser handles it; POST and SSE pass straight through
  if (strategy === "navigation") event.respondWith(navigate(req));
  else if (strategy === "stale-while-revalidate") event.respondWith(staleWhileRevalidate(req));
  else if (strategy === "cache-first") event.respondWith(cacheFirst(req));
  else event.respondWith(networkFirst(req));
});

async function navigate(req) {
  const cache = await caches.open(SHELL);
  const fallback = async function () {
    return (await cache.match("/index.html")) || (await cache.match("/")) ||
      new Response("You're offline, and this page isn't saved yet.", {
        status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
  };
  // Hash routes mean every page load is the same document, so keep a single copy.
  const url = new URL(req.url);
  const cacheable = url.pathname === "/" || url.pathname === "/index.html";
  try {
    const have = await cache.match("/index.html");
    const net = fetch(req);
    // With a saved copy, don't make her wait on bad signal.
    const res = have
      ? await Promise.race([net, new Promise(function (_, reject) { setTimeout(reject, NAV_TIMEOUT_MS); })])
      : await net;
    if (res.ok && cacheable) await cache.put("/index.html", res.clone());
    return res;
  } catch (e) {
    return fallback();
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(DATA);
  const hit = await cache.match(req);
  const refresh = fetch(req).then(function (res) {
    if (res.ok) cache.put(req, res.clone());
    return res;
  });
  if (hit) { refresh.catch(function () {}); return hit; }
  try { return await refresh; } catch (e) { return Response.error(); }
}

async function cacheFirst(req) {
  const cache = await caches.open(SHELL);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok) await cache.put(req, res.clone());
    return res;
  } catch (e) { return Response.error(); }
}

async function networkFirst(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await fetch(req);
    if (res.ok) await cache.put(req, res.clone());
    return res;
  } catch (e) {
    return (await cache.match(req, { ignoreSearch: true })) || Response.error();
  }
}
