# Mobile/PWA expert: worked examples

| File | Shows | Run |
|---|---|---|
| `manifest.webmanifest` + `manifest.test.mts` | An installable FANM manifest checked against MDN's Chromium requirements (name, 192/512 icons, start_url, display, no prefer_related_applications) plus the recommended `id`, a maskable icon, and the description and screenshots Android shows in the install dialog. | `npm test` |
| `sw.js` + `sw-strategy.mjs` + `sw-strategy.test.mts` | A service worker whose routing decision is a pure function (`strategyFor`), unit-tested so console, auth and mutation requests are **never** cached. | `npm test` |
| `install-helper.mjs` + `install-helper.test.mts` | Decides which install UI to show: the Android prompt (`beforeinstallprompt`), iOS Share-sheet instructions, or nothing (already installed, dismissed recently, or before value). | `npm test` |

The QA engineer's Playwright example loads `sw.js` in a real Chromium to prove it registers and serves the shell offline.
