# FANM v1 build plan (conductor decisions)

Source plan: Juno's wave plan (orchestrator), run by the main session because a subagent can't start other subagents. Each expert owns only the files listed for it. **This file is the shared contract: if your work needs a change to it, say so in your HANDOFF rather than diverging.**

## Stack
- **Static front end.** TypeScript in `src/`, bundled by **esbuild** into `public/app/` by `npm run build`. Use a hash router (`#/home`, `#/funding`, `#/learn`, `#/me`, `#/onboarding`, `#/listing/<id>`), so no server routes are needed.
- **Shared code** in `src/shared/*.ts` is imported by both the browser bundle and Netlify Functions.
  - It must be **erasable TypeScript only**: no enums or namespaces, `import type` for types, and **explicit `.ts` extensions** on relative imports. Node 22 and the build script can then run it directly.
- **Functions** live in `netlify/functions/*.mts` (Netlify bundles them with esbuild). Shared helpers go in `netlify/functions/_lib/*.ts`.
- **Tests:**
  - **Vitest** for unit, content and config tests (`tests/unit`, `tests/content`, `tests/config`, `tests/eval`).
  - **Playwright 1.63.0** (pinned to the installed browsers) plus `@axe-core/playwright` for `tests/e2e`.
  - `npm test` runs Vitest, and `npm run test:e2e` builds and then runs Playwright.
- **CSP:** `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `connect-src 'self'`, `img-src 'self' data:`. So: **no inline scripts, no inline `<style>`, no `style=""` attributes and no inline event handlers.**

## Data (device-only in v1)
localStorage keys, all JSON:

| Key | Shape |
|---|---|
| `fanm.profile.v1` | `Profile` (below) |
| `fanm.shortlist.v1` | `ShortlistItem[]` = `{ listingId: string, stage: "saved" \| "applying" \| "submitted" \| "funded" \| "declined", updatedAt: string /*ISO*/ }[]`. Array order is the user's order. |
| `fanm.deviceId.v1` | a random UUID (`crypto.randomUUID()`). It's only used for the assistant quota. |
| `fanm.installDismissedAt.v1` | ISO date |

```ts
type County = "miami-dade" | "broward" | "palm-beach";
type Profile = {
  county: County;
  district?: number;          // Miami-Dade commission district 1–13, only when county is miami-dade
  stage: "idea" | "started" | "growing";
  forProfit: boolean;         // asked as part of the stage question; default true
  needs: ("money" | "people" | "skills")[];
  yearsInBusiness?: number;   // optional, from Me tab
  employees?: number;         // optional, from Me tab
};
```

## Listings
- **One file: `content/listings/listings.json`**, an array validated by `src/shared/listing-schema.ts` (content-curator owns both).
- The build copies it to `public/data/listings.json`. The assistant function imports the JSON directly.
- `verified` is always `false` in v1. The UI says "Not yet verified by Fanm staff" and links to `sourceUrl`.

## Matching
- `src/shared/matcher.ts` exports `match(profile, listings, today: string) => { listing, fit: "eligible" | "check", reasons: string[] }[]`.
- A **business criteria only** rule decides fit (county, district, for-profit, stage, years, employees, deadline not passed). A criterion the profile doesn't answer gives `"check"`, never a silent exclusion.
- Expired listings are excluded, and so are listings with a non-zero application fee.
- **No identity or demographic fields exist on Profile, and none may be added.**

## Guides and copy
- `content/guides/*.md`: the first line is `# Title`, the second is a one-line summary in italics `_…_`, and the guide ends with a `**Do this this week:**` paragraph. The build converts them to `public/data/guides.json` (`[{ slug, title, summary, html }]`).
- `content/microcopy.json`: a flat `{ "key": "string" }` map, imported by the app.

## Funding assistant: `POST /api/assistant`
Full detail and reasons: ADR 2 (`docs/adr/0002-assistant-api-and-quota.md`). Updated 2026-12-13 after the v1 security review (`docs/reviews/v1-security-review.md`).
- **Request:** `POST` with `Content-Type: application/json` (required; the app must send it).
- **Request JSON:** `{ listingId: string, question: string (1–500 chars), profile: Profile, deviceId: string (uuid) }`. **Unknown fields are rejected with 400, not stripped**, both at the top level and inside `profile`. So a profile carrying any extra field (for example an identity field) is refused.
- **Cross-site protection:** a request is refused with 403 `forbidden`, before the body is read, if:
  - the `Content-Type` media type isn't `application/json`;
  - `Sec-Fetch-Site` is present and isn't `same-origin`; or
  - `Sec-Fetch-Site` is absent, `Origin` is present, and `Origin` doesn't equal the site URL (`URL`, or `DEPLOY_PRIME_URL` on Deploy Previews).

  A request with neither header (for example from curl) is allowed. The rate limit and the spend stop bound it.
- **Response:** `text/event-stream`.
  - `event: delta` with `data: {"text": "..."}` (repeated).
  - Then `event: done` with `data: {"remaining": <number of free questions left this month>}`.
  - Or `event: error` with `data: {"code": "...", "message": "..."}`.
- **Pre-stream errors** return JSON `{ code, message }` with these statuses:
  - 400 `bad_request` (not JSON, fails the schema, or has unknown fields)
  - 403 `forbidden` (fails the cross-site checks above)
  - 404 `unknown_listing`
  - 405 `method_not_allowed`
  - 429 `quota_exceeded` or `rate_limited`. Netlify's own rate-limit 429 may not be JSON; the app treats any 429 without our JSON as `rate_limited`.
  - 503 `not_configured` (no `ANTHROPIC_API_KEY`)
  - 503 `unavailable`, in either of two cases:
    - The quota or budget store is down. It fails closed, with no Claude call.
    - The assistant is turned off or over today's budget. The message is "The assistant is resting for today. Try again tomorrow."
- **In-stream error codes:** `busy`, `bad_input`, `unavailable`, `declined`.
- **Order of checks:** method → cross-site checks → body schema → listing exists → key configured → spend stop → quota reserve → Claude call.
- **Quota:** 3 per calendar month (UTC), counted in the Netlify Blobs store `assistant-quota` with strong consistency. The key is `sha256(deviceId)` plus `/yyyy-mm`, and compare-and-set writes keep it accurate. This is best-effort until accounts exist.
- **Refunds:** a question is refunded only when the call fails before the first `delta` because of an upstream error (`busy`, `bad_input`, `unavailable`) or the 50 s stream deadline. It is **not** refunded when the client cancels the stream (logged as `client_closed`), when the answer is `declined`, or once text has streamed.
- **Spend stop:** two non-secret Netlify env vars with the Functions scope. Changing either needs a redeploy.
  - `ASSISTANT_DISABLED=1` turns the assistant off.
  - `ASSISTANT_DAILY_BUDGET_USD` sets the daily budget. The default is 20 when it's unset; a value that isn't a positive number fails closed.
  - Spend is counted in the same `assistant-quota` store under the key `budget/<yyyy-mm-dd>` (UTC). The value is `{ usd: number }`, an estimate computed from each answer's `usage`.
  - When the assistant is off or at or over budget, it returns 503 `unavailable`.
  - Logs carry `alert: true` when the day crosses 80% and 100% of the budget.
- **The model sees only:** the listing's fields, the Profile fields and the question. No promises, no legal or tax advice, and it always points to the source page.

## Out of scope for v1
Accounts, the database, Stripe, Founding seats, Fanm Fund, community features, the Agent Console, Web Push and grant writing. **Don't add placeholders that pretend these work.**

## Waves
| Wave | Expert | Owns (writes only these) |
|---|---|---|
| 1 | software-architect | `docs/adr/0001-v1-device-only-data.md`, `docs/adr/0002-assistant-api-and-quota.md` |
| 1 | ui-designer-apple-liquid-glass | `src/styles/tokens.css`, `src/styles/glass.css` |
| 1 | ux-designer-apple-hig | `docs/v1-flows.md` |
| 1 | content-curator | `src/shared/listing-schema.ts`, `content/listings/listings.json`, `docs/v1-listings-research.md` |
| 1 | writer | `content/guides/*.md`, `content/microcopy.json` |
| 1 | netlify-engineer | `package.json`, `package-lock.json`, `netlify.toml`, `.gitignore`, `scripts/build.mjs` |
| 2 | api-integration-expert | `netlify/functions/assistant.mts`, `netlify/functions/_lib/**`, `tests/unit/assistant*.test.ts` |
| 2 | software-architect | `src/shared/matcher.ts`, `src/shared/types.ts`, `tests/unit/matcher.test.ts` |
| 2 | mobile-pwa-expert | `public/manifest.webmanifest`, `public/sw.js`, `public/icons/**`, `src/pwa/**`, `tests/unit/sw*.test.ts` |
| 2 | qa-engineer | `tests/unit/listing-schema.test.ts`, `tests/content/**`, `tests/config/**`, `vitest.config.ts` |
| 3 | frontend-builder | `public/index.html`, `src/app/**`, `src/styles/app.css`, `tests/unit/app-*.test.ts` |
| 4 | qa-engineer | `playwright.config.ts`, `tests/e2e/**` |
| Gates | security, compliance, AI quality, Wren and Sable, QA | review, then fixes routed to the owner |
