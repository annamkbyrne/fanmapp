# ADR 2: Funding assistant API (`POST /api/assistant`) and the per-device monthly quota

**Status:** Proposed (2026-12-13, software-architect). The project lead accepts. · Supersedes: none · Related: ADR 1 (device-only data), `docs/v1-plan.md` "Funding assistant" (the contract; this ADR restates it and must not diverge)

## Context
- Founders can ask a question about one listing. Claude may only be called from Netlify Functions; the browser talks only to `/api/*` (`CLAUDE.md`, `docs/03` §2).
- A streaming function has **60 s** and **20 MB** (`docs/03` §1). Replies must stream as SSE to stay responsive on phones.
- Free use is **3 questions per calendar month** (`docs/01`, `docs/03` §5). v1 has **no accounts** (ADR 1), so there is no member ID to count against, only a random device ID the app creates.
- Netlify Blobs gives **strong consistency** on request and **compare-and-set** through `onlyIfMatch` / `onlyIfNew`; without them, concurrent writes are last-write-wins and lose increments (`knowledge/software-architect/docs/netlify-blobs.md`).
- Netlify code-based `rateLimit` rules allow a window of at most 180 s, may lag up to 10 s, and are capped at **2 rules per project on Free/Personal, 5 on Pro**; they can't be set in `netlify.toml` (`docs/03` §1).
- Every Claude token costs money on Fanm's own key (`docs/06` §1, option B). The assistant must never promise funding or give legal or tax advice.

## Decision

### Contract (exactly as `docs/v1-plan.md`)
- **Route:** `POST /api/assistant` in `netlify/functions/assistant.mts`.
- **Request JSON**, validated with zod; unknown fields are stripped:
  `{ listingId: string, question: string (1–500 chars), profile: Profile, deviceId: string (uuid) }`. `Profile` is the business-only type from `docs/v1-plan.md` (ADR 1).
- **Pre-stream errors** return JSON `{ code, message }` with a safe, plain message:

  | Status | `code` | When |
  |---|---|---|
  | 400 | `bad_request` | Body isn't JSON, or fails the schema |
  | 404 | `unknown_listing` | `listingId` isn't in the bundled `listings.json` |
  | 405 | `method_not_allowed` | Any method other than POST (handled in code, so don't restrict `config.method`) |
  | 429 | `quota_exceeded` | This device has used 3 questions this UTC month |
  | 429 | `rate_limited` | Netlify's rate limit fired, or the quota write lost its compare-and-set retries |
  | 503 | `not_configured` | `ANTHROPIC_API_KEY` is not set |

- **Success:** `200`, `Content-Type: text/event-stream`, then:
  - `event: delta` · `data: {"text": "..."}` (repeated)
  - `event: done` · `data: {"remaining": <free questions left this month>}`
  - or `event: error` · `data: {"code": "...", "message": "..."}`, which ends the stream.
- **In-stream error codes:** `busy` (Claude rate-limited or overloaded), `bad_input` (Claude rejected the request), `unavailable` (timeout, network or any other upstream error), `declined` (`stop_reason: "refusal"`).
- Order of checks: method → body schema → listing exists → key configured → quota reserve → Claude call. No Claude call happens before the quota is reserved.

### Quota (Blobs store `assistant-quota`)
- `getStore({ name: "assistant-quota", consistency: "strong" })`.
- **Key:** `<hex sha256(deviceId)>/<yyyy-mm>` with the month in **UTC**, for example `3f9a…c1/2026-12`. The raw device ID is never stored or logged. The key is built only on the server, from a value that passed the UUID check, so a caller can't address an arbitrary key.
- **Value:** `{ count: number }`.
- **Reserve before calling Claude**, with compare-and-set:
  1. `getWithMetadata(key)`. If missing, `setJSON(key, {count: 1}, { onlyIfNew: true })`.
  2. If present and `count >= 3`, return 429 `quota_exceeded`.
  3. Otherwise `setJSON(key, {count: count + 1}, { onlyIfMatch: etag })`.
  4. If the conditional write loses a race, re-read and retry, up to 3 attempts, then 429 `rate_limited`.
- **Refund** with the same compare-and-set loop (best effort, never below 0) only if the call fails **before the first `delta`** (`busy`, `bad_input`, `unavailable`), so a founder isn't charged for our outage. A `declined` answer or a failure after text has streamed still counts.
- `remaining` in `done` is `3 − count` after the reservation, never below 0.
- **Retention:** keys for past months have no use. Delete them after 2 months (a follow-up for the netlify-engineer; until then they are tiny, pseudonymous counters).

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
3. **Spend alert and limit:** a monthly spend limit and alert on the Anthropic key in the Claude Console (`docs/06` §3 step 2), so a determined abuser can cost at most a known amount before calls stop (they then surface as `busy`/`unavailable`).

## Consequences
- **Good:** no accounts, no personal data stored; the only server state is a hashed, monthly counter.
- **Good:** compare-and-set with strong consistency means concurrent requests from one device can't exceed 3.
- **Good:** the model's input is fixed and minimal, which helps privacy, cost and AI evaluation.
- **Bad:** the quota is easy to reset. Abuse is bounded only by the IP rate limit and the spend limit, and a shared IP (a library, an office, carrier NAT) can hit the rate limit for innocent founders.
- **Bad:** strong-consistency reads are slower, and a quota round trip adds latency before the first token.
- **Neutral:** when accounts arrive, the key becomes `<memberId>/<yyyy-mm>` and device counters are retired (ADR 1 migration path). That is a breaking change for this ADR, not for the HTTP contract.
- **Follow-ups:** api-integration-expert implements and tests this with a mocked SDK and an in-memory Blobs fake (tests never call real Claude); security-expert reviews `netlify/**`; ai-quality-evaluator tests the prompt for no promises, no race criteria and source links.

## Alternatives considered
- **Count in the browser only.** Rejected: trivially bypassed and gives no server-side spend control.
- **Key the quota on IP address.** Rejected: stores a personal identifier, and shared IPs would lock out many founders at once. IP is used only transiently by Netlify's rate limiter.
- **Fingerprint the device.** Rejected: against private by default and fragile.
- **Last-write-wins counters (no compare-and-set).** Rejected: concurrent requests lose increments.
- **Require sign-in before asking.** Right long-term, but accounts are out of scope for v1 (ADR 1).
- **Unhashed device ID as the key.** Rejected: hashing costs nothing and keeps raw identifiers out of storage.
