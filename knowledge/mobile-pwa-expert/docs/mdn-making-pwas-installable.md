# MDN: making PWAs installable

Sources (retrieved 2026-12-12):
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Trigger_install_prompt

## Requirements
- A **web app manifest**, linked from **every page**: `<link rel="manifest" href="manifest.json">`.
- Chromium browsers (Chrome, Samsung Internet, Edge) require these members:
  - `name` or `short_name`
  - `icons` including a **192px** and a **512px** icon
  - `start_url`
  - `display` and/or `display_override`
  - `prefer_related_applications` set to `false` or absent
- An `id` is recommended ("Always include an `id`").
- Served over **HTTPS** (or localhost / 127.0.0.1). `file://` doesn't count.
- **A service worker is not required to be installable.** Many PWAs use one for offline support.

## Where users can install
| Platform | Behavior |
|---|---|
| Android: Chrome with Google Mobile Services, Samsung Internet on Samsung | Installs a **WebAPK**: real launcher, app-switcher and settings entries |
| Android: Firefox, Edge, Opera, or Chrome without GMS | Browser-badged home-screen shortcut |
| iOS 16.3 and earlier | Safari only |
| **iOS 16.4 and later** | Share menu in **Safari, Chrome, Edge, Firefox and Orion** |
| Desktop | Chromium browsers; Safari 17+ (Add to Dock); Firefox doesn't install from a manifest |

## Your own install button
- `<install>` element: declarative, no JavaScript.
- `Navigator.install()`: programmatic.
- The **`beforeinstallprompt`** event (call `prompt()` from your button) is "an older mechanism… only used as a fallback for non-supporting browsers." Feature-detect all three and use whichever exists.

## Install-prompt content
`description` and `screenshots` appear in the install prompt **on Android only**.

## Display
`display: "standalone"` looks like a native app with no browser UI. `display_override` changes the fallback order.

## FANM implications
- The manifest `id` and `start_url` are `/?source=pwa`.
- Icons: 192, 512 and a maskable 512.
- Provide `screenshots` (narrow form factor) for a rich Android dialog.
- iOS has no install prompt, so we show instructions (see `webdev-installation-prompt.md`).
