---
name: pwa-engineering
description: "Make the FANM app an installable, offline-capable PWA on iPhone and Android: manifest, service worker caching, iOS Add to Home Screen helper, Web Push after install, Badging, Capacitor readiness. Use for any install/offline work."
when_to_use: "Led by mobile-pwa-expert; shared with frontend-builder, netlify-engineer, ux-designer-apple-hig, qa-engineer. Roster skill S12."
---

# PWA engineering

Reference: `docs/02-pwa-installability.md` (MDN and WebKit sourced).

## Installability (MDN)
- A `<link rel="manifest" href="/manifest.webmanifest">` on **every page**, served over HTTPS.
- Manifest members: `name`/`short_name`, `icons` with **192** and **512** (plus a maskable one), `start_url`, `display: "standalone"`, `id`, no `prefer_related_applications`. Add `description` and `screenshots`, which show in the Android install prompt.
- `apple-touch-icon` at 180×180 for iOS.

## Platforms
- **Android Chrome (GMS) and Samsung Internet** install a WebAPK. Capture `beforeinstallprompt` and offer our own button.
- **iOS has no install prompt.** The user taps Share → Add to Home Screen (in Safari, Chrome, Edge, Firefox and Orion since iOS 16.4).
  - Show a short helper sheet only after she has seen value (for example, after Scorecard results), and only when not already standalone (`matchMedia('(display-mode: standalone)')` and `navigator.standalone`).
  - **Web Push on iOS 16.4+ works only after install,** and permission can only be requested from a user tap.
  - The Badging API (`navigator.setAppBadge`) works only for installed apps.

## Service worker
| Request | Strategy |
|---|---|
| App shell | Precache, versioned (build hash), cache-first |
| Guides, scam checklist | Stale-while-revalidate |
| `GET /api/feed`, matches, shortlist | Network-first with a cached fallback and an "offline, last updated" banner |
| Mutations, `/api/console/*`, `/console/*`, auth | **Never cache** |

- Delete old caches in `activate`. Serve `/sw.js` with `Cache-Control: no-cache`.
- When a new worker is waiting, show a "New version available" toast.

## Capacitor trigger list
Add a native wrapper only if you need app-store presence, push for users who haven't installed, iOS device APIs the web lacks, or storage durability. Selling memberships on the web avoids app-store billing fees. Keep the code wrapper-ready.
