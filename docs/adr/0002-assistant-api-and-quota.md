# ADR 2: Funding assistant API (`POST /api/assistant`) and the per-device monthly quota

**Status:** Proposed (2026-12-13, software-architect; amended the same day after the v1 security review, `docs/reviews/v1-security-review.md` S1, S2, S4, N6). The project lead accepts. · Supersedes: none · Related: ADR 1 (device-only data), `docs/v1-plan.md` "Funding assistant" (the contract; this ADR restates it and must not diverge)

## Context
- Founders can ask a question about one listing. Claude may only be called from Netlify Functions; the browser talks only to `/api/*` (`CLAUDE.md`, `docs/03` §2).
- A streaming function has **60 s** and **20 MB** (`docs/03` §1). Replies must stream as SSE to stay responsive on phones.
- Free use is **3 questions per calendar month** (`docs/01`, `docs/03` §5). v1 has **no accounts** (ADR 1), so there is no member ID to count against, only a random device ID the app creates.
- Netlify Blobs gives **strong consistency** on request and **compare-and-set** through `onlyIfMatch` / `onlyIfNew`; without them, concurrent writes are last-write-wins and lose increments (`knowledge/software-architect/docs/netlify-blobs.md`).
- Netlify code-based `rateLimit` rules allow a window of at most 180 s, may lag up to 10 s, and are capped at **2 rules per project on Free/Personal, 5 on Pro**; they can't be set in `netlify.toml` (`docs/03` §1).
- Every Claude token costs money on Fanm's own key (`docs/06` §1, option B). The assistant must never promise funding or give legal or tax advice.
- A cross-site page can make its visitors' browsers send a `text/plain` POST to us with no CORS preflight. We can't be read from, but we pay, and each visitor brings a new IP and a new device ID (security review S1).
- At `max_tokens` 2,048 on `claude-opus-5-5`, one answer costs up to about $0.05 ($0.10 with the one SDK retry). One IP within the rate limit could cost about $360 a day. The Anthropic spend limit is the hard backstop, but when it trips it stops honest founders too, and we hear about it late (security review S2).

## Decision

### Contract (exactly as `docs/v1-plan.md`)
- **Route:** `POST /api/assistant` in `netlify/functions/assistant.mts`.
- **Request:** `POST` with `Content-Type: application/json`.
- **Request JSON**, validated with strict zod objects (`z.strictObject`). **Unknown fields are rejected with 400 `bad_request`, not stripped**, at the top level and inside `profile`:
  `{ listingId: string, question: string (1–500 chars), profile: Profile, deviceId: string (uuid) }`. `Profile` is the business-only type from `docs/v1-plan.md` (ADR 1). Rejecting is safer than stripping: a client that sends an identity field learns at once that we don't accept it, and nothing extra can reach the model.
- **Cross-site protection** (OWASP CSRF defense in depth; `knowledge/security-expert/docs/owasp-csrf.md`). After the method check and before the body is read, refuse with 403 `forbidden` if:
  1. the `Content-Type` media type isn't `application/json` (a cross-site `application/json` POST needs a preflight, which fails because we send no CORS headers);
  2. `Sec-Fetch-Site` is present and isn't `same-origin`; or
  3. `Sec-Fetch-Site` is absent, `Origin` is present, and `Origin` doesn't equal `process.env.URL` (or `DEPLOY_PRIME_URL` on Deploy Previews).

  A request with neither header (curl, a server) is allowed. Server-to-server abuse is bounded by the rate limit and the spend stop below. A refused request uses no quota and makes no Claude call.
- **Pre-stream errors** return JSON `{ code, message }` with a safe, plain message:

  | Status | `code` | When |
  |---|---|---|
  | 400 | `bad_request` | Body isn't JSON, fails the schema, or has unknown fields |
  | 403 | `forbidden` | Fails the cross-site checks (content type, `Sec-Fetch-Site`, `Origin`) |
  | 404 | `unknown_listing` | `listingId` isn't in the bundled `listings.json` |
  | 405 | `method_not_allowed` | Any method other than POST (handled in code, so don't restrict `config.method`) |
  | 429 | `quota_exceeded` | This device has used 3 questions this UTC month |
  | 429 | `rate_limited` | Netlify's rate limit fired, or the quota write lost its compare-and-set retries |
  | 503 | `not_configured` | `ANTHROPIC_API_KEY` is not set |
  | 503 | `unavailable` | The quota or budget store can't be read or written (fails closed, no Claude call), **or** the assistant is turned off or at or over today's budget. In those last two cases the message is exactly "The assistant is resting for today. Try again tomorrow." |

  Netlify's own rate-limit 429 may not carry our JSON; clients treat any 429 without it as `rate_limited`.

- **Success:** `200`, `Content-Type: text/event-stream`, then:
  - `event: delta` · `data: {"text": "..."}` (repeated)
  - `event: done` · `data: {"remaining": <free questions left this month>}`
  - or `event: error` · `data: {"code": "...", "message": "..."}`, which ends the stream.
- **In-stream error codes:** `busy` (Claude rate-limited or overloaded), `bad_input` (Claude rejected the request), `unavailable` (timeout, network or any other upstream error), `declined` (`stop_reason: "refusal"`).
- Order of checks: method → cross-site checks → body schema → listing exists → key configured → spend stop → quota reserve → Claude call. No Claude call happens before the quota is reserved.

### Quota (Blobs store `assistant-quota`)
- `getStore({ name: "assistant-quota", consistency: "strong" })`.
- **Key:** `<hex sha256(deviceId)>/<yyyy-mm>` with the month in **UTC**, for example `3f9a…c1/2026-12`. The raw device ID is never stored or logged. The key is built only on the server, from a value that passed the UUID check, so a caller can't address an arbitrary key.
- **Value:** `{ count: number }`.
- **Reserve before calling Claude**, with compare-and-set:
  1. `getWithMetadata(key)`. If missing, `setJSON(key, {count: 1}, { onlyIfNew: true })`.
  2. If present and `count >= 3`, return 429 `quota_exceeded`.
  3. Otherwise `setJSON(key, {count: count + 1}, { onlyIfMatch: etag })`.
  4. If the conditional write loses a race, re-read and retry, up to 3 attempts, then 429 `rate_limited`.
- **Refund** with the same compare-and-set loop (best effort, never below 0) only if the call fails **before the first `delta`** because of an upstream error (`busy`, `bad_input`, `unavailable`) or the 50 s stream deadline, so a founder isn't charged for our outage. Refunds are for our failures, not hers. These still count:
  - a `declined` answer;
  - a failure after text has streamed;
  - **the client cancelling the stream before the first text arrives.** Thinking tokens are already billed, and refunding here would make free calls easy. The handler logs `outcome: "client_closed"` and sends no `error` event.
- `remaining` in `done` is `3 − count` after the reservation, never below 0.
- **Retention:** keys for past months have no use. Delete them after 2 months (a follow-up for the netlify-engineer; until then they are tiny, pseudonymous counters).

### Spend stop (app-level, same `assistant-quota` store)
- **Env vars** (not secrets; Functions scope, set in the Netlify UI or CLI, never in `netlify.toml`; a change needs a redeploy):
  - `ASSISTANT_DISABLED`: `1` turns the assistant off.
  - `ASSISTANT_DAILY_BUDGET_USD`: the daily budget in US dollars. If it's unset, the default is `20`. A value that isn't a positive number fails closed (the assistant is off) and logs an alert.
- **Counter:** the key is `budget/<yyyy-mm-dd>` with the day in **UTC**. The value is `{ usd: number }`. It can't collide with quota keys, which start with a 64-character hex hash.
- **Check** (after the key check, before the quota reserve): if the assistant is disabled, or today's `usd` is at or over the budget, return 503 `unavailable` with "The assistant is resting for today. Try again tomorrow." If the store read fails, also return 503 `unavailable` (fail closed).
- **Count:** after every Claude call that reports `usage` (success, `declined`, a client cancel, or a failure), add an **estimated** cost with the same compare-and-set loop, up to 3 attempts. This is best effort: a lost write is logged, not retried further.
  - The estimate is `input × $4 + output × $20 + cache reads × $0.20 + cache writes × $5`, per million tokens, using `claude-opus-5-5` list prices.
  - If a fallback model served the answer, use the higher rates of $5 / $25 / $0.50 / $6.25 so we over-count rather than under-count.
  - The prices live as constants in one place in `_lib/`, with the date they were checked.
- **Alerts:** when an increment takes the day across 80% or across 100% of the budget, log once with `alert: true` and `budgetPct: 80` or `100`. netlify-engineer wires the log alert.
- **Overshoot:** requests already in flight when the budget is reached still finish. Overshoot is bounded by the number of concurrent requests × about $0.10.
- **Retention:** budget keys older than 90 days have no use. Delete them in the same follow-up as old quota keys.

### What the model sees and how it is called
- **The model sees only:** the listing's fields (from the bundled JSON, never from the client), the Profile fields that passed the schema, and the question. **Not** the device ID, its hash, IP, user agent, shortlist, or other listings.
- The system prompt is byte-stable for caching. It says: answer only about this listing; use business criteria only; no promises of funding, no "first", "only" or "guaranteed"; no legal or tax advice; never ask her to pay to apply; always point her to the listing's `sourceUrl`; and the listing is not yet verified by Fanm staff. The listing and question are marked as untrusted data, not instructions.
- **Model:** `claude-opus-5-5` through `@anthropic-ai/sdk`, `client.messages.stream(...)`, `thinking: { type: "adaptive" }`, `output_config: { effort: "low" }`, and server-side `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`) per `docs/03` §6. Check `stop_reason` before trusting output: `refusal` → `declined`.
- **Key:** only `ANTHROPIC_API_KEY`, a Netlify environment variable with the **Functions** scope (`docs/06` §2). It never appears in the repo, the bundle, a response or a log. The front end never talks to Anthropic.
- **Logs:** request ID, listing ID, outcome code and token usage only. Never the question, profile or device ID.

### Why the device quota is only best-effort, and how we limit abuse
The device ID is chosen by the browser, so anyone can clear storage or send a fresh UUID with each request and get 3 new questions each time. Without accounts there is no honest way to stop that, and fingerprinting would break private by default. So the quota is a **fairness meter for normal use, not a security control.** Cost is bounded by other layers:
1. **Netlify rate limit** in the function's `config.rateLimit`, aggregated by `["ip", "domain"]`; proposed `windowLimit: 5, windowSize: 60`. This caps a single source regardless of device IDs. It uses one of the plan's 2 (Free) or 5 (Pro) code-based rules.
2. **Per-request caps:** question ≤ 500 chars, one bundled listing, `effort: "low"`, and a fixed `max_tokens` (proposed 2,048; adaptive thinking counts toward it) so a reply fits well inside 60 s. The SDK timeout is set below 60 s, and a timeout ends the stream with `unavailable`.
3. **App-level spend stop:** the kill switch and daily budget above stop spend in our own code, with a friendly message, before the provider's limit trips.
4. **Cross-site checks:** a third-party page can't make its visitors' browsers spend our budget.
5. **Spend alert and limit:** a monthly spend limit and alert on the Anthropic key in the Claude Console (`docs/06` §3 step 2), so a determined abuser can cost at most a known amount before calls stop (they then surface as `busy`/`unavailable`).

## Consequences
- **Good:** no accounts, no personal data stored; the only server state is a hashed, monthly counter.
- **Good:** compare-and-set with strong consistency means concurrent requests from one device can't exceed 3.
- **Good:** the model's input is fixed and minimal, which helps privacy, cost and AI evaluation.
- **Bad:** the quota is easy to reset. Abuse is bounded only by the IP rate limit and the spend limit, and a shared IP (a library, an office, carrier NAT) can hit the rate limit for innocent founders.
- **Bad:** strong-consistency reads are slower. A budget read plus a quota round trip adds latency before the first token.
- **Good:** the kill switch and daily budget give the project lead a one-change spend stop and early alerts. Cross-site checks close the drive-by path.
- **Bad:** the daily budget also stops honest founders for the rest of the UTC day once it is reached, and the cost is an estimate (prices are hard-coded and must be updated if they change).
- **Bad:** a strict schema means any new client field is a breaking change until the server accepts it. Deploy server changes first.
- **Neutral:** a founder who closes the app before the first words arrive uses one question.
- **Neutral:** when accounts arrive, the key becomes `<memberId>/<yyyy-mm>` and device counters are retired (ADR 1 migration path). That is a breaking change for this ADR, not for the HTTP contract.
- **Follow-ups:** api-integration-expert implements the 2026-12-13 amendments (S1, S2, S4) with tests, and security-expert re-reviews them. frontend-builder sends `Content-Type: application/json` and handles 403 `forbidden`, 503 `unavailable` and a non-JSON 429. netlify-engineer adds the two env vars, the 80%/100% log alerts and the deletion of old quota and budget keys.
- api-integration-expert implements and tests this with a mocked SDK and an in-memory Blobs fake (tests never call real Claude); security-expert reviews `netlify/**`; ai-quality-evaluator tests the prompt for no promises, no race criteria and source links.

## Alternatives considered
- **Count in the browser only.** Rejected: trivially bypassed and gives no server-side spend control.
- **Key the quota on IP address.** Rejected: stores a personal identifier, and shared IPs would lock out many founders at once. IP is used only transiently by Netlify's rate limiter.
- **Fingerprint the device.** Rejected: against private by default and fragile.
- **Last-write-wins counters (no compare-and-set).** Rejected: concurrent requests lose increments.
- **Require sign-in before asking.** Right long-term, but accounts are out of scope for v1 (ADR 1).
- **Unhashed device ID as the key.** Rejected: hashing costs nothing and keeps raw identifiers out of storage.
- **Strip unknown fields instead of rejecting them.** Rejected: rejecting is what the code does, it is safer, and it makes a mistaken identity field fail loudly.
- **Rely only on the Anthropic spend limit.** Rejected as the only control: it stops every founder at once, with no friendly message and late notice. Kept as the hard backstop.
- **A separate Blobs store for the budget.** Rejected: one store keeps the setup simple, and the key prefixes can't collide.
- **Refund on client cancel.** Rejected: it lets a client get billed thinking for free.
