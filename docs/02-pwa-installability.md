# 02 — PWA installability on iPhone and Android, and when to use a native wrapper

> Primary sources: MDN Progressive Web Apps guides and WebKit's release blog posts. Researched 2026-12-12.

## 1. What "installable" means (MDN)

From MDN, [*Making PWAs installable*](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable):

1. **A web app manifest**, linked from **every page**:
   ```html
   <link rel="manifest" href="/manifest.webmanifest" />
   ```
2. **Manifest members required by Chromium browsers** (Chrome, Samsung Internet, Edge):
   - `name` or `short_name`
   - `icons` with a **192px** and a **512px** icon
   - `start_url`
   - `display` and/or `display_override`
   - `prefer_related_applications` set to `false` or left out
   - Recommended: an `id` (MDN: "Always include an `id`").
3. **HTTPS** (or `localhost` / `127.0.0.1` during development). Netlify serves HTTPS by default, including on `*.netlify.app` and custom domains.
4. **A service worker is *not* required to be installable** (MDN notes this explicitly). We still want one for offline support and fast loads (§4).

## 2. Platform by platform

### Android

- **Chrome on devices with Google Mobile Services, and Samsung Internet on Samsung devices,** install PWAs as **WebAPKs**: a real launcher entry, an entry in the app switcher and in system settings (MDN).
- Firefox, Edge, Opera, and Chrome without GMS add a **browser-badged home-screen shortcut** instead (MDN).
- Chromium fires `beforeinstallprompt`, so we can show our own "Install the app" button.
- On Android only, the install prompt can show the manifest's `description` and `screenshots`, so include them (MDN).

### iPhone and iPad (iOS / iPadOS)

- **No automatic install prompt and no `beforeinstallprompt`.** The user installs from the **Share menu → Add to Home Screen**. Since **iOS 16.4**, this works from Safari, Chrome, Edge, Firefox and Orion. Before that it was Safari only (MDN).
- **iOS 16.4 also added, for Home Screen web apps only** ([WebKit: Web Push for Web Apps on iOS and iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/); [WebKit: Badging for Home Screen Web Apps](https://webkit.org/blog/14112/badging-for-home-screen-web-apps/)):
  - **Web Push.** The app must be added to the Home Screen first, and permission can only be requested **in response to a direct user action** (for example, tapping "Turn on Monday Matches reminders"). Notifications follow Focus modes.
  - The **Badging API** (`navigator.setAppBadge()`), available only to Home Screen web apps, not to Safari tabs.
  - Support for the manifest `id` member.
- **What this means for Fanm:**
  - Build an **iOS install helper**: detect iOS Safari and not-yet-installed (`!window.matchMedia('(display-mode: standalone)').matches` and `!navigator.standalone`), then show a short illustrated "Tap Share, then Add to Home Screen" sheet. Show it after value is proven (for example, after the Scorecard result), never on first load.
  - **Monday Matches push reminders on iPhone only work after install,** so the install helper and the "turn on reminders" button belong together.
  - Email stays the reliable channel for the Monday briefing. Push is a bonus.
  - Add `apple-touch-icon` link tags (180×180) so the Home Screen icon looks right. iOS has historically used them in preference to manifest icons.
  - Plan for iOS storage eviction. Treat local data as a cache and keep the source of truth on the server.

### Desktop (nice to have)

Chromium browsers install manifest-based PWAs on every desktop OS. Safari 17+ on macOS Sonoma has *File → Add to Dock*. **Firefox desktop does not install PWAs from a manifest** (MDN).

## 3. Manifest for The FANM Collective (starting point)

```json
{
  "id": "/",
  "name": "The FANM Collective",
  "short_name": "FANM",
  "description": "Funding matches, a clear path and a village of founders for South Florida women founders.",
  "start_url": "/?source=pwa",
  "scope": "/",
  "display": "standalone",
  "background_color": "#FFFFFF",
  "theme_color": "#1F1F1F",
  "lang": "en-US",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "screenshots": [
    { "src": "/screens/feed-mobile.png", "sizes": "1080x1920", "type": "image/png", "form_factor": "narrow", "label": "Your matched funding feed" }
  ],
  "shortcuts": [
    { "name": "Monday Matches", "url": "/matches" },
    { "name": "Funding-Ready Scorecard", "url": "/scorecard" }
  ]
}
```

The colors are placeholders for the Designer. Serve the manifest with `Content-Type: application/manifest+json` (set in `netlify.toml`, see [03](03-architecture-netlify.md)).

## 4. Service worker plan

MDN's guides cover the service worker lifecycle (register → install → activate → fetch) and offline strategies ([MDN: Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API); [MDN CycleTracker tutorial: Service workers](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Tutorials/CycleTracker/Service_workers)).

| Request type | Strategy | Why |
|---|---|---|
| App shell (HTML, CSS, JS, icons) | Precache with a versioned cache name; cache-first | Instant loads; works offline |
| Learn Library guides, scam checklist | Stale-while-revalidate | Readable offline, refreshes quietly |
| Feed, Matches, Shortlist (`/api/*` GET) | Network-first, fall back to the last cached copy with an "Offline, last updated…" banner | Data must be fresh, but an offline view is better than an error |
| Anything authenticated or mutating (`POST`, `/api/agents/*`, `/api/approve`) | **Never cache** | Security and correctness |
| Agent Console pages | **Never cache** | Admin data must not persist on shared devices |

Rules:

- Bump the cache version on every deploy (inject the Netlify `COMMIT_REF` or a build hash at build time) and delete old caches in `activate`.
- Send `Cache-Control: no-cache` for `/sw.js` (and the HTML) so updates are picked up. Show a "New version available, refresh" toast when a new worker is waiting. This matters because the Agent Console's **Approve** button triggers redeploys ([04](04-agent-console.md)).
- Use a library (Workbox) or hand-roll it. Either is fine; hand-rolled keeps dependencies near zero for a static site.

## 5. When you would need a native wrapper (Capacitor) instead

[Capacitor](https://capacitorjs.com/docs) wraps the same web build in native iOS and Android shells ([Capacitor workflow](https://capacitorjs.com/docs/basics/workflow): `npx cap sync` copies the web bundle into the native projects).

**Stay a PWA (recommended for launch) while:**

- Distribution by link, QR code, email and social is enough (it fits a community product that grows by referral).
- Features are content, forms, feeds, chat with an AI assistant, and email plus push reminders. All of this works in a PWA, including push on iOS 16.4+ once installed.
- You want one deploy on Netlify, instant updates and no app-store review cycle.

**Move to Capacitor (or a native app) when one of these becomes a real requirement:**

1. **App Store / Play Store presence** is needed for credibility, sponsors or discoverability. (Android alternative: publish the PWA itself to Google Play as a Trusted Web Activity; MDN links Google's guide, and PWABuilder can package it.)
2. **Push notifications must reach iPhone users who haven't installed the PWA,** or you need richer notification features than Web Push gives.
3. **Device APIs the web doesn't offer on iOS:** background sync or fetch, reliable background tasks, contacts, NFC, advanced camera or document scanning, biometric unlock tied to secure storage.
4. **In-app purchases** sold inside a store app. Note the trade-off: Apple and Google store rules can require their billing for digital memberships, which adds fees on top of the $29/mo plan. **Selling memberships on the web avoids this,** which is a strong reason to stay web-first.
5. **Storage durability** on iOS becomes a problem for offline-heavy use.

Caveat (secondary source): Apple can reject thin WebView wrappers under App Store guideline 4.2, so a Capacitor app needs real native value, not just a wrapped website.

**Recommendation:** launch as a PWA on Netlify. Keep the code wrapper-ready (no hard dependency on browser-only install flows, a responsive layout, a feature-detection layer for push), so adding Capacitor later is mostly packaging.

## Sources

- MDN, Making PWAs installable: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- MDN, Web app manifest reference: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest
- MDN, Service Worker API: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
- MDN, Trigger installation from your PWA: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Trigger_install_prompt
- WebKit, Web Push for Web Apps on iOS and iPadOS: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
- WebKit, Badging for Home Screen Web Apps: https://webkit.org/blog/14112/badging-for-home-screen-web-apps/
- Capacitor docs: https://capacitorjs.com/docs and https://capacitorjs.com/docs/basics/workflow
- web.dev, PWA installation and WebAPKs: https://web.dev/learn/pwa/installation
