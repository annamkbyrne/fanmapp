# 03 — Architecture: static Netlify site + Netlify Functions

> Primary sources: Netlify docs (Functions overview, configuration, API reference, Background Functions, environment variables, Blobs, AI Gateway, rate limiting, password protection). Researched 2026-12-12.

## 1. Platform facts that shape the design

### Function limits (Netlify, *Configuration for functions → Default values*)

| Setting | Limit | Configurable? |
|---|---|---|
| Synchronous execution | **60 seconds** | No |
| Streaming response | **60 seconds** execution, **20 MB** response (*Functions API → Streaming responses*) | No |
| Scheduled function execution | **30 seconds** | No |
| Background function execution | **15 minutes**; the client gets an immediate empty `202` | No |
| Buffered request/response payload | **6 MB** (binary bodies are base64-encoded, so about 4.5 MB effective) | No |
| Background request/response payload | **256 KB** | No |
| Memory | 1024 MB default | Yes (`memory` or `vcpu`) |
| Default region | `cmh` (US East, Ohio) for sites created after Oct 4, 2023 | Yes |

Also relevant:

- **Background functions:** set `background: true` in the function `config` (or use the legacy `-background` filename suffix). If one throws, Netlify retries after 1 minute, then after 2 more minutes. **They can't stream and their return value is discarded,** so results go to a store, such as Netlify Blobs.
- **`context.waitUntil(promise)`** keeps a function running after the response is sent, but only up to that function's own execution limit.
- **Environment variables** are read with `process.env.NAME`. They must include the **Functions** scope (scopes are configurable on Pro and above). **Variables declared in `netlify.toml` are not available to functions.** Values are fixed at deploy time, so **changing a variable requires a new deploy.**
- **Rate limiting in code** (all plans): `config.rateLimit = { windowLimit, windowSize, aggregateBy: ["ip","domain"] }`. `windowSize` can be at most 180 seconds. Enforcement can lag by up to 10 seconds. Limits per project: **2 code-based rules on Free/Personal, 5 on Pro.** Rules for functions can't be set in `netlify.toml`.
- **Netlify Blobs:** a key/value store per site, encrypted at rest and in transit.
  - Use `getStore(name)` for site-wide data (persists across deploys) and `getDeployStore()` for data that belongs to one deploy.
  - **Eventually consistent by default** (updates reach all edges within 60 s). Opt into `consistency: "strong"` per store or per read when you need read-after-write (we do, for job status).
  - Keys up to 600 bytes, objects up to 5 GB, metadata up to 2 KB.
  - Netlify's advice: never let requests read arbitrary keys; scope keys so callers can't tamper with them.
- **AI Gateway** (credit-based plans): Netlify **automatically sets `ANTHROPIC_API_KEY` and `ANTHROPIC_BASE_URL`** for functions, so `new Anthropic()` works with **no key of your own**. Usage is billed as Netlify credits ($1 of model usage = 180 credits), with a team-wide per-minute rate limit. **If you set your own `ANTHROPIC_API_KEY`, Netlify does not override it.** See [06](06-secrets-and-setup.md) for which to choose.
- **Site protection:** shared-password protection needs Pro; on credit-based Free/Personal plans the option is "private project" (Netlify team login). For the members' app we need our own auth anyway; for the Agent Console see [04](04-agent-console.md).

## 2. The shape of the system

```
               ┌────────────────────────────── Netlify ────────────────────────────────┐
 Phone/        │  CDN: static PWA (HTML/CSS/JS, manifest, sw.js, icons, guides)         │
 browser ──────┤                                                                        │
 (installed    │  Functions (/api/*)                                                    │
  PWA)         │   ├─ sync:       scorecard, feed, shortlist, assistant (streams),      │
               │   │              ask-give, auth callbacks, stripe webhooks             │
               │   ├─ background: agent jobs, Curator sweeps, Monday Matches builder    │
               │   ├─ scheduled:  "kick" jobs (≤30 s) that enqueue background work      │
               │   └─ admin:      /api/console/* (Agent Console, password-gated)        │
               │                                                                        │
               │  Netlify Blobs: job state, proposals, rate counters, cached listings   │
               │  Env vars: ANTHROPIC_API_KEY*, GITHUB_TOKEN, CONSOLE_* secrets, ...    │
               └───────────────┬──────────────────────────┬────────────────────────────┘
                               │                          │
                    Claude API (Messages)        GitHub REST API (commit on Approve)
                               │                          │
                               │                  push to main → Netlify build → deploy
                    Member database + auth (Netlify DB / Supabase; decision pending)
                    Email (magic link, Monday email) · Stripe (payments)
```

## 3. Repository layout (proposed)

```
/                       repo root
├─ .claude/agents/      build-agent definitions (markdown + YAML frontmatter)
├─ docs/                this research
├─ public/              static output root (publish dir)
│  ├─ index.html, app shell, manifest.webmanifest, sw.js, icons/, screens/
│  └─ console/          Agent Console UI (static; data comes from /api/console/*)
├─ src/                 front-end source (if a build step is used)
├─ content/             guides, scam checklist, Fanm Path checklists (markdown)
├─ netlify/
│  └─ functions/
│     ├─ scorecard.mts           POST /api/scorecard
│     ├─ assistant.mts           POST /api/assistant      (streams, quota-checked)
│     ├─ feed.mts                GET  /api/feed
│     ├─ console-agents.mts      GET  /api/console/agents  (reads the generated manifest)
│     ├─ console-chat.mts        POST /api/console/chat    (streams; ≤60 s turns)
│     ├─ console-job.mts         POST /api/console/jobs    (enqueues a background job)
│     ├─ console-job-worker.mts  background: true          (≤15 min agent loop)
│     ├─ console-job-status.mts  GET  /api/console/jobs/:id
│     ├─ console-approve.mts     POST /api/console/proposals/:id/approve  (commits to GitHub)
│     ├─ curator-kick.mts        schedule: "@daily" → enqueues a curator sweep
│     └─ _lib/                   auth.ts, rate-limit.ts, allowlist.ts, github.ts, claude.ts
├─ scripts/build-agent-manifest.mjs   reads .claude/agents/*.md → public/console/agents.json
├─ netlify.toml
└─ package.json
```

**Why a generated agent manifest:** functions only bundle what they import, so reading `.claude/agents/*.md` at runtime would need `included_files`. It's simpler and safer to parse the frontmatter at **build time** into `agents.json` (name, model, description/personality) and serve that. The full agent prompt can also be bundled for the chat function via `included_files = [".claude/agents/*.md"]` in `netlify.toml`.

## 4. `netlify.toml` (starting point)

```toml
[build]
  command = "npm run build"        # runs scripts/build-agent-manifest.mjs, then the front-end build
  publish = "public"

[functions]
  directory = "netlify/functions"
  node_bundler = "esbuild"
  included_files = [".claude/agents/*.md"]

# Security headers for everything
[[headers]]
  for = "/*"
  [headers.values]
    Strict-Transport-Security = "max-age=63072000; includeSubDomains; preload"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(), geolocation=()"
    Content-Security-Policy = "default-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"

[[headers]]
  for = "/manifest.webmanifest"
  [headers.values]
    Content-Type = "application/manifest+json"

[[headers]]
  for = "/sw.js"
  [headers.values]
    Cache-Control = "no-cache"

[[headers]]
  for = "/console/*"
  [headers.values]
    Cache-Control = "no-store"
    X-Robots-Tag = "noindex, nofollow"
```

Notes:

- `connect-src 'self'` works because **the browser only ever talks to our own `/api/*` functions,** never to Anthropic or GitHub directly.
- Environment variables are **not** set here (functions can't see `netlify.toml` variables anyway). Set them in the Netlify UI or CLI ([06](06-secrets-and-setup.md)).
- Function routes come from each function's `export const config = { path: "/api/..." }`.

## 5. Patterns for each kind of work

| Work | Pattern | Limit that drives it |
|---|---|---|
| Scorecard scoring | Sync function: deterministic rubric, then one short Claude call for the plain-English "3 things to fix" | 60 s |
| Funding assistant chat | Sync **streaming** function: stream Claude tokens back as SSE; check the monthly quota *before* calling Claude (Free = 3/month, stored server-side) | 60 s / 20 MB |
| Agent Console chat turn | Streaming function; if a turn needs tools or long work, hand off to a background job | 60 s |
| Agent code-change jobs | Background function + Blobs job record + client polling | 15 min |
| Curator sweep / Monday Matches build | A scheduled function (≤30 s) only **enqueues**; the work runs in background functions, chunked (for example, 25 listings per invocation) | 30 s / 15 min |
| Approve → commit | Sync function calls the GitHub API (a few seconds); Netlify's Git integration redeploys on push to `main` | 60 s |

**Job record pattern (Blobs, strong consistency):**

```ts
// netlify/functions/_lib/jobs.ts
import { getStore } from "@netlify/blobs";
export const jobs = () => getStore({ name: "agent-jobs", consistency: "strong" });
// key: `job/${jobId}` (jobId = crypto.randomUUID(), server-generated; never a client-chosen key)
// value: { status: "queued"|"running"|"needs_approval"|"done"|"failed", agent, createdAt,
//          updatedAt, log: [...], proposalId?, error? }
```

## 6. Claude API usage (server-side only)

Applies to every function that calls Claude:

- Use the official SDK, **`@anthropic-ai/sdk`**, in the functions. **Never call Claude from the browser.**
- **Default model: `claude-opus-5-5`.** Per-agent models come from each agent's frontmatter, mapped to current IDs: `opus` → `claude-opus-5-5`, `sonnet` → `claude-sonnet-5-5`, `haiku` → `claude-haiku-5-5`.
- **Thinking and effort:**
  - Use `thinking: { type: "adaptive" }`.
  - Control cost and depth with `output_config: { effort: "low" | "medium" | "high" }`. Opus 5.5 defaults to `medium`, so set it explicitly per route: `low` for chat, `high` for code jobs.
  - **On Opus 5.5, `thinking: {type: "disabled"}` and `budget_tokens` return a 400.**
- **Tool use:**
  - Define tools with strict JSON schemas (`strict: true`, `additionalProperties: false`).
  - **Forced `tool_choice` (`any` / `tool`) returns a 400 on Opus 5.5 and Sonnet 5.5.** Use `auto` and say in the prompt which tool to call.
  - Always parse tool inputs with `JSON.parse`, never string matching.
- **Streaming:** use `client.messages.stream(...)` for anything long, which avoids HTTP timeouts. Use `.finalMessage()` when you only need the result. Inside a 60 s function, cap `max_tokens` so a turn finishes in time, or move the work to a background job.
- **Refusals:** check `stop_reason` before reading content. A `"refusal"` comes back as HTTP 200. Enable server-side `fallbacks` (beta header `server-side-fallback-2026-07-01`, `fallbacks: "default"`) on Opus 5.5 / Sonnet 5.5 calls.
- **No assistant prefill** (it returns a 400 on current models). Use structured outputs (`output_config.format`) for JSON.
- **Prompt caching:** keep the system prompt and tool list byte-stable (no timestamps), and put the agent's persona and repo context first so repeated console turns hit the cache.

Docs: Messages API https://platform.claude.com/docs/en/api/messages · Models https://platform.claude.com/docs/en/about-claude/models/overview · Tool use https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview · Streaming https://platform.claude.com/docs/en/build-with-claude/streaming

## 7. Members' auth and data (decision for the Architect)

The PRD needs magic-link login, profiles, Shortlist, Ask & Give and payments. Netlify Blobs is a key/value store "optimized for frequent reads and infrequent writes", which makes it a poor fit as the system of record for relational community data.

- **Option A:** Netlify-native: Netlify Identity (`@netlify/identity`) for auth plus Netlify Database (`@netlify/database`, shown in current Netlify docs). Fewer vendors.
- **Option B:** Supabase (Postgres + Auth magic links + Row Level Security), called from Netlify Functions with the service key kept server-side. More mature RLS for "private by default".

Either way: Blobs holds job state, proposals and rate counters; the database holds members and listings.

## 8. Deploy flow

1. Link the Netlify site to `annamkbyrne/fanmapp`, production branch `main` (Netlify UI → Add new project → Import from Git).
2. Every push to `main` builds and deploys, so an **Approve** in the Agent Console (a commit to `main`) triggers a redeploy automatically. No deploy hook is needed. (Optional: a Netlify build hook if you ever commit to a branch Netlify doesn't watch.)
3. Pull requests get **Deploy Previews.** Consider having agent proposals open a PR to a preview branch instead of committing straight to `main` ([04](04-agent-console.md) §6 discusses the trade-off).
4. Rollback: Netlify's "Publish deploy" on any earlier deploy is instant; `git revert` keeps history honest.

## Sources

- Netlify Functions overview: https://docs.netlify.com/build/functions/overview/
- Configuration for functions (default values, memory, routing): https://docs.netlify.com/build/functions/configuration/
- Functions API reference (streaming, background mode, `waitUntil`, `rateLimit`): https://docs.netlify.com/build/functions/api/
- Background Functions: https://docs.netlify.com/build/functions/background-functions/
- Environment variables and functions: https://docs.netlify.com/build/functions/environment-variables/
- Environment variables overview: https://docs.netlify.com/build/environment-variables/overview/
- Netlify Blobs: https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- AI Gateway: https://docs.netlify.com/build/ai-gateway/overview/
- Rate limiting: https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
- Password protection / project visibility: https://docs.netlify.com/manage/security/secure-access-to-sites/password-protection/
- Claude API docs: https://platform.claude.com/docs/en/api/messages
