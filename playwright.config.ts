import { defineConfig, devices } from "@playwright/test";

// All three projects run on Chromium. There is no WebKit in this environment, so the
// "iphone-like" project uses the iPhone 14 viewport, touch and pixel ratio on Chromium. It is NOT Safari.
// Real iOS Safari checks stay on docs/v1-release-checklist.md.
const PORT = Number(process.env.E2E_PORT ?? 4173);
const iphone14 = devices["iPhone 14"];

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: /.*\.spec\.ts/,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"]],
  timeout: 30_000,
  expect: { timeout: 7_000 },
  use: {
    baseURL: process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`,
    trace: "off",
    serviceWorkers: "block", // opt in per test (offline spec) so route mocks always see the requests
  },
  projects: [
    {
      name: "iphone-like",
      // The iPhone 14 descriptor (390x844, DPR 3, isMobile, hasTouch, iOS user agent) forced onto Chromium.
      use: { ...iphone14, defaultBrowserType: "chromium", browserName: "chromium" },
    },
    { name: "pixel-7", use: { ...devices["Pixel 7"], browserName: "chromium" } },
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], browserName: "chromium" } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `node tests/e2e/server.mjs ${PORT}`,
        url: `http://127.0.0.1:${PORT}/manifest.webmanifest`,
        reuseExistingServer: !process.env.CI,
        timeout: 20_000,
      },
});
