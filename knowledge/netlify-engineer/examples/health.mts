// netlify/functions/health.mts: a minimal function in the documented shape.
// Custom headers from netlify.toml do NOT apply to function responses, so set them here.
import type { Config, Context } from "@netlify/functions";

export default async (req: Request, _context: Context): Promise<Response> => {
  if (req.method !== "GET") {
    return Response.json({ error: { code: "method_not_allowed", message: "Use GET." } },
      { status: 405, headers: { Allow: "GET", "Cache-Control": "no-store" } });
  }
  return Response.json(
    { ok: true, deployContext: process.env.CONTEXT ?? "dev" },
    { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
  );
};

export const config: Config = {
  path: "/api/health",
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
