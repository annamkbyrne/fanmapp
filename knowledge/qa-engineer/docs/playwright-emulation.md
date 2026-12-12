# Playwright: device emulation

Source: https://playwright.dev/docs/emulation (retrieved 2026-12-12)

- Playwright ships a **device registry** (`devices` from `@playwright/test`) with viewport, `deviceScaleFactor`, user agent, `isMobile` and `hasTouch` for real devices, for example `devices['iPhone 13']`, `devices['Pixel 7']` or `devices['Desktop Chrome']`.
- Apply a device per project in `playwright.config.ts`:
```ts
projects: [
  { name: "pixel-7",   use: { ...devices["Pixel 7"] } },     // Chromium
  { name: "iphone-14", use: { ...devices["iPhone 14"] } },   // WebKit
]
```
- Override per test file or describe block with `test.use({ ...devices["iPhone 14"] })`, or set individual options: `viewport`, `locale`, `timezoneId`, `geolocation` plus `permissions`, `colorScheme`, `reducedMotion`, `forcedColors`, `offline`, `javaScriptEnabled`, `userAgent`.
- `reducedMotion`, `forcedColors` and `contrast` emulate the `prefers-reduced-motion`, `forced-colors` and `prefers-contrast` media features.
- With `offline: true`, Chromium and Firefox fail new WebSocket connections but keep already-open ones.
- Each iPhone descriptor uses **WebKit**, so it's only as close to iOS as Playwright's WebKit build. **Real-device checks (Add to Home Screen, push after install) stay on the release checklist.**

## FANM settings
- Projects: `pixel-7` (Chromium), `iphone-14` (WebKit), `desktop-chromium` (console).
- Extra emulation per suite: `reducedMotion: "reduce"` and `colorScheme: "dark"` for the visual-fallback tests, `offline: true` for the offline shell test, and `locale: "es-US"` once Spanish ships.
