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

---

## Re-review (2026-12-13, after commit `f281550`)

**Scope:** `netlify/functions/assistant.mts`, `netlify/functions/_lib/*` (new `assistant-budget.ts`), `tests/unit/assistant.test.ts`, the amended ADR 0002, plus S5/S6/N1/N2 in `scripts/build.mjs`, `.gitignore`, `package.json`, `netlify.toml`.

### Checks
| Check | Result |
|---|---|
| `npx vitest run` | 24 files, 474 tests, all passed |
| `npx tsc --noEmit -p .` | clean |
| Token-shaped secret grep (excluding `knowledge/`) | no matches |
| `npm audit --omit=dev` | 0 vulnerabilities |
| `npm ls --omit=dev` | `@anthropic-ai/sdk@1.20.0`, `@netlify/blobs@11.1.13`, `zod@4.6.7`, same as the lockfile |

### Points the coordinator asked me to confirm
| Point | Confirmed? | Evidence |
|---|---|---|
| 403 for a non-JSON content type | **Yes.** The media type must be exactly `application/json` (a charset is allowed). This runs before the body is read. | `_lib/assistant-handler.ts:31-39,46-50`; `_lib/assistant-errors.ts:23`; tests at `assistant.test.ts:276,281,311` |
| `Sec-Fetch-Site: none` or `same-site` is refused | **Yes.** Only `same-origin` passes. `cross-site`, `same-site` and `none` all get 403, and `cross-site` wins even when `Origin` matches. | `assistant-handler.ts:34-35`; tests `:286,292` |
| A request with neither header is allowed | **Yes**, by design (curl or server-to-server). It's bounded by the IP rate limit and the spend stop, but see R1. | `assistant-handler.ts:38`; test `:306` |
| `Origin` is refused when `URL` and `DEPLOY_PRIME_URL` are both unset | **Yes.** An empty allow-list fails closed. | `assistant.mts:69`, `assistant-handler.ts:37`; test `:295-298` |
| A budget read failure fails closed | **Yes.** `checkSpendStop` throws, and the outer catch returns 503 `unavailable` with no quota use and no Claude call. A malformed `ASSISTANT_DAILY_BUDGET_USD` also fails closed. | `_lib/assistant-budget.ts:20-25,35-47`; `assistant-handler.ts:83-87,98-101`; test `:361` |
| Cancelled calls aren't counted in the budget | **Confirmed as a fact, but it's a gap, not a safe property.** See R1. | `assistant-handler.ts:149-151,164-168` |

S3 is fixed: `nosniff` and `charset=utf-8` are now on both the JSON and SSE header maps (`assistant-errors.ts:35-39`, `assistant-sse.ts:4-9`). S4 is fixed: a client cancel is never refunded, logs `client_closed` and sends no error event (`assistant-handler.ts:164-168,186-193`; test `:398`).

### Other items that landed
| Item | Status |
|---|---|
| S5: guides refuse raw HTML and non-https or scheme URLs | **Landed.** `scripts/build.mjs:113-127` fails the build on any `html` token, and on a link or image that isn't `https:` or scheme-less relative. It strips control and space characters before checking the scheme, and refuses `//` and `\`. A content test is in `tests/content/guide-security.test.ts`. |
| S6: `.gitignore` | **Landed.** `*.key`, `*.p12` and `*.pfx` were added (`.gitignore:10-12`). |
| N1: exact runtime pins and Node 22 | **Landed.** Exact versions in `package.json` and the lockfile, `engines.node` set to `>=22 <23`, and `NODE_VERSION = "22"` in `netlify.toml:11-13`. *Still unverified:* whether Netlify's build log shows `npm ci`. Check it on the first deploy. |
| N2: `payment=()` | **Landed** (`netlify.toml:32`). |

### New findings
**R1 (should-fix): aborted calls bypass the daily budget.** Owner: **api-integration-expert**
- Where: `_lib/assistant-handler.ts:149-151`. `recordSpend` runs only after `final()` resolves. The catch branch (`:163-181`) records nothing, whether the cause is a client cancel, the 50 s deadline or an SDK timeout.
- Why it matters: a client that needs no browser (no headers, so the cross-site check allows it) can send a request and drop the connection after a few seconds. Anthropic still bills the input and thinking tokens, the quota is not refunded (S4), but the budget never moves. Use fresh UUIDs and the device quota doesn't matter either. **So the spend stop can be avoided entirely.** Only the per-IP rate limit and the Anthropic spend limit (P1) remain. ADR 0002 line 72 says a client cancel or a failure *is* counted, so the code doesn't match the ADR.
- Fix:
  - When `cancelledByClient` is set, or the abort came from the deadline or an SDK timeout (no HTTP status), call `recordSpend` with a **worst-case** estimate. Use input of about `ceil((SYSTEM_PROMPT.length + user.length) / 3)` tokens, output of `MAX_TOKENS`, and fallback prices. That's about $0.06, and over-counting a rare honest cancel is fine. Run it fire-and-forget, or before `return`, so it can't hold up anything.
  - If you want a tighter estimate, use the partial usage the stream has already seen (`message_start` / `message_delta`), when it's there.
  - Leave errors with an HTTP status (4xx/5xx before generation) uncounted.
  - Tests: (a) a cancel before the first delta raises today's `usd` above 0; (b) a deadline abort does too; (c) 10 cancelled calls with fresh UUIDs reach a $0.50 budget and the next call gets 503 "resting".

**R2 (should-fix): pin the SDK log level.** Owner: **api-integration-expert**
- Where: `_lib/assistant-claude.ts:33-38`. With no `logLevel` set, the SDK reads the `ANTHROPIC_LOG` environment variable (`node_modules/@anthropic-ai/sdk/client.js:166-168`). At `debug` level it logs request details (`internal/utils/log.js:87-95`), which would include the question and profile. It masks the API key, but not the body.
- Why it matters: one env var set while debugging would write founders' questions to Netlify function logs and make the "we don't save them" claim false.
- Fix: pass `logLevel: "warn"` in the `new Anthropic({...})` options. The option overrides the env var. Add a test that `ANTHROPIC_LOG=debug` produces no log output containing the question.

**R3 (note): a lost budget write isn't logged.** `recordSpend` returns silently when `addSpend` returns `null` (`assistant-handler.ts:199-201`), but ADR 0002 says "a lost write is logged". Add `deps.log({ ..., outcome: "budget_write_lost", alert: true })`. Owner: api-integration-expert.

**R4 (note): fallback pricing is an assumption.** `PRICE_FALLBACK` ($5 / $25) assumes `fallbacks: "default"` routes to a model priced like Opus 4.8. I haven't verified which models "default" routes to. If it can route to a pricier model, raise the constant. Owner: api-integration-expert, checking the live docs.

**R5 (note, routing only): the system prompt changed in `f281550`.** It now has the fee and deadline wording, the "I'm an AI" rule and the anti-deception rule. Listing `notes` are now stripped before the model sees them, which is good for both privacy and injection. Prompt changes need the **ai-quality-evaluator** gate re-run. That's not a security finding.

### Privacy claim "We don't save them" (question, profile, device ID)
| Where | Persists? | Basis |
|---|---|---|
| Our Blobs store | **No** question or profile. **A SHA-256 hash of the device ID** is stored as part of the monthly quota key, plus a daily dollar total with no identifier. | `_lib/assistant-quota.ts:27-29`, `_lib/assistant-budget.ts:27` |
| Our function logs | **No.** `LogEntry` has no field for them, and this is tested (`assistant.test.ts:568`). | Code and test. *Holds only after R2 is fixed.* With `ANTHROPIC_LOG=debug`, the SDK would log the body. |
| Netlify platform request logs | **Unverified.** My understanding is that Netlify function logs hold only what the function writes to stdout/stderr, plus a platform line per call (request ID, duration, memory). Netlify's traffic and log-drain records hold request metadata (method, path, status, IP, user agent), not POST bodies. **No note in `knowledge/` covers this**, so I haven't checked it against Netlify's docs. Separately, the rate limiter and the edge do process the **IP address** transiently. | Not sourced |
| Anthropic | The question, the business profile and the listing **are sent to Anthropic** as a processor, and are kept under Anthropic's API data-retention terms. I haven't verified the retention period from a note in `knowledge/`. | ADR 0002; `docs/06` §1 |
| The founder's device | Profile and device ID live in `localStorage` (ADR 1). The app does **not** save questions (`src/app/store.ts` keeps only profile, shortlist, device ID and the install-dismissed date). | Code |

**Recommended wording for compliance-guardian:** "Fanm doesn't save your questions or your business details. To answer, we send your question, your business details and the listing to our AI provider, Anthropic. To count your 3 free questions, we keep a scrambled code for your device, not your name or email." **Don't** say the device ID isn't stored at all. Until netlify-engineer confirms the platform-log point against Netlify's docs, keep any claim about Netlify's logs out of the copy.

### Re-review verdict: **PASS WITH FIXES**
- S1, S3, S4, S5, S6, N1 and N2 are closed. S2 is mostly closed: the kill switch, fail-closed reads and alerts work, but **R1 lets aborted calls skip the budget**.
- R1 and R2 are should-fixes and must land before public launch, because both protect a stated control: the spend stop and the privacy claim. Neither is a blocker while P1 (the Anthropic spend limit) is set and no one sets `ANTHROPIC_LOG`.
- I'll re-review R1 and R2 (they touch `netlify/**`). QA can verify R3 from its test.

---

## Re-review 2 (2026-12-13, R1-R4 fixes)

**Checks:** `npx vitest run` passes 481 of 481 tests, and `npx tsc --noEmit -p .` is clean. The coordinator reports e2e at 324 of 324 and `npm audit` at 0. I didn't re-run either.

| Item | Status | Evidence |
|---|---|---|
| R1: aborted calls count toward the budget | **Closed.** A client cancel, and any error with no HTTP status (deadline, timeout, dropped connection), now records a worst-case estimate: input from the request size, output at `MAX_TOKENS`. When the stream has already reported partial usage, that is used instead. Errors that carry a status are not billed, and the quota refund rules are unchanged. | `_lib/assistant-budget.ts:72-81`, `_lib/assistant-handler.ts:124,165-169,186`, `_lib/assistant-claude.ts:57-62,82`; tests `assistant.test.ts:454,464` |
| R2: SDK log level | **Closed.** `logLevel: "warn"` is set, which overrides `ANTHROPIC_LOG`. A test with `ANTHROPIC_LOG=debug` shows the question, the system prompt and the key never reach the console. | `_lib/assistant-claude.ts:39`; `assistant-claude.test.ts:84` |
| R3: lost budget write | **Closed.** It logs `outcome: "budget_write_lost"` with `alert: true`. | `assistant-handler.ts:206-208`; test `:393` |
| R4: fallback pricing | **Closed by over-counting.** `PRICE_FALLBACK` is set to the highest list price ($10 / $50) and the reason is written in the code. Lower it only after checking the live docs. | `_lib/assistant-budget.ts:9-14` |

**Notes (no action needed for v1):**
- The worst-case estimate uses Opus 5.5 prices, not the fallback rate. That's acceptable, because a fallback runs only after a refusal.
- After a client disconnect, the budget write runs inside the stream's `start()`. I haven't verified that Netlify always lets it finish. Over-counting elsewhere and the Anthropic spend limit (P1) cover the gap.

**Re-review 2 verdict: PASS.** Every security finding from this review is closed. Before launch the project lead still has to do P1 (Anthropic spend limit and alert, required) and P2 (key with Functions scope only), and keep `ANTHROPIC_LOG` unset. The Netlify platform-log point in the privacy claim is still unverified. Until netlify-engineer confirms it from Netlify's docs, compliance-guardian should keep it out of the copy.

---

## Re-review 3 (demo mode, 2026-12-13, uncommitted working tree)

**Scope:** the new `netlify/functions/_lib/assistant-demo.ts`, plus the changes to `_lib/assistant-handler.ts`, `assistant.mts`, the demo tests in `tests/unit/assistant.test.ts`, and the re-export in `tests/eval/demo-responder.ts`. **Checks:** vitest passes 544 of 544, and tsc is clean (both re-run by me).

1. **New abuse or cost path? No.**
   - Demo mode runs only after the method, cross-site, schema and listing checks.
   - The kill switch still wins.
   - It makes no Claude call and no Blobs read or write, so it can't spend money.
   - The per-IP rate limit still applies. Each request lasts under 1 s (about 20 chunks at 25 ms).
   - I found no slow-regex (ReDoS) risk: the patterns in `classifyQuestion` (`assistant-demo.ts:109-121`) have no nested quantifiers, and the input is at most 500 characters.
   - The question is only matched against keywords. It's never echoed.
   - One correction to the summary: a "how much" question **does** echo the free-text `amount.text` field (`assistant-demo.ts:62`). That text is repo-curated listing content, and the app shows it as text only (F1), so the risk is low.
2. **Falling back to demo when the key is missing: acceptable for the class demo, not for production.** It fails open.
   - If the key is lost in production (a rotation slip, or the wrong scope), founders silently get scripted samples.
   - The `not_configured` alert also stops firing: demo mode logs `outcome: "demo"` with no alert.
   - The answers are labeled, so the product rule "samples are labeled" is met. But relying on someone remembering to set `ASSISTANT_DEMO=0` is fragile.
   - **D1 (should-fix before any production launch, api-integration-expert):**
     - Make demo mode opt-in only: on only when `ASSISTANT_DEMO` is `1` or `true`. Unset or a missing key gives 503 `not_configured` with `alert: true`, as before. The class-demo site then sets `ASSISTANT_DEMO=1` explicitly.
     - If the project lead wants to keep the current default for now, at minimum log `alert: true` whenever demo mode is entered *because* the key is missing.
     - Add a test either way.
3. **Cancel handling: fine.**
   - `cancel()` sets a flag, and the loop stops before the next enqueue.
   - There's no upstream call to abort and no quota to refund.
   - The leftover 25 ms timer is harmless.
   - One nit: when `req.signal` aborts without a `cancel()`, the stream returns without `controller.close()`. The response is already torn down, so there's no impact.
   - **D2 (note):** `done {remaining: 3}` is always sent in demo mode. That's a UX and copy point, not a security one.

**Re-review 3 verdict: PASS for the class demo; PASS WITH FIXES for production.** D1 must land, or `ASSISTANT_DEMO=0` must be set and verified on the production context, before any public launch. Nothing else in my earlier sign-off changes.
