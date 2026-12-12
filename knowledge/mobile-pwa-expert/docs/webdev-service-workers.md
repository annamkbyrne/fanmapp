# web.dev: service workers

Source: https://web.dev/learn/pwa/service-workers (retrieved 2026-12-12)

## Basics
- A service worker sits between the PWA and the network and intercepts requests in its scope. It can answer from Cache Storage, from the network, or by generating a response.
- Register it with `if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js')`. **The first visit isn't controlled**; requests go straight to the network.
- **Scope = the folder the worker lives in.** `/sw.js` controls the whole origin. There's one service worker per scope.

## Lifecycle
- register → download and parse → `install` (fires once) → `activate`.
- By default, an activated worker doesn't control the page that registered it until the next navigation.
- **Updates:** the browser checks whether the worker file is byte-different. The new worker *waits* until no client uses the old one; refreshing a single tab isn't enough. (`skipWaiting()` plus `clients.claim()` change this; use them only with a "new version" prompt.)
- **Lifespan:** the browser terminates idle or long-busy workers. **In-memory state doesn't persist**, so keep it in IndexedDB or Cache Storage.
- A service worker has no behavior by default; caching is what your code adds. It also powers Web Push, background sync and payments.

## FANM strategy (from `docs/02-pwa-installability.md`)
| Request | Strategy |
|---|---|
| App shell (versioned build assets) | precache in `install`, cache-first |
| Guides, scam checklist | stale-while-revalidate |
| `GET /api/feed`, `/api/matches`, `/api/shortlist` | network-first, then cached copy, with an "offline, last updated" banner |
| Any non-GET, `/api/console/*`, `/console/*`, `/api/auth/*` | **never cached**: pass straight to the network |

Delete old caches in `activate`, and serve `/sw.js` with `Cache-Control: no-cache` (see `knowledge/netlify-engineer/examples/netlify.toml`).
