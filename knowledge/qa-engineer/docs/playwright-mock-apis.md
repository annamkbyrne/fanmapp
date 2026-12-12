# Playwright: mocking APIs

Source: https://playwright.dev/docs/mock (retrieved 2026-12-12)

- Intercept browser requests with `page.route(urlPattern, handler)` (or `context.route`):
  - `route.fulfill({ status, json })` returns a fake response.
  - `route.continue()` lets the request through.
  - `route.abort()` simulates a network failure.
- **Modify a real response:** `const response = await route.fetch(); const json = await response.json(); …; await route.fulfill({ response, json })`.
- Register routes **before** navigating.
- Glob patterns like `'*/**/api/v1/fruits'` match any origin.
- HAR files can record and replay real traffic (`page.routeFromHAR`, `update: true` to record).

## FANM rules
- **CI never calls real Claude, GitHub or Stripe.** E2E tests mock `/api/*` at the browser boundary with `page.route`. Function-level tests inject fake `fetch` (see the agent-console examples).
- Streaming answers are mocked by fulfilling `/api/assistant` with a `text/event-stream` body of our own SSE events.
- Failure paths are first-class tests: 429 → "resting" message, `route.abort()` → offline banner.
