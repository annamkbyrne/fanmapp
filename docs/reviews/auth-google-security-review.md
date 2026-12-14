# Security review: Sign in with Google via Supabase Auth

**Reviewer:** Vera (security-expert) · **Date:** 2026-12-14 · **Scope:** uncommitted working tree
**Design:** [ADR 0003](../adr/0003-sign-in-with-google-via-supabase.md)

## Verdict: sign off with conditions

The design is sound. It uses PKCE on the server, keeps tokens only in `__Host-` HttpOnly cookies, lets the browser talk only to `/api/auth/*`, makes no CSP change, and allow-lists `next` and `plan`. I found no blocking issue. I made five small hardening fixes in `netlify/functions/_lib/auth-handler.ts`, each with a unit test (see "Fixed in this review"). The conditions below must be met before this ships to production.

## Files reviewed
- `netlify/functions/_lib/auth-handler.ts`, `netlify/functions/auth.mts`
- `src/app/auth.ts`, `src/app/view-plan.ts`, `src/app/view-me.ts`, `src/app/main.ts`
- `src/pwa/sw-routes.ts`, `public/sw.js` (the `/api` rule)
- `tests/unit/auth.test.ts`, `tests/e2e/auth.spec.ts`, `tests/e2e/fixtures.ts`
- `netlify.toml` (CSP and headers. The brief named `public/_headers`, but that file doesn't exist. The CSP lives in `netlify.toml`.)

## Threat-by-threat

| Threat | Result | Why |
|---|---|---|
| Open redirect via `next` / `plan` | **OK** | Both are allow-listed at `/google`. At `/callback` they are read from a cookie only the server writes, and `landing()` checks them again. `Location` is always the relative `/#/<route>?…`. A new test covers a crafted cookie (`//evil.example`). |
| Open redirect / poisoning via `Host` | **OK** | `redirect_to` uses the request origin only if it equals `URL` or `DEPLOY_PRIME_URL`. Otherwise it uses `URL`. If neither is set, the route fails closed. Supabase's Redirect URL allow-list is a second check (see C1). |
| Login CSRF (forcing an attacker's account on her) | **OK** | The code is bound to an S256 challenge whose verifier sits in her own `__Host-` HttpOnly cookie. An attacker's code or challenge can't be redeemed in her browser: with no cookie the exchange is never attempted, and with her own verifier Supabase rejects it. `netlify.app` is on the Public Suffix List, and `__Host-` blocks cookie tossing from sibling origins. |
| Session fixation | **OK** | Supabase issues a fresh session at the callback, which overwrites any old `at`/`rt` and clears the verifier (single use). Nothing from before login carries over. |
| Cookie flags | **OK** | `__Host-` prefix, `Path=/`, `HttpOnly`, `Secure`, no `Domain`. `SameSite=Lax` is required for the verifier, because she returns by a cross-site top-level redirect. For `at`/`rt` see L3. |
| Cookie attribute injection | **Fixed** | Tokens from Supabase went into `Set-Cookie` unchecked. They now have to match the cookie-safe pattern, and `expires_in` has to be finite. |
| Token, code or verifier in logs | **OK** | Log events carry only fixed reasons, allow-listed `next`/`plan`, and HTTP status codes. A test asserts that no code or token appears. Supabase error bodies are never logged. |
| Token or code in the URL | **OK (L4)** | Tokens never appear in a URL. The one-time code appears in `/api/auth/callback?code=`, and the 303 response replaces it, with `Referrer-Policy: no-referrer`. The page JS never sees it. |
| Tokens reaching JavaScript | **OK** | `/api/auth/me` returns only `{configured, signedIn, user:{email,name}}`. The name is capped at 120 characters, and the client renders it with `textContent` (`h()`, never `innerHTML`). No avatar is shown (`img-src 'self' data:`). |
| Logout CSRF | **OK** | Logout is POST only, and `Origin` must equal the site's own origin. It sends no CORS headers. The impact would be low anyway (a forced sign-out). |
| Cross-site reads of `/me` | **OK** | It sends no CORS headers, so other origins can't read the JSON. `Cache-Control: no-store` is set. |
| Cache: service worker | **OK** | `/api/*` is `network-only` in both `sw-routes.ts` and `sw.js`, and that check runs *before* the navigation rule, so the top-level navigations to `/api/auth/google` and `/callback` are never cached. |
| Cache: HTTP | **OK + fixed** | Every JSON and redirect response is `no-store`. `X-Content-Type-Options: nosniff` was missing on these responses (Netlify's `[[headers]]` don't reach Functions) and is now set. |
| Error paths | **OK + fixed** | Provider errors, a missing or invalid code, a missing verifier, network errors and non-2xx responses all go to `auth=failed` without reflecting any detail. **Fixed:** a Supabase `429` on refresh used to clear her cookies (signing her out). It now returns `503 unavailable` and keeps them, the same as a `5xx`. |
| Hung outbound call | **Fixed** | No Supabase `fetch` had a timeout. Each one now has an 8 s `AbortSignal.timeout`, well inside the 60 s limit, and a timeout fails the same way as a network error. |
| Wrong key in the env var | **Fixed** | If someone pastes the `sb_secret_…` key or a legacy `service_role` JWT into `SUPABASE_PUBLISHABLE_KEY`, the function now fails closed (`configured:false`) and never sends that key. |
| SSRF | **OK** | The Supabase base URL comes only from env and must be `https:`. No user input reaches a fetch target. |
| Secrets in repo or browser | **OK** | Only the publishable key is used, and only on the server. No secret appears in code, tests or fixtures (tests use `sb_publishable_test` and fake tokens). |
| Tests reaching real services | **OK** | Unit tests inject `fetch`. E2E routes `/api/auth/*` and stops `/api/auth/google`, so nothing reaches Google or Supabase. |

## Dropping the Netlify `rateLimit` rule

**Accepted for now, with C3.** Reasoning:
- These routes spend no Claude or Stripe money. The cost of abuse is Netlify function invocations, which is the same exposure as any other unthrottled function.
- PKCE and Supabase's own validation make brute force pointless: codes are single-use and bound to a verifier, and tokens are signed.
- **Caveat:** Supabase's auth rate limits are applied per IP. Every call here comes from Netlify's function egress IPs, so those limits are effectively *shared by all founders*, not applied per person. One abuser sending junk refresh cookies or codes to `/api/auth/me` or `/callback` could trigger `429`s for everyone. I have not checked Supabase's current limit values, so verify them in the dashboard. After the 429 fix, the worst case is that sign-in or "who am I" is temporarily unavailable. Nobody is signed out, and no data is exposed.

## Fixed in this review (`auth-handler.ts`, with tests in `tests/unit/auth.test.ts`)
1. Tokens must match the cookie-safe pattern before they go into `Set-Cookie`, and `expires_in` must be finite.
2. `x-content-type-options: nosniff` is set on every JSON and redirect response.
3. An 8 s deadline (`AbortSignal.timeout`) is set on every Supabase call.
4. A `429` from Supabase is treated as "unavailable" (503, cookies kept), not as "signed out".
5. A `sb_secret_` key or `service_role` JWT is refused; the function fails closed as not configured.

Plus a test that a crafted `next` in the verifier cookie can't escape the relative in-app path.
Results: `npx vitest run tests/unit/auth.test.ts` passes 27/27, the full unit suite passes 370/370, `npx tsc --noEmit -p .` is clean, and `cd knowledge && npm test` passes.

## Conditions (must be met before production)
- **C1 (project lead, Supabase dashboard):** Set Redirect URLs to the production origin only (`https://fanm-app.netlify.app/api/auth/callback`, or `/**`). **Don't add the `https://*--fanm-app.netlify.app/**` wildcard from the ADR** unless deploy previews for fork PRs are off in Netlify. Otherwise unreviewed code from any PR could run a working "Sign in with Google" on a real-looking origin and collect real sessions. If previews need sign-in, list specific preview URLs for a short time, or scope the `SUPABASE_*` env vars to Production and Branch deploys only.
- **C2 (netlify-engineer):** Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` with the Functions scope only, never with a `VITE_`-style prefix. Never set the secret / `service_role` key on this site until the reviewed deletion function exists (ADR follow-up). The code now refuses it, but it shouldn't be there.
- **C3 (netlify-engineer):** Alert on spikes of `503` and `429` from `/api/auth/*`. When the plan reaches Pro (5 rules), add a rule on `/api/auth/callback` and `/api/auth/google` (for example 20 per 60 s per IP). Revisit if the alerts fire.
- **C4 (qa-engineer, real devices):** Do a full sign-in round trip in an **installed iOS standalone PWA** and on Android. The verifier cookie is set in the app context, and the callback may land in the in-app browser sheet, which can have a separate cookie jar. Expect either success or a clean `auth=failed`, never a stuck state.

## Lower-risk findings (follow-ups, not blocking)
- **L1 (api-integration-expert):** Logout revokes only with a *valid* access token. If it has expired (more than 1 h idle), the cookies are cleared but the refresh token stays valid at Supabase until it expires. Refresh first, then call `/logout?scope=local`, or accept the risk, since the token now exists nowhere on the device.
- **L2 (frontend-builder):** `view-plan.ts` shows "You're signed in. Save your spot next." for any `#/plan?auth=ok` link without checking `getAuth()`. This is a UI-only spoof with no privilege gained, but `view-me.ts` already checks `state.status === "in"`, so do the same here.
- **L3 (team rule):** The `at`/`rt` cookies are `SameSite=Lax`. That is fine today, because the only state-changing route (logout) checks `Origin`. **Any future member API that changes state must use the full CSRF gate** (`Sec-Fetch-Site`/`Origin` plus a custom request header, per `knowledge/security-expert/docs/owasp-csrf.md`) and must not rely on `Lax`. Moving `at`/`rt` to `Strict` is possible later, after a real-device check on Safari.
- **L4:** The one-time code can appear in Netlify edge request logs or log drains. It is single-use, short-lived and useless without the verifier, so this is acceptable.
- **L5:** The 30-day refresh cookie with no idle timeout is acceptable for a low-risk member app. Supabase's session time-box and inactivity settings can tighten it later. Product-lead decides.
- **L6:** `/api/auth/me` calls Supabase `/user` on every page load. Verifying the access JWT locally against Supabase's JWKS (asymmetric signing keys) would cut that load and the shared-IP 429 exposure. This is an optimization for later.
- **Privacy (software-architect / compliance-guardian):** Supabase holds email, name and photo URL. Deleting the Supabase user must be part of "delete my data" (already an ADR follow-up).
