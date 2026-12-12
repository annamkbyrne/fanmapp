// public/sw.js: served with Cache-Control: no-cache so updates are picked up.
// Register with navigator.serviceWorker.register("/sw.js", { type: "module" }). If a target browser lacks
// module service workers, have the build inline sw-strategy.mjs into this file instead.
import { strategyFor } from "./sw-strategy.mjs";

const VERSION = "v1"; // replaced with the build hash at build time
const SHELL = `shell-${VERSION}`, RUNTIME = `runtime-${VERSION}`;
const SHELL_ASSETS = ["/", "/index.html", "/offline.html", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_ASSETS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => ![SHELL, RUNTIME].includes(k)).map((k) => caches.delete(k)))));
});

self.addEventListener("message", (event) => { if (event.data === "SKIP_WAITING") self.skipWaiting(); }); // only after the "New version" toast

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const strategy = strategyFor(request.url, request.method, self.location.origin);
  if (strategy === "network-only") return; // browser handles it; nothing is cached
  if (strategy === "cache-first") {
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).catch(() =>
      request.mode === "navigate" ? caches.match("/offline.html") : Response.error())));
  } else if (strategy === "network-first") {
    event.respondWith(fetch(request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(RUNTIME).then((c) => c.put(request, copy)); }
      return res;
    }).catch(async () => (await caches.match(request)) ?? Response.json({ offline: true }, { status: 503 })));
  } else {
    event.respondWith(caches.open(RUNTIME).then(async (c) => {
      const hit = await c.match(request);
      const refresh = fetch(request).then((res) => { if (res.ok) c.put(request, res.clone()); return res; }).catch(() => hit);
      return hit ?? refresh;
    }));
  }
});
