// Sign in with Google (server side, ADR 0003). Supabase is faked: no test reaches the network.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { COOKIE, base64url, handleAuth, isSecretKey, landing, parseCookies, type AuthDeps } from "../../netlify/functions/_lib/auth-handler.ts";

const ORIGIN = "https://fanm-app.netlify.app";
const SUPA = "https://ref.supabase.co";
const KEY = "sb_publishable_test";

type Call = { url: string; init?: RequestInit };
function deps(responses: Array<Response | Error> = [], over: Partial<ReturnType<AuthDeps["getEnv"]>> = {}) {
  const calls: Call[] = [];
  const logs: string[] = [];
  const d: AuthDeps = {
    getEnv: () => ({ supabaseUrl: SUPA, supabaseKey: KEY, allowedOrigins: [ORIGIN], ...over }),
    fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      const r = responses.shift();
      if (!r) throw new Error("unexpected fetch");
      if (r instanceof Error) throw r;
      return r;
    }) as typeof fetch,
    randomBytes: (n) => new Uint8Array(n).fill(7),
    sha256: async (data) => new Uint8Array(createHash("sha256").update(data).digest()),
    log: (e, detail) => logs.push(`${e} ${JSON.stringify(detail ?? {})}`),
  };
  return { d, calls, logs };
}
const ok = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const get = (path: string, cookie?: string) => new Request(`${ORIGIN}${path}`, { headers: cookie ? { cookie } : {} });
const setCookies = (r: Response) => r.headers.getSetCookie();
const SESSION = { access_token: "eyJ.access.tok", refresh_token: "refresh-123", expires_in: 3600, user: { email: "a@b.co", user_metadata: { full_name: "Ana B" } } };

describe("helpers", () => {
  it("base64url has no padding or + /", () => {
    expect(base64url(new Uint8Array([251, 255, 191]))).toBe("-_-_");
  });
  it("parses cookies and keeps the first value of a name", () => {
    expect(parseCookies("a=1; b=two; a=3")).toEqual({ a: "1", b: "two" });
    expect(parseCookies(null)).toEqual({});
  });
  it("lands only on known routes and plans", () => {
    expect(landing("plan", "free", "ok")).toBe("/#/plan?auth=ok&plan=free");
    expect(landing("https://evil.example", "x", "ok")).toBe("/#/plan?auth=ok");
    expect(landing("me", null, "failed")).toBe("/#/me?auth=failed");
  });
});

describe("GET /api/auth/google", () => {
  it("redirects to Supabase authorize with PKCE and sets a 10-minute HttpOnly verifier cookie", async () => {
    const { d, calls } = deps();
    const res = await handleAuth(get("/api/auth/google?next=plan&plan=member"), d);
    expect(res.status).toBe(302);
    const loc = new URL(res.headers.get("location")!);
    expect(loc.origin + loc.pathname).toBe(`${SUPA}/auth/v1/authorize`);
    expect(loc.searchParams.get("provider")).toBe("google");
    expect(loc.searchParams.get("redirect_to")).toBe(`${ORIGIN}/api/auth/callback`);
    expect(loc.searchParams.get("code_challenge_method")).toBe("s256");
    const verifier = base64url(new Uint8Array(32).fill(7));
    expect(loc.searchParams.get("code_challenge")).toBe(base64url(new Uint8Array(createHash("sha256").update(verifier).digest())));
    const [c] = setCookies(res);
    expect(c).toContain(`${COOKIE.pkce}=${verifier}.plan.member`);
    expect(c).toMatch(/HttpOnly; Secure; SameSite=Lax; Max-Age=600/);
    expect(calls).toHaveLength(0);
  });

  it("ignores unknown next and plan values", async () => {
    const { d } = deps();
    const res = await handleAuth(get("/api/auth/google?next=//evil.example&plan=platinum"), d);
    expect(setCookies(res)[0]).toMatch(/\.plan\.;/);
  });

  it("uses the deploy's own origin when it is allowed, never an unknown Host", async () => {
    const preview = "https://deploy-preview-3--fanm-app.netlify.app";
    const { d } = deps([], { allowedOrigins: [ORIGIN, preview] });
    const a = await handleAuth(new Request(`${preview}/api/auth/google`), d);
    expect(new URL(a.headers.get("location")!).searchParams.get("redirect_to")).toBe(`${preview}/api/auth/callback`);
    const b = await handleAuth(new Request("https://evil.example/api/auth/google"), d);
    expect(new URL(b.headers.get("location")!).searchParams.get("redirect_to")).toBe(`${ORIGIN}/api/auth/callback`);
  });

  it("sends her back with auth=failed when Supabase isn't configured", async () => {
    const { d, logs } = deps([], { supabaseUrl: undefined });
    const res = await handleAuth(get("/api/auth/google?next=plan&plan=free"), d);
    expect(res.headers.get("location")).toBe("/#/plan?auth=failed&plan=free");
    expect(logs[0]).toContain("auth_not_configured");
  });

  it("rejects other methods", async () => {
    const { d } = deps();
    expect((await handleAuth(new Request(`${ORIGIN}/api/auth/google`, { method: "POST" }), d)).status).toBe(405);
  });
});

describe("GET /api/auth/callback", () => {
  const pkce = `${COOKIE.pkce}=verif-abc.plan.free`;

  it("exchanges the code with the verifier, sets session cookies and lands on the plan", async () => {
    const { d, calls } = deps([ok(SESSION)]);
    const res = await handleAuth(get("/api/auth/callback?code=code-123", pkce), d);
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/#/plan?auth=ok&plan=free");
    expect(calls[0]!.url).toBe(`${SUPA}/auth/v1/token?grant_type=pkce`);
    expect(JSON.parse(String(calls[0]!.init!.body))).toEqual({ auth_code: "code-123", code_verifier: "verif-abc" });
    expect((calls[0]!.init!.headers as Record<string, string>)["apikey"]).toBe(KEY);
    const c = setCookies(res);
    expect(c.find((x) => x.startsWith(`${COOKIE.pkce}=`))).toMatch(/Max-Age=0/);
    expect(c.find((x) => x.startsWith(`${COOKIE.access}=`))).toMatch(/^__Host-fanm_at=eyJ\.access\.tok; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600$/);
    expect(c.find((x) => x.startsWith(`${COOKIE.refresh}=`))).toContain("HttpOnly");
  });

  it("fails kindly without the verifier cookie (expired, or a forged link)", async () => {
    const { d, calls } = deps();
    const res = await handleAuth(get("/api/auth/callback?code=code-123"), d);
    expect(res.headers.get("location")).toBe("/#/plan?auth=failed");
    expect(calls).toHaveLength(0);
  });

  it("fails kindly when Google or Supabase returns an error", async () => {
    const a = deps();
    expect((await handleAuth(get("/api/auth/callback?error=access_denied", pkce), a.d)).headers.get("location")).toBe("/#/plan?auth=failed&plan=free");
    const b = deps([ok({ error: "invalid" }, 400)]);
    expect((await handleAuth(get("/api/auth/callback?code=c1", pkce), b.d)).headers.get("location")).toBe("/#/plan?auth=failed&plan=free");
    const c = deps([new Error("network down")]);
    expect((await handleAuth(get("/api/auth/callback?code=c1", pkce), c.d)).headers.get("location")).toBe("/#/plan?auth=failed&plan=free");
  });

  it("never logs a code or a token", async () => {
    const { d, logs } = deps([ok(SESSION)]);
    await handleAuth(get("/api/auth/callback?code=code-123", pkce), d);
    expect(logs.join(" ")).not.toMatch(/code-123|verif-abc|eyJ|refresh-123/);
  });
});

describe("GET /api/auth/me", () => {
  it("says not configured without Supabase settings", async () => {
    const { d } = deps([], { supabaseKey: undefined });
    expect(await (await handleAuth(get("/api/auth/me"), d)).json()).toEqual({ configured: false, signedIn: false });
  });

  it("is signed out with no cookies, and never cached", async () => {
    const { d } = deps();
    const res = await handleAuth(get("/api/auth/me"), d);
    expect(await res.json()).toEqual({ configured: true, signedIn: false });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("returns her email and name for a valid session, and nothing else", async () => {
    const { d, calls } = deps([ok({ id: "uuid", email: "a@b.co", user_metadata: { full_name: "Ana B", avatar_url: "x" } })]);
    const res = await handleAuth(get("/api/auth/me", `${COOKIE.access}=eyJ.access.tok`), d);
    expect(await res.json()).toEqual({ configured: true, signedIn: true, user: { email: "a@b.co", name: "Ana B" } });
    expect((calls[0]!.init!.headers as Record<string, string>)["authorization"]).toBe("Bearer eyJ.access.tok");
  });

  it("refreshes an expired session and sets new cookies", async () => {
    const { d, calls } = deps([ok({ msg: "expired" }, 401), ok(SESSION)]);
    const res = await handleAuth(get("/api/auth/me", `${COOKIE.access}=old.tok; ${COOKIE.refresh}=refresh-old`), d);
    expect(await res.json()).toEqual({ configured: true, signedIn: true, user: { email: "a@b.co", name: "Ana B" } });
    expect(calls[1]!.url).toBe(`${SUPA}/auth/v1/token?grant_type=refresh_token`);
    expect(setCookies(res).some((c) => c.startsWith(`${COOKIE.access}=eyJ.access.tok`))).toBe(true);
  });

  it("clears the cookies when the refresh token is rejected", async () => {
    const { d } = deps([ok({ msg: "expired" }, 401), ok({ error: "invalid_grant" }, 400)]);
    const res = await handleAuth(get("/api/auth/me", `${COOKIE.access}=old.tok; ${COOKIE.refresh}=bad`), d);
    expect(await res.json()).toEqual({ configured: true, signedIn: false });
    expect(setCookies(res).every((c) => c.includes("Max-Age=0"))).toBe(true);
  });

  it("says unavailable (503) when Supabase is down, without signing her out", async () => {
    const { d } = deps([new Error("down")]);
    const res = await handleAuth(get("/api/auth/me", `${COOKIE.access}=eyJ.access.tok`), d);
    expect(res.status).toBe(503);
    expect(setCookies(res)).toEqual([]);
  });
});

describe("POST /api/auth/logout", () => {
  const post = (origin: string | null, cookie = `${COOKIE.access}=eyJ.access.tok`) =>
    new Request(`${ORIGIN}/api/auth/logout`, { method: "POST", headers: { cookie, ...(origin ? { origin } : {}) } });

  it("revokes the session at Supabase and clears both cookies", async () => {
    const { d, calls } = deps([new Response(null, { status: 204 })]);
    const res = await handleAuth(post(ORIGIN), d);
    expect(res.status).toBe(200);
    expect(calls[0]!.url).toBe(`${SUPA}/auth/v1/logout?scope=local`);
    expect(setCookies(res)).toHaveLength(2);
    expect(setCookies(res).every((c) => c.includes("Max-Age=0"))).toBe(true);
  });

  it("refuses a cross-site or Origin-less request", async () => {
    const { d } = deps();
    expect((await handleAuth(post("https://evil.example"), d)).status).toBe(403);
    expect((await handleAuth(post(null), d)).status).toBe(403);
  });

  it("still clears cookies when Supabase can't be reached", async () => {
    const { d } = deps([new Error("down")]);
    const res = await handleAuth(post(ORIGIN), d);
    expect(res.status).toBe(200);
    expect(setCookies(res)).toHaveLength(2);
  });
});

describe("security hardening (security review 2026-12-14)", () => {
  const jwt = (payload: object) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.sig`;

  it("refuses to run with a secret or service_role key (fails closed as not configured)", async () => {
    expect(isSecretKey("sb_secret_abc")).toBe(true);
    expect(isSecretKey(jwt({ role: "service_role" }))).toBe(true);
    expect(isSecretKey(jwt({ role: "anon" }))).toBe(false);
    expect(isSecretKey(KEY)).toBe(false);
    for (const key of ["sb_secret_abc", jwt({ role: "service_role" })]) {
      const { d, calls } = deps([], { supabaseKey: key });
      expect(await (await handleAuth(get("/api/auth/me", `${COOKIE.access}=eyJ.access.tok`), d)).json()).toEqual({ configured: false, signedIn: false });
      const g = await handleAuth(get("/api/auth/google?next=plan"), d);
      expect(g.headers.get("location")).toBe("/#/plan?auth=failed");
      expect(calls).toHaveLength(0);
    }
  });

  it("never writes a token that could inject cookie attributes", async () => {
    const { d } = deps([ok({ ...SESSION, access_token: "x; Domain=evil.example" })]);
    const res = await handleAuth(get("/api/auth/callback?code=code-123", `${COOKIE.pkce}=verif-abc.plan.free`), d);
    expect(res.headers.get("location")).toBe("/#/plan?auth=failed&plan=free");
    expect(setCookies(res).some((c) => c.includes("evil"))).toBe(false);
  });

  it("keeps her signed in (503) when Supabase rate-limits the refresh or the user lookup", async () => {
    const a = deps([ok({ msg: "expired" }, 401), ok({ msg: "slow down" }, 429)]);
    const ra = await handleAuth(get("/api/auth/me", `${COOKIE.access}=old.tok; ${COOKIE.refresh}=refresh-old`), a.d);
    expect(ra.status).toBe(503);
    expect(setCookies(ra)).toEqual([]);
    const b = deps([ok({ msg: "slow down" }, 429)]);
    const rb = await handleAuth(get("/api/auth/me", `${COOKIE.access}=eyJ.access.tok; ${COOKIE.refresh}=refresh-old`), b.d);
    expect(rb.status).toBe(503);
    expect(b.calls).toHaveLength(1);
  });

  it("puts a deadline on every Supabase call", async () => {
    const { d, calls } = deps([ok({ msg: "expired" }, 401), ok(SESSION)]);
    await handleAuth(get("/api/auth/me", `${COOKIE.access}=old.tok; ${COOKIE.refresh}=refresh-old`), d);
    const c = deps([ok(SESSION)]);
    await handleAuth(get("/api/auth/callback?code=code-123", `${COOKIE.pkce}=verif-abc.plan.free`), c.d);
    for (const call of [...calls, ...c.calls]) expect(call.init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("sends nosniff and no-store on JSON and redirects", async () => {
    const { d } = deps();
    for (const path of ["/api/auth/me", "/api/auth/google?next=me"]) {
      const res = await handleAuth(get(path), d);
      expect(res.headers.get("x-content-type-options")).toBe("nosniff");
      expect(res.headers.get("cache-control")).toBe("no-store");
    }
  });

  it("sends the callback only to a relative in-app path, whatever the cookie says", async () => {
    const { d } = deps([ok(SESSION)]);
    const res = await handleAuth(get("/api/auth/callback?code=code-123", `${COOKIE.pkce}=verif-abc.//evil.example.x`), d);
    expect(res.headers.get("location")).toBe("/#/plan?auth=ok");
  });
});
