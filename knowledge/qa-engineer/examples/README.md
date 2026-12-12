# QA engineer: worked examples

A tiny static fixture site (`site/`) stands in for the FANM app so the patterns can be run here. In the real repo the same tests point at `netlify dev` or a Deploy Preview URL.

| File | Shows |
|---|---|
| `playwright.config.ts` | Projects for Pixel 7 (Chromium), iPhone 14 (WebKit) and desktop Chromium; a `webServer` that serves the fixture; `--trace off` by default |
| `e2e/fixtures.ts` | A shared `makeAxeBuilder` fixture with FANM's WCAG tags, as recommended in the Playwright accessibility docs |
| `e2e/feed.spec.ts` | Role-based locators, `page.route` mocking `/api/feed`, an error path (429), and an axe scan that must be clean |
| `e2e/streaming-and-offline.spec.ts` | A mocked SSE answer that checks `aria-busy` and the "Answer ready" status, plus a service worker that serves the shell offline |

Run from `knowledge/`:
```bash
npx playwright test --config qa-engineer/examples/playwright.config.ts --project=pixel-7 --project=desktop-chromium --trace off
```
This container has only Chromium installed, so the `iphone-14` (WebKit) project was not run here. CI installs WebKit with `npx playwright install webkit`.

**What the axe scan caught while writing this example:** the first version labeled each card button `aria-label="Save {title} to Shortlist"` while its visible text read "Save to Shortlist". axe flagged `label-content-name-mismatch` (WCAG 2.5.3 Label in Name): voice-control users say what they see, so the visible words must begin the accessible name. The fix, `aria-label="Save to Shortlist: {title}"`, is in `site/index.html`. Keep the scan strict, because this is exactly the bug it exists to catch.
