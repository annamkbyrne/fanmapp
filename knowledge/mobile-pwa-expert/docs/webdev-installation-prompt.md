# web.dev: installation prompt

Source: https://web.dev/learn/pwa/installation-prompt (retrieved 2026-12-12)

## Custom install flow (Chromium)
1. Listen for `beforeinstallprompt`. Call `e.preventDefault()` to suppress the default mini-infobar, and save the event.
2. Show your own install UI at a good moment, for example after a critical journey or sign-up. The page suggests patterns like the side menu, or after completing an order.
3. On click, call `deferredPrompt.prompt()`, then `await deferredPrompt.userChoice` → `{ outcome: "accepted" | "dismissed" }`. **The deferred prompt can be used only once.**

The event **won't fire** if:
- the app is already installed (desktop and Android WebAPK),
- the app fails the install criteria, or
- the device can't install (kiosk mode, missing permissions).

## Richer dialog
With `description` and `screenshots` in the manifest, Chrome on Android swaps the small "Add to home screen" infobar for a larger, app-store-like dialog.

## Fallback: iOS and other browsers
"If the browser doesn't support the `beforeinstallprompt` or the event does not fire, there is no other way to trigger the browser's installation prompt." On platforms with manual install, like iOS, show instructions. **Show them only in browser mode:**
```css
#installInstructions { display: none }
@media (display-mode: browser) { #installInstructions { display: block } }
```
In JavaScript, also check `navigator.standalone` (iOS Safari) and `matchMedia('(display-mode: standalone)')`.

## FANM rule
Show the install helper only after value is delivered (after Scorecard results), never on first paint. If she dismisses it, wait 14 days before showing it again. Track `userChoice` outcomes without personal data.
