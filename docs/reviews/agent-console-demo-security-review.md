# Security review: Agent Console, demo-only (2026-12-13)

Reviewer: Vera (security-expert). Skills applied: app-security, agent-safety-change-control.
Spec: `docs/04-agent-console.md`. Baseline compared: `netlify/functions/assistant.mts` and `_lib/assistant-handler.ts`.

## Verdict: PASS WITH FIXES

The demo can be exposed publicly without auth. Nothing in it reads a secret, calls Claude or GitHub, writes to Blobs, or commits. No env var or flag turns it live. I could not find an XSS, CSRF or secret-disclosure path. The required fixes are all in the path checker (`console-paths.ts`). It is meant to become the real allow-list, and today it shows "Allowed" for several paths that must be blocked. Fix those before merge so the demo doesn't teach reviewers a wrong verdict, and so the checker is correct before a live Approve depends on it.

Unit tests: `tests/unit/console.test.ts` passes, 20/20.

## What I checked, and what is fine

- **No live path.** `console.mts` reads only `CONSOLE_DISABLED`, `URL` and `DEPLOY_PRIME_URL`. A grep of `console.mts`, `_lib/console-*.ts` and `src/console/` finds no `GITHUB_TOKEN`, `ANTHROPIC_API_KEY`, `api.github.com` or `@anthropic-ai`. Unlike the assistant, there's no `*_DEMO` toggle, so nobody can flip it live by setting an env var. Going live needs new code, which has to come through `netlify/**` review.
- **Cross-site checks** are identical to the hardened assistant: JSON content-type only, `Sec-Fetch-Site: same-origin`, and an Origin allow-list as fallback. The kill switch returns 503 before the body is read. The body cap is 8,000 chars, the message is 1 to 1,000 chars, the agent id is checked with `Object.hasOwn` (so `__proto__` is rejected), and Approve takes at most 20 string paths.
- **No echo.** `demoReply` builds its text only from static roster strings. The member's message only picks between two scripted branches through a keyword regex. The `meta` event echoes `agent`, and only after it has been validated against the roster. SSE frames use fixed event names and `JSON.stringify` data, so no frame injection is possible.
- **Approve dry run.** It re-checks every path on the server, returns `committed: false` on every branch, and returns 422 `path_denied` for denied paths.
- **Client rendering.** `src/app/dom.ts` `h()` uses `createElement`/`setAttribute`/text nodes, and `on*` keys use `addEventListener` only. `view-agents.ts` sets `textContent` for streamed text. `href` uses `encodeURIComponent(a.id)`. The avatar class takes only `opus` or `sonnet`. There is no `innerHTML` in `src/console/**`. `parseAgents` and `parseConsoleEvent` type-check every field and drop junk.
- **Roster publishing (`scripts/build.mjs` `agents()`).** It copies only `name`, the description before "Use ...", `model` and skill names. It doesn't copy the body (instructions), `tools`, or `color`. I checked the built `public/data/agents.json`: no instructions, no tool lists, nothing secret. The file is git-ignored build output.
- **`public/console/index.html`.** It's a static meta-refresh plus a link, with no script, so it is CSP-clean under `default-src 'self'`. The e2e test confirms that the SW never caches `/api` or `/console`.
- **Rate limit.** 20 per 60 s per IP+domain on one rule that covers both routes is sensible for a free, scripted endpoint. The real cost is function invocations only.

## Required fixes

1. **`netlify/functions/_lib/console-paths.ts:8-19` (DENY): `public/_headers` and `public/_redirects` are reported "Allowed".**
   Why: `netlify.toml` sets `publish = "public"`, and Netlify reads `_headers` and `_redirects` from the publish directory. They are platform configuration on the same level as `netlify.toml`. One could add response headers or loosen them (CSP), or add forced rewrites and proxies over routes. This is an escalation path that the current DENY list misses (and so do the spec and CLAUDE.md).
   Fix: add
   `{ test: (p) => p === "public/_headers" || p === "public/_redirects", why: "Netlify headers and redirects are platform settings" },`

2. **`console-paths.ts:25-27`: input normalization is too permissive.** Each of these is accepted today:
   - leading or trailing spaces, which are silently trimmed, so the checked string is not the submitted string;
   - a trailing slash (`src/`), which is an empty segment;
   - `%` (`src/%2e%2e/netlify/x`), which becomes traversal if a later commit path puts the path in a URL (the Contents API does);
   - DEL, C1 controls, zero-width characters and bidi overrides (`public/console​/x`, `src/a‮.ts`), which display as a different path in the diff review.
   Fix: don't trim. Use a strict charset and segment check instead of the current regex. Every tracked file under the ALLOW roots already matches it (verified with `git ls-files`):
   ```ts
   const SAFE = /^[A-Za-z0-9._@+-]+(?:\/[A-Za-z0-9._@+-]+)*$/;
   export function checkPath(path: string): PathCheck {
     if (path === "" || path.length > 200) return { path, ok: false, reason: "The path is empty or too long." };
     if (!SAFE.test(path) || path.split("/").some((s) => s === "." || s === "..")) {
       return { path, ok: false, reason: "The path isn't a plain repo path." };
     }
     const lc = path.toLowerCase();
     const denied = DENY.find((d) => d.test(lc));
     ...
   ```
   This also covers backslashes, NUL, absolute paths, `C:` and `//`.

3. **`console-paths.ts:9-18, 30`: DENY is case-sensitive and misses bare directory names.** `src/.ENV`, `public/.Env.local`, `public/SW.js`, `src/Console/x.ts` and `src/Package.json` are allowed. So are `public/console` and `src/console` as file paths. The deploy (Linux, git) is case-sensitive, so none of these hits a protected file in production today. But the team's macOS and Windows checkouts are case-insensitive: a `src/Console/…` file collides with the real console code there, and dotenv loaders on those systems read `.ENV`. DENY must win under every interpretation.
   Fix: run DENY against `path.toLowerCase()`, as in fix 2, and write every rule in lowercase. Make the console and protected-root rules match the bare name too, for example `p === "public/console" || p.startsWith("public/console/")`, and the same for `src/console`.

4. **`tests/unit/console.test.ts:33-47`: add regression cases for fixes 1-3.** They must all be refused:
   `"public/_headers"`, `"public/_redirects"`, `"src/"`, `" src/a.ts"`, `"src/a.ts "`, `"src/%2e%2e/netlify/x"`, `"src/a\u007f.ts"`, `"public/console​/x"`, `"src/a‮.ts"`, `"src/.ENV"`, `"public/SW.js"`, `"src/Console/x.ts"`, `"public/console"`, `"src/console"`, `"src/Package.json"`.

5. **New test, same file: a tripwire for "no live path".** The demo's safety depends on the absence of code, so make that absence a test. Read `netlify/functions/console.mts` and every `netlify/functions/_lib/console-*.ts` as text, and assert that none matches `/GITHUB_TOKEN|ANTHROPIC_API_KEY|api\.github\.com|@anthropic-ai|getStore\(/`. Also assert that every Approve response has `committed: false`. When the live console is built, this test has to be deleted on purpose, in a PR that security reviews alongside the sign-in gate.

## Optional suggestions

- S1. `console-handler.ts:71`: wrap the body in try/catch and return the generic `{ error: { code: "unavailable" } }`. Add a metadata-only log (`evt`, `route`, `outcome`, never the message), as `assistant-handler.ts` does. This gives you an alert signal for spikes once the demo is public.
- S2. `scripts/build.mjs` `agents()`: the skills regex picks up *any* indented `- x` line in front matter. If `tools:` is ever written as a YAML list, tool names would be published as "skills". Parse only the lines under `skills:`.
- S3. `content/microcopy.json` `agents.how.3` ("A person clicks Approve. Then the app updates.") describes the future flow in the present tense, next to a demo that doesn't update anything. Suggest "When sign-in arrives, a person clicks Approve and then the app updates." (route to writer).
- S4. `netlify.toml`: the spec asks for `no-store` and `noindex` on `/console/*`. Add `X-Robots-Tag: noindex` and `Cache-Control: no-store` for `/console/*` (netlify-engineer).
- S5. Add a handler-level test that the streamed SSE body never contains a unique marker taken from the request message. Today only `demoReply` is tested.

## Gate before any live console (no live code may merge without all of these)

1. Sign-in on **both** routes. Every request needs a valid session, `X-Console-Request: 1`, and an Origin equal to `URL`. Drop the "no Origin and no Sec-Fetch-Site → allow" branch for console routes.
2. Approve takes a **server-stored proposal ID** only, never client-sent paths or contents. Inside Approve, re-run the path check, the size limits, UTF-8/text-only, mode `100644` and the secret scan. Check the base SHA (stale means stop). Commit with `force: false`. Write to the audit log.
3. The token is read only inside the authenticated Approve path. It's a fine-grained PAT for this repo only, with Contents: write and **no Workflows** permission.
4. "The console can't change itself" is only partly true while `src/**` is allowed. `view-agents.ts` imports `src/app/{dom,sse,components,chrome,i18n,ctx}.ts`, and its warning copy lives in `content/microcopy.json`. So route all `src/**` changes through the PR flow (as the ci-cd-release skill already says), or add those imports to DENY.
5. Rate-limit rule count. Free/Personal plans allow 2 rules, and assistant + console already use both. A login rule (5 per 60 s) needs a Pro plan or a merged rule. Confirm the plan with netlify-engineer.

## Doc updates needed

- `CLAUDE.md` (working tree) already lists `src/console/**`. Add `public/_headers` and `public/_redirects`.
- `docs/04-agent-console.md` §3.3 already lists `src/console/**`. Add `public/_headers` and `public/_redirects`. Change the `checkPath` sketch to the strict charset, no-trim and lowercase rules.
- `.claude/skills/agent-safety-change-control/SKILL.md`: the DENY line is missing `src/console/**`, `public/_headers` and `public/_redirects` (PR by the project lead).
- `.claude/skills/ci-cd-release/SKILL.md`: says the build generates `public/console/agents.json`, but it actually generates `public/data/agents.json`.
