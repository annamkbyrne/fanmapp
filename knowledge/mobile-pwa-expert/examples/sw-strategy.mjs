// Pure routing decision used by sw.js; unit-testable outside a browser.
export const NEVER_CACHE = [/^\/console(\/|$)/, /^\/api\/console\//, /^\/api\/auth\//, /^\/api\/stripe\//];
export const NETWORK_FIRST = [/^\/api\/(feed|matches|shortlist)(\/|$|\?)/];
export const SWR = [/^\/guides\//, /^\/scam-checklist(\/|$)/];

/** @returns {"network-only"|"network-first"|"stale-while-revalidate"|"cache-first"} */
export function strategyFor(url, method, origin) {
  const u = new URL(url);
  if (method !== "GET" || u.origin !== origin) return "network-only";
  if (NEVER_CACHE.some((r) => r.test(u.pathname))) return "network-only";
  if (NETWORK_FIRST.some((r) => r.test(u.pathname))) return "network-first";
  if (SWR.some((r) => r.test(u.pathname))) return "stale-while-revalidate";
  if (u.pathname.startsWith("/api/")) return "network-only";
  return "cache-first"; // versioned app-shell assets
}
