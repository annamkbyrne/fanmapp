# ADR 3: Sign in with Google through Supabase Auth, on the server

**Status:** Proposed (2026-12-14). The project lead accepts. · Supersedes: none · Related: ADR 1 (device-only data), `docs/03-architecture-netlify.md` §7 (Option B: Supabase), `docs/06-secrets-and-setup.md`

## Context
- The project lead chose Supabase (project "tfc-app") for accounts and set up Google as its sign-in provider. Founders should be offered "Create your account" when they pick a plan after onboarding.
- The browser talks only to `/api/*` and the CSP is `connect-src 'self'`, so the browser can't call Supabase directly (`CLAUDE.md`).
- Google only accepts plain https redirect URIs, never a `#/` route. Google redirects to Supabase (`https://<ref>.supabase.co/auth/v1/callback`), and Supabase redirects to us.
- ADR 1 still holds: answers, shortlist and Scorecard stay on the device. This ADR adds an identity only, no member tables.

## Decision
- **One Netlify Function, `netlify/functions/auth.mts`**, with the logic in `_lib/auth-handler.ts` (deps injected, unit-tested, no network in tests):
  - `GET /api/auth/google?next=&plan=`: makes a PKCE verifier (32 random bytes) and an S256 challenge, stores the verifier in a 10-minute `__Host-fanm_pkce` cookie, and sends her to `/auth/v1/authorize?provider=google` with `redirect_to=<site>/api/auth/callback`. `next` and `plan` are allow-listed (`onboarding|plan|pricing|me|home`, `free|member|founding|circle`).
  - `GET /api/auth/callback`: swaps `code` and the verifier at `/auth/v1/token?grant_type=pkce`, sets `__Host-fanm_at` (access token, its own lifetime) and `__Host-fanm_rt` (refresh, 30 days), clears the verifier, and lands on `/#/<next>?auth=ok|failed&plan=`.
  - `GET /api/auth/me`: `{configured, signedIn, user:{email,name}}`, refreshing when the access token has expired; `Cache-Control: no-store`; 503 if Supabase can't be reached (cookies kept).
  - `POST /api/auth/logout`: same-origin `Origin` required; revokes at `/auth/v1/logout?scope=local` and clears both cookies, even if Supabase is down.
- **Tokens never reach the page.** Cookies are `HttpOnly; Secure; SameSite=Lax; Path=/` with the `__Host-` prefix. No token, code or verifier is logged.
- **Redirect origin** is the request origin only if it is `URL` or `DEPLOY_PRIME_URL`; otherwise `URL`. Never an arbitrary Host header.
- **Env vars (Functions scope):** `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (fallback `SUPABASE_ANON_KEY`). The publishable key only. The secret / service_role key is never used here. Without them, `/api/auth/me` says `configured:false` and the app hides every account prompt.
- **Google sign-in is required to use the app** (project lead, 2026-12-14). "Get funded" on the welcome screen opens "Create your account"; Continue with Google returns to onboarding (or Home if she has answers). "Not now" closes the sheet and she stays on welcome. While signed out, the router sends every screen to welcome, and Sign out on Me goes there too.
  - This lock is in the browser, so it is a front door, not a security boundary: answers and shortlist live on her device anyway (ADR 1). Any future member API must check the session cookie on the server.
  - The last answer ("in" or "out", nothing else) is remembered in `fanm.auth.v1` so the installed app opens offline for someone who signed in and stays locked for someone who didn't. If `/api/auth/me` says accounts are not configured, the app stays open (tests and deploys without the env vars).
- **No Netlify `rateLimit` rule** on these routes: plans below Pro allow 2 rules per project and `assistant` and `console` use both. The routes spend nothing of Fanm's; Supabase applies its own auth rate limits.
- **No Google avatar** in the UI (`img-src 'self' data:`), and we store nothing about her beyond what Supabase Auth keeps.

## Consequences
- Good: no client SDK, no CSP change, no token in JavaScript reach. Works on every deploy where the env vars are set.
- Supabase holds each signed-in founder's email, name and photo URL. The privacy policy and the "delete my data" flow must cover deleting the Supabase user (follow-up, needs the service_role key in a separate, reviewed function).
- Deploy Previews need their origin in Supabase's Redirect URLs (`https://*--fanm-app.netlify.app/**`) to sign in there.
- Setup the project lead does in the Supabase dashboard: Site URL `https://fanm-app.netlify.app`; Redirect URLs include `https://fanm-app.netlify.app/**`.
