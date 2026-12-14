// /api/auth/*: sign in with Google through Supabase Auth, on the server (ADR 0003).
// Reads SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (Functions scope, set in the Netlify UI). Never logged.
import type { Config } from "@netlify/functions";
import { handleAuth, type AuthEnv } from "./_lib/auth-handler.ts";

export const config: Config = {
  path: ["/api/auth/google", "/api/auth/callback", "/api/auth/me", "/api/auth/logout"],
  // No Netlify rateLimit rule: Free/Personal allow 2 per project and assistant + console use both.
  // These routes spend nothing of ours; Supabase rate-limits its own auth endpoints (ADR 0003).
};

function env(name: string): string | undefined {
  const g = globalThis as { Netlify?: { env?: { get(name: string): string | undefined } } };
  const v = process.env[name] ?? g.Netlify?.env?.get(name);
  return v && v.trim() !== "" ? v.trim() : undefined;
}

export default async (req: Request): Promise<Response> =>
  handleAuth(req, {
    getEnv: (): AuthEnv => ({
      supabaseUrl: env("SUPABASE_URL"),
      supabaseKey: env("SUPABASE_PUBLISHABLE_KEY") ?? env("SUPABASE_ANON_KEY"),
      allowedOrigins: [env("URL"), env("DEPLOY_PRIME_URL")].filter((v): v is string => !!v),
    }),
    fetch: (input, init) => fetch(input, init),
    randomBytes: (n) => crypto.getRandomValues(new Uint8Array(n)),
    sha256: async (data) => new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(data))),
    log: (event, detail) => console.log(JSON.stringify({ fn: "auth", event, ...detail })),
  });
