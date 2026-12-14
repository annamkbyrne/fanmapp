// Static server for the e2e tests. Serves public/ the way Netlify would:
// the headers come from netlify.toml itself (parsed with smol-toml), so the test CSP can't drift from production.
// Usage: node tests/e2e/server.mjs [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "smol-toml";

const here = fileURLToPath(new URL(".", import.meta.url));
const repo = resolve(here, "../..");
const publicDir = resolve(repo, "public");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

/** netlify.toml `for` patterns: "/*" (everything), "/app/*" (prefix) or an exact path. */
export function matchesFor(pattern, path) {
  if (pattern === "/*") return true;
  if (pattern.endsWith("/*")) return path.startsWith(pattern.slice(0, -1));
  return pattern === path;
}

export async function loadHeaderRules() {
  const toml = parse(await readFile(join(repo, "netlify.toml"), "utf8"));
  return Array.isArray(toml.headers) ? toml.headers : [];
}

/** Headers for a path: every matching rule, in file order, later rules win (like Netlify's per-header merge). */
export function headersFor(rules, path) {
  const out = {};
  for (const r of rules) {
    if (!matchesFor(r.for, path)) continue;
    for (const [k, v] of Object.entries(r.values ?? {})) out[k] = String(v);
  }
  return out;
}

export function startServer(port) {
  return loadHeaderRules().then((rules) => {
    const server = createServer(async (req, res) => {
      const url = new URL(req.url ?? "/", "http://x");
      let path;
      try {
        path = decodeURIComponent(url.pathname);
      } catch {
        res.writeHead(400).end("bad request");
        return;
      }
      if (path.includes("\0")) { res.writeHead(400).end("bad request"); return; }
      // The app's API lives in Netlify Functions, which this server does not run. Tests mock /api/* with page.route().
      // /api/auth/me answers like a deploy with no Supabase settings, so accounts are off by default.
      // (A page.route() mock for it would turn off the service worker in Chromium and break the offline tests.)
      if (path === "/api/auth/me") {
        res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
        res.end(JSON.stringify({ configured: false, signedIn: false }));
        return;
      }
      if (path.startsWith("/api/")) {
        res.writeHead(404, { "content-type": "application/json", "cache-control": "no-store" });
        res.end(JSON.stringify({ code: "not_mocked", message: "No function runs in the e2e server. Mock this route." }));
        return;
      }
      let file = resolve(publicDir, "." + normalize("/" + path));
      if (file !== publicDir && !file.startsWith(publicDir + sep)) { res.writeHead(403).end("forbidden"); return; }
      try {
        if ((await stat(file)).isDirectory()) file = join(file, "index.html");
        const body = await readFile(file);
        const served = "/" + file.slice(publicDir.length + 1).split(sep).join("/");
        const headerPath = served === "/index.html" && path.endsWith("/") ? path : served === "/index.html" && path === "/" ? "/" : served;
        const headers = { "content-type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream", ...lower(headersFor(rules, headerPath)) };
        // Content-Type from netlify.toml wins, as on Netlify.
        res.writeHead(200, headers);
        res.end(req.method === "HEAD" ? undefined : body);
      } catch {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8", ...lower(headersFor(rules, path)) });
        res.end("not found");
      }
    });
    return new Promise((ok) => server.listen(port, "127.0.0.1", () => ok(server)));
  });
}

function lower(h) {
  return Object.fromEntries(Object.entries(h).map(([k, v]) => [k.toLowerCase(), v]));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] ?? 4173);
  await startServer(port);
  console.log(`e2e server on http://127.0.0.1:${port}`);
}
