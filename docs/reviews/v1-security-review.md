# v1 security review: assistant function, headers, service worker, build, dependencies

**Reviewer:** Vera (security-expert) · **Date:** 2026-12-13 · **Scope:** `netlify.toml`, `netlify/functions/assistant.mts`, `netlify/functions/_lib/**`, `public/sw.js`, `src/pwa/**`, `scripts/build.mjs`, `package.json` (+ lockfile), `.gitignore`, `tests/config/secret-scan.test.ts`. **Out of scope:** `src/app/**` and `public/index.html` (being built now; separate pass).

**Read first:** CLAUDE.md, `docs/v1-plan.md`, ADR 0001, ADR 0002, all of `knowledge/security-expert/`.

## Verdict: **PASS WITH FIXES**

No blockers. The design is sound where it matters: the key is read only on the server and never echoed, the model never sees the device ID, upstream errors are mapped to fixed safe messages, logs have no field that can carry personal data, quota writes use real compare-and-set, and the service worker never touches `/api/*`. The should-fixes below close one real spend-amplification path (cross-site drive-by), add a global spend stop, and tidy headers and content hygiene. **They should land before public launch.** The project lead must also set the Anthropic spend limit before launch (see "Project lead").

## Checks run

| Check | Result |
|---|---|
| `npx vitest run` | 13 files, 261 tests, all passed |
| `npx tsc --noEmit -p .` | clean (exit 0) |
| `git grep -nE "sk-ant-\|ghp_\|github_pat_\|sk_live_\|BEGIN .*PRIVATE"` excluding `knowledge/` | Only prose in docs/skills, scanner patterns in tests, and obvious test fakes (`sk-ant-test-not-real`, `sk-ant-leak`). **No real secret.** |
| `npm audit --omit=dev` and `npm audit` | 0 vulnerabilities (registry reachable) |
| Installed runtime versions | `@anthropic-ai/sdk` 1.20.0, `@netlify/blobs` 11.1.13, `zod` 4.6.7; `package-lock.json` is committed |
| SDK key handling | The Anthropic SDK's logger redacts `x-api-key` (`node_modules/@anthropic-ai/sdk/internal/utils/log.js`) |
| Blobs CAS API | `setJSON` supports `onlyIfNew` / `onlyIfMatch` and returns `{ modified }` in 11.1.13, matching the adapter |

## Threat model (STRIDE, assistant flow)

Flow: browser → `POST /api/assistant` → Netlify rate limit → handler (method, body, schema, listing, key, quota CAS) → Anthropic (stream) → SSE back to browser.

| # | STRIDE | Threat | Control in place | Status |
|---|---|---|---|---|
| 1 | Spoofing / DoS | Fresh UUID per request resets the device quota | Accepted in ADR 2: quota is a fairness meter. Cost bounded by IP rate limit (5/60 s), per-request caps, Anthropic spend limit | OK by design; see S2, P1 |
| 2 | DoS (spend) | A third-party site makes its visitors' browsers POST to us (`text/plain`, no preflight), spreading load over many IPs to dodge the per-IP limit | **None today** | **S1** |
| 3 | DoS (spend) | Long or runaway generations | `max_tokens` 2048, `effort: "low"`, SDK timeout 45 s, `maxRetries: 1`, 50 s stream deadline, abort on client cancel | OK |
| 4 | Tampering | Concurrent requests from one device exceed 3 | Strong-consistency store, `onlyIfNew` / `onlyIfMatch`, 3 attempts then 429, missing etag fails closed | OK |
| 5 | Tampering | Caller addresses arbitrary quota keys | Key = `sha256(uuid)/yyyy-mm`, built only on the server after `z.uuid()` | OK |
| 6 | Tampering (prompt injection) | Question or listing text tries to override rules or close the data tags | Byte-stable system prompt labels data as untrusted; `safeJson` escapes `<` so tags can't be closed (tested); listing comes from the bundle, never the client; model has **no tools**; `sourceUrl` line is appended server-side if missing | OK; residual risk is bad *text* only, see F1 |
| 7 | Info disclosure | Key reaches a response, log or the browser | Read only in `readApiKey`; never logged; SDK redacts; not in `netlify.toml`; no-key path returns 503 before quota or Claude | OK |
| 8 | Info disclosure | Profile or device ID reaches logs or the model | `LogEntry` type has no field for them (tested); model gets listing + business-only Profile (strict schema rejects extra fields) + question; device ID and hash never sent | OK |
| 9 | Info disclosure | Upstream error details reach the founder | `mapUpstreamError` uses status only; messages are fixed strings; outer catch logs no error detail | OK |
| 10 | Info disclosure | SW or CDN caches an answer | SSE and JSON responses send `no-store`; SW returns early for `/api/*`, non-GET and cross-origin | OK |
| 11 | Repudiation | n/a for v1 (no accounts, no console) | Structured outcome logs with request ID | OK |
| 12 | Elevation | n/a for v1 (no privileged endpoints) | — | — |

## Findings

### Blockers
None.

### Should-fix (before public launch)

**S1. Cross-site drive-by spend: require JSON and same-origin.** Owner: **api-integration-expert**
- Where: `netlify/functions/_lib/assistant-handler.ts:28-38` (no `Content-Type` or origin check; body read with `req.text()` and parsed whatever the type).
- Why: any website can run `fetch("https://<fanm>/api/assistant", { method: "POST", mode: "no-cors", body: JSON.stringify({...}) })`. That is a CORS "simple request" (`text/plain`), so there's no preflight. The attacker can't read the answer, but **we pay for it**, and each visitor brings a new IP and a new UUID, which sidesteps both the quota and the per-IP rate limit.
- Fix (both, defense in depth, per `knowledge/security-expert/docs/owasp-csrf.md`), after the method check and before reading the body:
  1. Reject unless the `content-type` media type is `application/json` → 400 `bad_request`. A cross-site `application/json` POST needs a preflight, which fails because we send no CORS headers.
  2. If `Sec-Fetch-Site` is present and not `same-origin` → 400 `bad_request` (or a new 403 `forbidden`; if so, software-architect adds it to the contract). If it is absent and `Origin` is present, `Origin` must equal `process.env.URL` (or `DEPLOY_PRIME_URL` on previews).
  3. Tests: `text/plain` body → 400 with no quota use and no Claude call; `Sec-Fetch-Site: cross-site` → rejected; `same-origin` → OK; missing both headers (curl) → allowed (server-to-server abuse stays bounded by S2 and P1).
- Note for frontend-builder: the app must send `Content-Type: application/json`.

**S2. Add a global spend stop for the assistant.** Owner: **api-integration-expert** (contract change via **software-architect**)
- Where: `netlify/functions/assistant.mts` / `_lib/assistant-handler.ts` (no app-level budget exists).
- Why: the device quota is resettable by design, and the IP limit allows up to 7,200 requests per IP per day. At `max_tokens` 2048 on `claude-opus-5-5` ($4 / $20 per MTok) one request costs up to about $0.05, or about $0.10 with the one SDK retry, so a single IP can cost up to roughly $360 a day. The Anthropic spend limit (P1) is the hard backstop, but when it trips it also cuts off honest founders until someone acts, and we'd learn about it late.
- Fix: per the `rate-limits-spend` skill, Layer 2:
  1. A kill switch: if env `ASSISTANT_DISABLED=true`, return 503 `unavailable` before quota and Claude (lets the project lead stop spend with one env change and a redeploy).
  2. A daily counter in the same strong-consistency store, key `budget/<yyyy-mm-dd>`, incremented from `usage` after each call (CAS, best effort). Before reserving quota, if it's over `ASSISTANT_DAILY_BUDGET_USD` (default, say, $20), return 503 `unavailable` with "The assistant is resting for today." Log `alert: true` at 80% and 100%.
  3. Tests with the in-memory Blobs fake.

**S3. Function responses lack `X-Content-Type-Options: nosniff`.** Owner: **api-integration-expert**
- Where: `netlify/functions/_lib/assistant-sse.ts:4-8` (`SSE_HEADERS`) and `netlify/functions/_lib/assistant-errors.ts:31` (`JSON_HEADERS`).
- Why: `netlify.toml` `[[headers]]` don't apply to function responses (`knowledge/security-expert/docs/owasp-http-headers.md`). Every function must set its own.
- Fix: add `"x-content-type-options": "nosniff"` to both header maps; also set `content-type: text/event-stream; charset=utf-8`. Add a test that asserts both on a JSON error and on an SSE success.

**S4. A client cancel before the first text delta refunds the question.** Owner: **api-integration-expert**
- Where: `netlify/functions/_lib/assistant-handler.ts:131-133` with `cancel()` at `:149-155`.
- Why: `cancel()` aborts the stream, the SDK throws, the catch sees `sentText === false` and refunds. A client can let Claude think (billed thinking tokens) and disconnect just before text arrives, at no quota cost. Low impact because the quota is resettable anyway, but the refund rule in ADR 2 is meant for *our* failures, not hers.
- Fix: set a `cancelledByClient` flag in `cancel()`, and in the catch skip the refund (and the `fail` send) when it's set; log `outcome: "client_closed"`. Keep refunds for the 50 s deadline and upstream errors. Add a test.

**S5. Guides HTML is not sanitized at build time.** Owner: **netlify-engineer**
- Where: `scripts/build.mjs:128` (`marked.parse` output goes straight into `public/data/guides.json`).
- Why: `marked` passes raw HTML and `javascript:` links through. Today `content/**` is written by the team, but the Agent Console's allow-list will let agents propose `content/**` changes. The CSP (`script-src 'self'`, no `'unsafe-inline'`) blocks inline scripts, event handlers and `javascript:` URLs, so this is defense in depth, not an open hole.
- Fix: fail the build if a guide contains raw HTML (any `html` token from `marked.lexer`) or a link/image whose URL isn't `https:` or a same-site relative path. Add a content test in `tests/content/` (qa-engineer) that runs the same check.

**S6. `.gitignore` doesn't ignore `*.key`.** Owner: **netlify-engineer**
- Where: `.gitignore:7-8` (has `.env*` and `*.pem` only).
- Fix: add `*.key`, `*.p12` and `*.pfx`, matching the DENY list in CLAUDE.md. The secret-scan test already fails on a tracked `.key`, so this is belt and braces.

### Notes (no action needed for v1 unless the owner agrees)

- **N1. Pin runtime dependencies exactly.** `package.json:27-29` uses `^` for `@anthropic-ai/sdk`, `@netlify/blobs` and `zod`, which run in production. The committed lockfile protects builds only if the build installs from it. Owner: netlify-engineer. Fix: exact versions for the three runtime deps, and confirm the Netlify build log shows `npm ci` (or set it). Also align `engines.node` (`package.json:6`, `>=20`) with the plan's Node 22 and set `NODE_VERSION=22` for the build.
- **N2. Permissions-Policy** (`netlify.toml:28`) omits `payment=()`, which our header note lists. Add it (and `usb=()` if wanted). Owner: netlify-engineer.
- **N3. CSP is strong** (`netlify.toml:24`): no `'unsafe-inline'`, no `'unsafe-eval'`, `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, `connect-src 'self'`. Optional later: a `report-to` endpoint so violations are visible. No change needed.
- **N4. Public source maps.** `scripts/build.mjs:22,31` emits `public/app/*.map`, which are publicly served. The front end holds no secrets, so this is acceptable; turn them off for production if the team prefers. The SW already refuses to cache `.map`.
- **N5. Body size is checked after reading.** `assistant-handler.ts:30-33` reads the whole body, then checks 8,000 chars. Netlify caps payloads at 6 MB, so the exposure is bounded. Optional: reject early on `content-length > 8000`.
- **N6. Contract divergences for software-architect.** (a) The handler returns a pre-stream **503 `unavailable`** on store failure (`assistant-errors.ts:21`); the plan and ADR 2 don't list it. Keep the behavior (it fails closed) and add it to the contract. (b) The schema **rejects** unknown fields (`strictObject`), while ADR 2 says they are "stripped". Rejecting is safer; update the ADR wording.
- **N7. Quota retention.** Past-month keys are never deleted (ADR 2 follow-up). They're pseudonymous counters, so this is low risk; keep it on netlify-engineer's list.
- **N8. Netlify's own 429.** When the platform rate limit fires, Netlify returns its own 429, not our `{ code, message }` JSON. The frontend must handle a non-JSON 429 as `rate_limited`.
- **N9. HSTS `preload; includeSubDomains`** (`netlify.toml:25`) is fine on `*.netlify.app`. On a custom domain it commits every subdomain to HTTPS for two years; that's the project lead's call (P3).
- **N10. Service worker:** verified `public/sw.js:46-57` and `src/pwa/sw-routes.ts:21-39` return network-only for `/api`, `/console`, `/sw.js`, any non-GET and any cross-origin request; only `/` and `/index.html` are stored from navigations, only `res.ok` responses are cached, and stale caches are deleted on activate. `SKIP_WAITING` only comes from same-origin pages. The parity test keeps the two copies equal. No findings. `src/pwa/install.ts` and `register.ts` store nothing sensitive. `src/pwa/make-icons.mjs` is a dev-only script, not shipped.
- **N11. Secret-scan test** (`tests/config/secret-scan.test.ts`) is good: it covers tracked and untracked-not-ignored files, uses realistic token shapes, bans even bare prefixes in shipped paths, has a self-check, and its only exclusion (`knowledge/`) is documented. Optional: add `sk-ant-admin`, `xox[baprs]-` and `AKIA[0-9A-Z]{16}` shapes later.

### Items for the frontend pass (not this review)
- **F1.** Render assistant deltas as **text only** (`textContent`), never as HTML or Markdown, and linkify only the listing's own `sourceUrl` (it's already validated as `https://` in `src/shared/listing-schema.ts:43`). This makes any injected link in model output harmless.
- **F2.** Send `Content-Type: application/json` (see S1) and handle a non-JSON 429 (N8).
- **F3.** No `innerHTML` for anything except the build-produced guides HTML.

## Project lead
- **P1 (required before launch).** In the Claude Console, set a **monthly spend limit and an alert** on the workspace that holds the FANM `ANTHROPIC_API_KEY` (`docs/06` §3 step 2). Suggested start: a limit you'd accept losing in a bad month, and an alert at 50%. Use a dedicated workspace and key for FANM so the limit only affects this app.
- **P2.** Set `ANTHROPIC_API_KEY` in Netlify with the **Functions** scope only (not Builds, not a `VITE_`-style name), then redeploy. Never paste it into chat or a ticket.
- **P3.** Decide whether the custom domain should keep HSTS `includeSubDomains; preload` (N9).
- **P4.** Confirm the Netlify plan's rate-limit rule budget (2 on Free/Personal, 5 on Pro). The assistant uses one.

## Sign-off
security-expert: **PASS WITH FIXES.** Blocking items: none. Re-review needed for S1 and S2 (they touch `netlify/**`); S3 to S6 can be checked by QA from their tests.
