// Sign in with Google through Supabase Auth, done on the server (ADR 0003).
// The browser only ever talks to /api/auth/*. Supabase tokens live in HttpOnly cookies and never reach
// page JavaScript, logs or the repo. Flow (PKCE, as @supabase/auth-js does it):
//   GET  /api/auth/google?next=plan&plan=free -> set a short-lived verifier cookie, 302 to Supabase /authorize
//   GET  /api/auth/callback?code=...          -> exchange code + verifier at /token?grant_type=pkce, set session cookies, 303 to /#/<next>
//   GET  /api/auth/me                         -> { configured, signedIn, user? } (refreshes an expired session)
//   POST /api/auth/logout                     -> same-origin only; revokes at Supabase, clears cookies
// Every outside call is injected (fetch, env, random), so tests never reach Supabase.

export type AuthEnv = {
  supabaseUrl: string | undefined; // https://<ref>.supabase.co
  supabaseKey: string | undefined; // the project's publishable (anon) key; still kept server-side
  allowedOrigins: string[]; // the site's own origins (Netlify URL and DEPLOY_PRIME_URL)
};

export type AuthDeps = {
  getEnv: () => AuthEnv;
  fetch: typeof fetch;
  randomBytes: (n: number) => Uint8Array;
  sha256: (data: Uint8Array) => Promise<Uint8Array>;
  log?: (event: string, detail?: Record<string, string | number>) => void; // never pass tokens here
};

export const COOKIE = {
  pkce: "__Host-fanm_pkce",
  access: "__Host-fanm_at",
  refresh: "__Host-fanm_rt",
} as const;

/** Where she may be sent back to after signing in. Anything else is ignored (no open redirect). */
export const NEXT_ROUTES = ["onboarding", "plan", "pricing", "me", "home"] as const;
export const PLAN_IDS = ["free", "member", "founding", "levelup"] as const;
const PKCE_MAX_AGE = 600; // 10 minutes to finish signing in with Google
const SUPABASE_TIMEOUT_MS = 8000; // every outside call has a deadline, well inside the 60 s function limit
const REFRESH_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

type Next = (typeof NEXT_ROUTES)[number];
type PlanId = (typeof PLAN_IDS)[number];

export function base64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 1) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k && !(k in out)) out[k] = v;
  }
  return out;
}

export function setCookie(name: string, value: string, maxAge: number): string {
  // __Host- cookies must be Secure, Path=/ and have no Domain. Lax lets the cookie ride the top-level
  // redirect back from Google/Supabase, while still blocking cross-site POSTs.
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${Math.max(0, Math.floor(maxAge))}`;
}
const clearCookie = (name: string) => setCookie(name, "", 0);

function json(body: unknown, status = 200, cookies: string[] = []): Response {
  const headers = new Headers({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" });
  for (const c of cookies) headers.append("set-cookie", c);
  return new Response(JSON.stringify(body), { status, headers });
}

function redirect(location: string, status: 302 | 303, cookies: string[] = []): Response {
  const headers = new Headers({ location, "cache-control": "no-store", "referrer-policy": "no-referrer", "x-content-type-options": "nosniff" });
  for (const c of cookies) headers.append("set-cookie", c);
  return new Response(null, { status, headers });
}

/** True for a key that must never be used here: a new-style secret key, or a legacy service_role JWT. */
export function isSecretKey(key: string): boolean {
  if (key.startsWith("sb_secret_")) return true;
  const parts = key.split(".");
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(atob(parts[1]!.replace(/-/g, "+").replace(/_/g, "/"))) as { role?: unknown };
    return payload.role === "service_role";
  } catch {
    return false;
  }
}

function configured(env: AuthEnv): env is AuthEnv & { supabaseUrl: string; supabaseKey: string } {
  if (!env.supabaseUrl || !env.supabaseKey) return false;
  if (isSecretKey(env.supabaseKey)) return false; // fail closed: the publishable key only (ADR 0003)
  try {
    const u = new URL(env.supabaseUrl);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

/** The site origin to send her back to: the request's own origin if it is one of ours, else the first allowed one. */
export function siteOrigin(req: Request, env: AuthEnv): string | null {
  const own = new URL(req.url).origin;
  const allowed = env.allowedOrigins.map((o) => {
    try {
      return new URL(o).origin;
    } catch {
      return "";
    }
  }).filter(Boolean);
  if (allowed.includes(own)) return own;
  return allowed[0] ?? null;
}

const isNext = (v: string | null): v is Next => v !== null && (NEXT_ROUTES as readonly string[]).includes(v);
const isPlan = (v: string | null): v is PlanId => v !== null && (PLAN_IDS as readonly string[]).includes(v);

/** Where to land in the app after the callback. Only known routes and plans; everything else is dropped. */
export function landing(next: string | null, plan: string | null, outcome: "ok" | "failed"): string {
  const route = isNext(next) ? next : "plan";
  const q = new URLSearchParams({ auth: outcome });
  if (isPlan(plan)) q.set("plan", plan);
  return `/#/${route}?${q.toString()}`;
}

/** Cookie values we write are base64url or JWTs; anything else is not ours. */
const SAFE = /^[A-Za-z0-9._~-]{1,4096}$/;

type Session = { access_token: string; refresh_token: string; expires_in: number };
function isSession(v: unknown): v is Session {
  const s = v as Partial<Session> | null;
  // Tokens go straight into Set-Cookie, so they must be cookie-safe (no ";" or "," attribute injection).
  return !!s && typeof s.access_token === "string" && SAFE.test(s.access_token) && typeof s.refresh_token === "string" && SAFE.test(s.refresh_token) && typeof s.expires_in === "number" && Number.isFinite(s.expires_in);
}
/** Supabase is down, slow or rate-limiting us: say "unavailable" and keep her cookies. */
const unavailable = (status: number) => status === 0 || status === 429 || status >= 500;
const deadline = () => AbortSignal.timeout(SUPABASE_TIMEOUT_MS);
function sessionCookies(s: Session): string[] {
  return [setCookie(COOKIE.access, s.access_token, s.expires_in), setCookie(COOKIE.refresh, s.refresh_token, REFRESH_MAX_AGE)];
}
const clearSession = () => [clearCookie(COOKIE.access), clearCookie(COOKIE.refresh)];

export type PublicUser = { email: string | null; name: string | null };
function publicUser(u: unknown): PublicUser {
  const o = (u ?? {}) as { email?: unknown; user_metadata?: { full_name?: unknown; name?: unknown } };
  const name = o.user_metadata?.full_name ?? o.user_metadata?.name;
  return { email: typeof o.email === "string" ? o.email : null, name: typeof name === "string" ? name.slice(0, 120) : null };
}

export async function handleAuth(req: Request, deps: AuthDeps): Promise<Response> {
  const env = deps.getEnv();
  const url = new URL(req.url);
  const action = url.pathname.replace(/\/+$/, "").split("/").pop();
  const log = deps.log ?? (() => undefined);

  if (action === "me") {
    if (req.method !== "GET") return json({ code: "method_not_allowed" }, 405);
    return me(req, env, deps);
  }
  if (action === "logout") {
    if (req.method !== "POST") return json({ code: "method_not_allowed" }, 405);
    return logout(req, env, deps);
  }
  if (action !== "google" && action !== "callback") return json({ code: "not_found" }, 404);
  if (req.method !== "GET") return json({ code: "method_not_allowed" }, 405);

  const origin = siteOrigin(req, env);
  if (!configured(env) || !origin) {
    log("auth_not_configured");
    return action === "google" ? redirect(landing(url.searchParams.get("next"), url.searchParams.get("plan"), "failed"), 302) : redirect(landing(null, null, "failed"), 303);
  }
  const supabase = env.supabaseUrl.replace(/\/+$/, "");

  if (action === "google") {
    const next = isNext(url.searchParams.get("next")) ? url.searchParams.get("next")! : "plan";
    const plan = isPlan(url.searchParams.get("plan")) ? url.searchParams.get("plan")! : "";
    const verifier = base64url(deps.randomBytes(32));
    const challenge = base64url(await deps.sha256(new TextEncoder().encode(verifier)));
    const authorize = new URL(`${supabase}/auth/v1/authorize`);
    authorize.searchParams.set("provider", "google");
    authorize.searchParams.set("redirect_to", `${origin}/api/auth/callback`);
    authorize.searchParams.set("code_challenge", challenge);
    authorize.searchParams.set("code_challenge_method", "s256");
    // The verifier, where to land and the plan she tapped, in one HttpOnly cookie for 10 minutes.
    const value = [verifier, next, plan].join(".");
    log("auth_start", { next, plan: plan || "none" });
    return redirect(authorize.toString(), 302, [setCookie(COOKIE.pkce, value, PKCE_MAX_AGE)]);
  }

  // ---- callback ----
  const cookies = parseCookies(req.headers.get("cookie"));
  const raw = cookies[COOKIE.pkce] ?? "";
  const [verifier = "", next = null, plan = null] = raw.split(".");
  const fail = (why: string) => {
    log("auth_callback_failed", { why });
    return redirect(landing(next, plan, "failed"), 303, [clearCookie(COOKIE.pkce)]);
  };
  const code = url.searchParams.get("code");
  if (url.searchParams.get("error")) return fail("provider_error");
  if (!code || !SAFE.test(code)) return fail("no_code");
  if (!verifier || !SAFE.test(verifier)) return fail("no_verifier");

  let res: Response;
  try {
    res = await deps.fetch(`${supabase}/auth/v1/token?grant_type=pkce`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: env.supabaseKey, authorization: `Bearer ${env.supabaseKey}` },
      body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
      signal: deadline(),
    });
  } catch {
    return fail("network");
  }
  if (!res.ok) return fail(`exchange_${res.status}`);
  const session: unknown = await res.json().catch(() => null);
  if (!isSession(session)) return fail("bad_session");
  log("auth_signed_in");
  return redirect(landing(next, plan, "ok"), 303, [clearCookie(COOKIE.pkce), ...sessionCookies(session)]);
}

async function getUser(supabase: string, key: string, token: string, f: typeof fetch): Promise<{ ok: true; user: unknown } | { ok: false; status: number }> {
  try {
    const r = await f(`${supabase}/auth/v1/user`, { headers: { apikey: key, authorization: `Bearer ${token}` }, signal: deadline() });
    if (!r.ok) return { ok: false, status: r.status };
    return { ok: true, user: await r.json() };
  } catch {
    return { ok: false, status: 0 };
  }
}

async function me(req: Request, env: AuthEnv, deps: AuthDeps): Promise<Response> {
  if (!configured(env)) return json({ configured: false, signedIn: false });
  const supabase = env.supabaseUrl.replace(/\/+$/, "");
  const cookies = parseCookies(req.headers.get("cookie"));
  const access = cookies[COOKIE.access];
  const refresh = cookies[COOKIE.refresh];

  if (access && SAFE.test(access)) {
    const u = await getUser(supabase, env.supabaseKey, access, deps.fetch);
    if (u.ok) return json({ configured: true, signedIn: true, user: publicUser(u.user) });
    if (unavailable(u.status)) return json({ configured: true, signedIn: false, code: "unavailable" }, 503);
  }
  if (!refresh || !SAFE.test(refresh)) return json({ configured: true, signedIn: false }, 200, access ? clearSession() : []);

  // The access token expired (or is missing): trade the refresh token for a new session.
  let r: Response;
  try {
    r = await deps.fetch(`${supabase}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: env.supabaseKey, authorization: `Bearer ${env.supabaseKey}` },
      body: JSON.stringify({ refresh_token: refresh }),
      signal: deadline(),
    });
  } catch {
    return json({ configured: true, signedIn: false, code: "unavailable" }, 503);
  }
  if (unavailable(r.status)) return json({ configured: true, signedIn: false, code: "unavailable" }, 503);
  const session: unknown = r.ok ? await r.json().catch(() => null) : null;
  if (!isSession(session)) return json({ configured: true, signedIn: false }, 200, clearSession());
  const u = (session as { user?: unknown }).user ?? (await getUser(supabase, env.supabaseKey, session.access_token, deps.fetch).then((x) => (x.ok ? x.user : null)));
  return json({ configured: true, signedIn: true, user: publicUser(u) }, 200, sessionCookies(session));
}

async function logout(req: Request, env: AuthEnv, deps: AuthDeps): Promise<Response> {
  // Same-origin only (the cookies are SameSite=Lax, and this checks Origin too).
  const origin = req.headers.get("origin");
  const allowed = env.allowedOrigins.map((o) => { try { return new URL(o).origin; } catch { return ""; } });
  if (!origin || !(allowed.includes(origin) || origin === new URL(req.url).origin)) return json({ code: "forbidden" }, 403);
  const access = parseCookies(req.headers.get("cookie"))[COOKIE.access];
  if (configured(env) && access && SAFE.test(access)) {
    try {
      await deps.fetch(`${env.supabaseUrl.replace(/\/+$/, "")}/auth/v1/logout?scope=local`, {
        method: "POST",
        headers: { apikey: env.supabaseKey, authorization: `Bearer ${access}` },
        signal: deadline(),
      });
    } catch {
      // Clearing the cookies below still signs her out on this device.
    }
  }
  return json({ signedIn: false }, 200, clearSession());
}
