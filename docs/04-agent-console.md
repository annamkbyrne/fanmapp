# 04 — Agent Console: chat with build agents, approve their code changes

> A page inside the deployed app where an admin can see every agent in `.claude/agents`, chat with any of them, and let an agent **propose** code changes. Changes are committed to GitHub **only after the admin clicks Approve**, and the commit triggers a Netlify redeploy.
> Primary sources: Netlify docs (functions limits, background functions, Blobs, env vars, rate limiting, password protection), GitHub REST docs (repository contents, Git database API, fine-grained PATs), and the Claude API docs. Researched 2026-12-12.

> **Status (2026-12-13): demo console is live, sign-in comes next.** The Agents tab (`#/agents`, and `/console` redirects there) shows every agent from `.claude/agents` (roster built into `public/data/agents.json`, front matter only) with a chat per agent. Replies are **scripted, labeled samples** from `netlify/functions/console.mts` (no Claude call), proposals are sample diffs checked by `_lib/console-paths.ts`, and **Approve is a dry run that never commits** (no GitHub token is read). There is no live code path: real Claude chat and GitHub commits are built only after the sign-in gate (§3.1, planned with Supabase). `CONSOLE_DISABLED=1` turns the endpoints off.

## 1. What the page does

| Area | Behavior |
|---|---|
| **Agent list** | One card per file in `.claude/agents/*.md`: **name**, **model** (from frontmatter; `opus` / `sonnet` / `haiku` / `inherit`, shown with the API model it maps to) and **personality** (the frontmatter `description` plus the first paragraph of the body). Generated at build time into `agents.json` ([03](03-architecture-netlify.md) §3). |
| **Chat** | Pick an agent, chat. Replies stream. The system prompt is that agent's markdown body. Conversation history is kept in Blobs per session. |
| **Propose change** | The agent can call a `propose_change` tool. That creates a **proposal**: a list of file edits plus a summary. Nothing touches GitHub yet. |
| **Review** | The proposal shows as a diff: files, added and removed lines, path allow-list checks passed or failed, size, and the agent's rationale. |
| **Approve / Reject** | Approve → a server function re-validates and commits to `main` → Netlify builds and deploys. Reject → the proposal is archived with an optional note that is sent back to the agent. |
| **Jobs** | Longer tasks ("refactor the Feed filters") run as background jobs, with live status and a log. |
| **Audit log** | Who chatted, what was proposed, who approved, the commit SHA and deploy link. |

## 2. Request flow

```
Admin browser                 Netlify Functions                        External
─────────────                 ─────────────────                        ────────
POST /api/console/login ───▶  verify password (scrypt) → set session cookie
GET  /console/agents.json ─▶  static, generated at build
POST /api/console/chat  ───▶  auth → rate limit → load agent prompt ─▶ Claude Messages API (stream)
   ◀── SSE tokens ─────────   (turn ≤ ~50 s; long work → job)
                              tool_use: propose_change(...)
                              → validate allow-list → save proposal in Blobs
   ◀── "Proposal #p_123 ready for review"
POST /api/console/jobs  ───▶  auth → create job in Blobs → invoke worker (background)
GET  /api/console/jobs/:id ▶  read job status/log (poll every 2–3 s)
POST /api/console/proposals/:id/approve
                        ───▶  auth + CSRF + re-auth? → re-validate proposal ─▶ GitHub REST:
                              → atomic commit (Git Data API)                    blobs → tree → commit → ref
   ◀── { commit: sha, deploy: "building" }                              push to main ─▶ Netlify build → deploy
```

## 3. Security model

**Threats:** someone on the internet finds `/console`; a stolen session; a leaked GitHub token; prompt injection (an agent is tricked by repo or listing content into proposing something harmful); an agent proposing changes to its own guardrails; runaway Claude spend; secrets leaking to the browser or into commits.

### 3.1 Password gate

Netlify's site-level password protection covers **the whole site** and needs a Pro plan; on credit-based Free/Personal plans the only option is making the whole project private (Netlify docs, *Password Protection*). The members' app must stay public, so **gate the console in the app itself:**

- **Password storage.** Keep a **hash** (scrypt or argon2id, with salt) in the env var `CONSOLE_PASSWORD_HASH`, never the plain password. Compare in constant time (`crypto.timingSafeEqual`).
- **Sessions.** On success, set an `HttpOnly; Secure; SameSite=Strict; Path=/` cookie holding a session ID. The session record lives in Blobs, with a short idle timeout (15 min) and an absolute timeout (8 h), re-confirming the password before Approve once 10 min have passed (see `knowledge/security-expert/docs/owasp-session-management.md`). Sign the cookie with HMAC using `CONSOLE_SESSION_SECRET`.
- **Every `/api/console/*` function checks the session first.** The static `/console/*` pages hold no data; everything sensitive comes from the authenticated APIs.
- **CSRF on state-changing calls** (chat, jobs, approve, reject):
  - `SameSite=Strict` on the cookie.
  - Check that the `Origin` header equals the site URL (`process.env.URL`).
  - Require a custom header (`X-Console-Request: 1`) that cross-site forms can't send.
- **Login brute force.**
  - Netlify `rateLimit` on the login function (for example, 5 per 60 s per IP).
  - An app-level lockout counter in Blobs (for example, 10 failures → locked for 15 min).
- **Re-confirm on Approve.** Ask for the password again (or a TOTP code) if the session is more than 10 minutes old. Approve is the one action that changes production.
- **Stronger, optional:** add **TOTP 2FA** (`CONSOLE_TOTP_SECRET`). Or, on a Pro plan, put the console on a **separate private Netlify project** (team login, which exposes `context.user` to functions) that shares the repo and calls the same GitHub flow. This gives SSO-grade identity with no password code to maintain.
- `noindex`, `Cache-Control: no-store` on console pages, and the service worker must never cache `/console` or `/api/console` ([02](02-pwa-installability.md) §4).

### 3.2 GitHub token limited to this one repository

From GitHub's docs:

- The *Create or update file contents* endpoint works with **fine-grained personal access tokens** that have **"Contents" repository permission (write)**.
- Changing files under `.github/workflows` **also** needs the **"Workflows" (write)** permission.
- When creating a fine-grained token you choose **Repository access → Only select repositories**, and you should "choose the minimal permissions necessary". Fine-grained tokens always include read-only access to public repositories.
- GitHub recommends setting an expiration. Unused tokens are removed after a year.

Token setup:

| Setting | Value |
|---|---|
| Resource owner | `annamkbyrne` |
| Repository access | **Only select repositories → `annamkbyrne/fanmapp`** |
| Repository permissions | **Contents: Read and write** (Metadata: Read is added automatically). **Nothing else.** In particular: **no Workflows**, so agents can't change CI; no Administration; no Secrets. |
| Expiration | 90 days, with a calendar reminder to rotate |
| Stored as | Netlify env var `GITHUB_TOKEN`, scope **Functions only**, marked as a secret |

Better long-term: a **GitHub App** installed on this one repo with Contents: write. Installation tokens are short-lived (about an hour) and aren't tied to a person. The same REST endpoints accept them.

**Branch protection interplay:** if `main` has "require pull request reviews", direct commits from the token will fail. Then switch to the PR flow (§6).

### 3.3 Allow-list of paths agents may change

The allow-list is the main control against an agent (or an injected prompt) escalating its own power. **An agent must never be able to change the code that enforces its limits.**

```ts
// netlify/functions/_lib/allowlist.ts
import picomatch from "picomatch";

export const ALLOW = [
  "content/**",            // guides, checklists, scam checklist
  "public/**",             // static pages, styles, images (but see DENY)
  "src/**",                // front-end source
  "docs/**",
];
export const DENY = [
  ".claude/**",            // agents can't rewrite agents
  ".github/**",            // no CI changes (token has no Workflows permission anyway)
  "netlify/**",            // no function changes: auth, allow-list, GitHub, Claude calls live here
  "netlify.toml",          // headers, CSP, build command
  "public/_headers", "public/_redirects", // Netlify reads these from the publish dir too
  "scripts/**",            // build scripts run at deploy time
  "package.json", "package-lock.json", "pnpm-lock.yaml", "yarn.lock", // supply chain
  "public/sw.js",          // service worker controls caching of every page
  "public/console/**",     // the console page itself
  "src/console/**",        // the console UI code (the console can't change itself)
  "**/.env*", "**/*.pem", "**/*.key",
];
const MAX_FILES = 20, MAX_BYTES_PER_FILE = 200_000, MAX_TOTAL_BYTES = 1_000_000;

// Implemented in netlify/functions/_lib/console-paths.ts: strict charset /^[A-Za-z0-9._@+-]+(\/...)*$/, no trimming,
// no "."/".." segments, DENY matched on the lowercased path. The sketch below is the original plan.
export function checkPath(p: string): string | null {
  if (typeof p !== "string" || !p) return "empty path";
  if (p.includes("\0") || p.includes("\\")) return "illegal character";
  if (p.startsWith("/") || /^[a-zA-Z]:/.test(p)) return "absolute path";
  const parts = p.split("/");
  if (parts.some((s) => s === ".." || s === "." || s === "")) return "path traversal";
  if (DENY.some((g) => picomatch.isMatch(p, g, { dot: true }))) return "denied path";
  if (!ALLOW.some((g) => picomatch.isMatch(p, g, { dot: true }))) return "not in allow-list";
  return null; // ok
}
```

Also:

- Text files only (UTF-8, no binaries).
- Enforce the limits above.
- Reject file modes other than `100644`, and reject symlinks.
- Run a **secret scan** on every new file's content (patterns like `sk-ant-`, `ghp_`, `github_pat_`, `-----BEGIN`); reject on a match.
- **Run the check twice:** when the proposal is created (so the admin sees failures) **and again inside Approve**. Approve never trusts what's stored without re-checking.
- Changes to `src/**` that touch auth or payments can be labeled "high risk" in the review UI with a mandatory second look, but the hard boundary is the DENY list.

### 3.4 No secrets in the browser

- `ANTHROPIC_API_KEY`, `GITHUB_TOKEN` and the console secrets exist **only** as Netlify env vars with the **Functions** scope, read through `process.env`. Variables in `netlify.toml` aren't visible to functions, and the browser never sees any of them.
- The browser talks only to `/api/*`. The CSP has `connect-src 'self'`.
- Never return error objects verbatim. Map them to safe messages and log details server-side with secrets redacted.
- Don't put tokens in the agent's context. The agent never sees `GITHUB_TOKEN`; committing is done by our code after Approve, not by a tool the model can call.
- No `VITE_` / `NEXT_PUBLIC_` style prefixes on secrets (those get inlined into client bundles by front-end build tools).
- If your Netlify plan offers secret-value marking or secrets scanning for environment variables, turn them on for these variables. (Not verified in this research; check the env var settings in the Netlify UI.)

### 3.5 Rate limits and spend caps

Three layers:

1. **Netlify edge rate limits** in each function's `config.rateLimit`:
   - `console-login`: 5 requests / 60 s per IP.
   - `console-chat`: 20 / 60 s.
   - `console-jobs`: 5 / 60 s.
   - `console-approve`: 10 / 60 s.

   Free/Personal plans allow only **2** code-based rules per project and Pro allows **5**, so on Free put rules on login and chat and rely on layer 2 for the rest. Enforcement can lag up to 10 s.
2. **App-level budgets** in Blobs (strong consistency):
   - A daily cap on console chat turns, background jobs and estimated tokens. Keep a running total from each response's `usage`.
   - A hard stop at a dollar figure the admin sets (`CONSOLE_DAILY_BUDGET_USD`).
   - The members' funding assistant keeps its own separate quota (Free: 3 questions/month).
3. **Per-request caps:**
   - `max_tokens` per turn.
   - A maximum number of tool-loop iterations per job (for example, 25).
   - Maximum proposal size (§3.3).
   - `output_config.effort: "low"` for chat and `"high"` only for code jobs.

If you use Netlify's **AI Gateway** instead of your own key, Netlify also applies a team-wide per-minute limit ([03](03-architecture-netlify.md) §1).

### 3.6 Prompt injection and model safety

- Agents read repo files and possibly listing text, all of which is **untrusted input.**
- **Tools available to agents:** `list_files(dir)`, `read_file(path)` (read access may be wider than write, but still excludes `.env*` and secrets) and `propose_change({summary, edits:[{path, content}]})`.
- **Not available:** no shell, no network fetch, no GitHub tool, no deploy tool.
- **The human diff review is the real control.** Make the diff readable: a per-file unified diff, and the allow-list results shown inline.
- Use `strict: true` tool schemas and validate every tool input again on the server.
- Check `stop_reason` (including `"refusal"`) before acting on a response.

### 3.7 Audit

Append-only records in Blobs under `audit/{date}/{uuid}` covering login success/failure (IP, user agent), chat turn metadata (agent, tokens, never the password), proposal created, approved or rejected (who, when), commit SHA and Netlify deploy ID. Show the last 100 in the console.

## 4. Committing on Approve (GitHub REST)

**Single file:** `PUT /repos/{owner}/{repo}/contents/{path}` with:

- `message` (required)
- `content` (base64, required)
- `sha` (**required when updating**: the blob SHA of the file being replaced)
- `branch`
- `committer`

GitHub warns that using this endpoint and *Delete a file* **in parallel causes conflicts**, so call them **one at a time**.

**Multi-file proposals (recommended: one atomic commit)** via the Git Database API:

1. `GET /repos/{o}/{r}/git/ref/heads/main` → `baseCommitSha`.
2. **Optimistic concurrency:** if `baseCommitSha` ≠ the `baseSha` recorded when the proposal was made, **stop**. Mark the proposal *stale*, re-run the agent against the new `main`, and show a fresh diff. Never commit on top of changes the admin didn't review.
3. `GET /repos/{o}/{r}/git/commits/{baseCommitSha}` → `baseTreeSha`.
4. `POST /repos/{o}/{r}/git/trees` with `base_tree: baseTreeSha` and `tree: [{ path, mode: "100644", type: "blob", content }]`. For deletions, use `sha: null`.
5. `POST /repos/{o}/{r}/git/commits` with `{ message, tree, parents: [baseCommitSha] }`.
6. `PATCH /repos/{o}/{r}/git/refs/heads/main` with `{ sha: newCommit, force: false }`. **Never force.**

Commit message template:

```
<agent>: <summary>

Proposal: p_123
Approved-by: console-admin
Agent-model: <model id>
```

These endpoints need only **Contents: write** for a fine-grained token (same as the contents endpoint).

```ts
// netlify/functions/console-approve.mts  (sketch)
import type { Config, Context } from "@netlify/functions";
import { requireSession, requireCsrf } from "./_lib/auth";
import { proposals, audit } from "./_lib/stores";
import { validateProposal } from "./_lib/allowlist";
import { commitFiles } from "./_lib/github";

export default async (req: Request, ctx: Context) => {
  const session = await requireSession(req);            // 401 if missing/expired
  requireCsrf(req);                                     // Origin + custom header
  const id = ctx.params.id;
  if (!/^p_[a-z0-9-]{8,64}$/.test(id)) return new Response("bad id", { status: 400 });

  const p = await proposals().get(id, { type: "json" });
  if (!p || p.status !== "pending") return new Response("not pending", { status: 409 });

  const problems = validateProposal(p);                 // re-run allow-list, size, secret scan
  if (problems.length) return Response.json({ problems }, { status: 422 });

  const result = await commitFiles({                    // Git Data API, force:false, base check
    token: process.env.GITHUB_TOKEN!, owner: "annamkbyrne", repo: "fanmapp",
    branch: "main", baseSha: p.baseSha, edits: p.edits,
    message: `${p.agent}: ${p.summary}\n\nProposal: ${id}\nApproved-by: ${session.user}`,
  });
  if (result.stale) {
    await proposals().setJSON(id, { ...p, status: "stale" });
    return Response.json({ stale: true }, { status: 409 });
  }
  await proposals().setJSON(id, { ...p, status: "approved", commit: result.sha });
  await audit().setJSON(`approve/${Date.now()}-${id}`, { id, sha: result.sha, by: session.user });
  return Response.json({ commit: result.sha, deploy: "building" });
};

export const config: Config = {
  path: "/api/console/proposals/:id/approve",
  method: "POST",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
```

**Redeploy:** with the Netlify site linked to `main`, the push triggers a production build automatically. The console can show "Deploying…" and link to the Netlify deploy. Optionally, a function subscribed to the `deploySucceeded` platform event can mark the proposal "live".

## 5. Long agent jobs within Netlify's time limits

| Limit | Value |
|---|---|
| Synchronous or streaming function | **60 s** |
| Background function | **15 min**, and the request payload is capped at **256 KB** |
| Scheduled function | **30 s** |
| Background function retries | Automatic, on error: after 1 min, then 2 more min |

Design:

1. **Chat turns stay under the 60 s limit.**
   - Stream tokens to the browser as they arrive.
   - Cap `max_tokens`, use `effort: "low"` for chat, and abort the Claude stream at about 50 s with a "continuing as a background job…" message.
   - If the model starts a multi-step tool loop, hand off to a job.
2. **Jobs run in a background function.**
   - `POST /api/console/jobs` creates `job/{uuid}` in Blobs (strong consistency) with status `queued` and the conversation so far stored under `job/{uuid}/messages`.
   - It then invokes the worker with **only the job ID** (well under 256 KB), plus an internal shared secret header (`X-Internal-Key: CONSOLE_INTERNAL_KEY`) so the worker can't be triggered from outside.
   - The browser gets `{ jobId }` right away.
3. **The worker loop is checkpointed.**
   - After every Claude response and every tool result, write the messages and a log line to Blobs.
   - Use the SDK's streaming and `.finalMessage()` for each step.
   - Optionally use **task budgets** (`output_config.task_budget`, beta `task-budgets-2026-03-13`) so the model paces itself within a token budget.
4. **Chain past 15 minutes.**
   - The worker tracks elapsed time. At about 12 minutes it saves state, sets `status: "continuing"`, and invokes a fresh worker for the same job ID.
   - Cap the hops (for example, 3, so 45 minutes in total), then stop with `status: "needs_input"`.
5. **Retries must be idempotent** because Netlify retries a failed background function.
   - On start, take a **lease** (`lease: {owner, expiresAt}` written with strong consistency). If another live lease exists, exit.
   - Resume from the last checkpoint instead of starting over.
   - **Never commit from the worker.** Workers only create proposals, so a retry can at worst create a duplicate proposal, never a duplicate commit.
6. **Progress to the browser.**
   - The browser polls `GET /api/console/jobs/:id` every 2–3 s (cheap and reliable).
   - Or a streaming status function pushes Blobs updates for up to about 55 s and the client reconnects (SSE with `Last-Event-ID`).
7. **Scheduled work** (Curator sweeps, building Monday Matches) uses a scheduled function that only enqueues background jobs, chunked so each finishes well within 15 minutes.

**Alternative worth evaluating:** Anthropic's **Claude Managed Agents** (beta) hosts the agent loop and a sandbox on Anthropic's side, with no 15-minute ceiling, and streams events. A Netlify Function would then only start sessions, relay events and keep the Approve → GitHub step. Trade-offs: it's in beta, it bills session runtime on top of tokens, and the repo would need to be mounted or uploaded to the sandbox. The Netlify-only design above has fewer moving parts for v1.

## 6. Commit straight to `main` or open a PR?

| | Direct commit to `main` on Approve (requested design) | PR on Approve, merge = deploy |
|---|---|---|
| Speed | One click to production | Two steps (Approve, then Merge) |
| Preview | None before production | Netlify **Deploy Preview** per PR |
| Branch protection | Can't require reviews on `main` | Works with protection rules |
| Token permissions | Contents: write | Contents: write + Pull requests: write |
| Rollback | `git revert` or Netlify "publish previous deploy" | Same |

Recommendation: start with the requested direct-commit flow for `content/**` and `docs/**`. Route `src/**` changes through a PR with a Deploy Preview, which the console can show inline. This is a small, configurable switch in `commitFiles`.

## 7. Build checklist for this feature

- [ ] `scripts/build-agent-manifest.mjs` parses `.claude/agents/*.md` frontmatter (`name`, `description`, `model`, `tools`) → `public/console/agents.json`
- [ ] `_lib/auth.ts`: scrypt verify, signed session cookie, Blobs sessions, CSRF checks, lockout
- [ ] `_lib/allowlist.ts`: ALLOW/DENY, path normalization, size limits, secret scan, with unit tests ([05](05-testing-accessibility.md))
- [ ] `_lib/claude.ts`: model map, adaptive thinking, effort per route, fallbacks, stop_reason handling, usage accounting
- [ ] `_lib/github.ts`: Git Data API atomic commit with base-SHA check, `force:false`
- [ ] Functions: login, agents, chat (stream), jobs, job-worker (background), job-status, proposals list/approve/reject
- [ ] Console UI: agent cards, chat, diff viewer, Approve with re-confirm, job log, audit log, all keyboard- and screen-reader-accessible
- [ ] Env vars set in Netlify with Functions scope ([06](06-secrets-and-setup.md))
- [ ] Threat-model review by a Security agent before first deploy

## Sources

- GitHub REST, repository contents (create/update file, fine-grained token permissions, parallel-use warning): https://docs.github.com/en/rest/repos/contents?apiVersion=2022-11-28
- GitHub REST, Git database (blobs, trees, commits, refs): https://docs.github.com/en/rest/git?apiVersion=2022-11-28
- GitHub, Managing your personal access tokens (fine-grained, select repositories, expiration): https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- Netlify, Configuration for functions (limits): https://docs.netlify.com/build/functions/configuration/
- Netlify, Functions API (streaming 60 s / 20 MB, `rateLimit`, `waitUntil`, `context.user`): https://docs.netlify.com/build/functions/api/
- Netlify, Background Functions (15 min, 202, retries): https://docs.netlify.com/build/functions/background-functions/
- Netlify, Blobs (consistency, sensitive data guidance): https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- Netlify, Environment variables and functions: https://docs.netlify.com/build/functions/environment-variables/
- Netlify, Rate limiting: https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
- Netlify, Password protection: https://docs.netlify.com/manage/security/secure-access-to-sites/password-protection/
- Claude API, Messages / tool use / streaming: https://platform.claude.com/docs/en/api/messages , https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview , https://platform.claude.com/docs/en/build-with-claude/streaming
- OWASP Top 10 for LLM Applications (prompt injection, excessive agency): https://owasp.org/www-project-top-10-for-large-language-model-applications/
