// Pure routing decisions for public/sw.js. Browser-free so Vitest can test them.
// public/sw.js is a classic script and cannot import this file, so it carries an
// identical copy of these functions. tests/unit/sw-parity.test.ts loads sw.js in a
// fake worker context and fails if the two ever disagree. Change both together.

export type Strategy =
  | "network-only" //              do not call respondWith; nothing is cached
  | "navigation" //                network first (short timeout), cached index.html fallback
  | "stale-while-revalidate" //    /data/*
  | "cache-first" //               precached shell assets, only when the build id is stamped
  | "network-first"; //            shell assets when unstamped (dev), so they never go stale

export type RouteInput = {
  url: string;
  method: string;
  mode?: string; // Request.mode; "navigate" for page loads
  origin: string; // self.location.origin
  stamped: boolean; // false while sw.js still holds the __BUILD_ID__ placeholder
};

/** Paths that must never touch the cache, even for GET. */
const NEVER = [/^\/api(\/|$)/, /^\/console(\/|$)/, /^\/sw\.js$/];

export function decideRoute(i: RouteInput): Strategy {
  if (i.method !== "GET") return "network-only";
  let u: URL;
  try {
    u = new URL(i.url);
  } catch {
    return "network-only";
  }
  if (u.origin !== i.origin) return "network-only";
  const path = u.pathname;
  if (NEVER.some((r) => r.test(path))) return "network-only";
  if (i.mode === "navigate") return "navigation";
  if (path.startsWith("/data/")) return "stale-while-revalidate";
  if (isShellAsset(path)) return i.stamped ? "cache-first" : "network-first";
  return "network-only";
}

export function isShellAsset(path: string): boolean {
  if (path.endsWith(".map")) return false;
  return (
    path === "/" ||
    path === "/index.html" ||
    path === "/manifest.webmanifest" ||
    path.startsWith("/app/") ||
    path.startsWith("/icons/") ||
    path.startsWith("/fonts/")
  );
}

export const CACHE_PREFIX = "fanm-";
export const cacheName = (kind: "shell" | "data", version: string): string => `${CACHE_PREFIX}${kind}-${version}`;

/** Every cache this origin holds that is not one of the two current ones. */
export function staleCaches(keys: string[], version: string): string[] {
  const keep = new Set([cacheName("shell", version), cacheName("data", version)]);
  return keys.filter((k) => !keep.has(k));
}
