// Agent Console path rules (docs/04-agent-console.md §3, CLAUDE.md DENY list).
// An agent may only PROPOSE changes under the ALLOW roots, and never to anything on the DENY list.
// The server re-checks every path on Approve; the browser's view of the checks is advisory only.

export const ALLOW_ROOTS = ["content/", "public/", "src/", "docs/"] as const;

/** Checked (on the lowercased path) before ALLOW, so a DENY match always wins. Every rule is lowercase. */
const under = (p: string, dir: string) => p === dir || p.startsWith(`${dir}/`);
const DENY: { test: (p: string) => boolean; why: string }[] = [
  { test: (p) => under(p, ".claude"), why: "agent and skill files change only through a reviewed pull request" },
  { test: (p) => under(p, ".github"), why: "CI settings are off limits" },
  { test: (p) => under(p, "netlify"), why: "server functions are off limits" },
  { test: (p) => p === "netlify.toml" || p === "public/_headers" || p === "public/_redirects", why: "platform settings are off limits" },
  { test: (p) => under(p, "scripts"), why: "build scripts are off limits" },
  { test: (p) => /(^|\/)(package\.json|package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml)$/.test(p), why: "package and lock files are off limits" },
  { test: (p) => p === "public/sw.js", why: "the service worker is off limits" },
  { test: (p) => under(p, "public/console") || under(p, "src/console"), why: "the console can't change itself" },
  { test: (p) => /(^|\/)\.env/.test(p), why: "environment files are off limits" },
  { test: (p) => /\.(pem|key)$/.test(p), why: "key files are off limits" },
];

export type PathCheck = { path: string; ok: boolean; reason: string };

/** Plain repo paths only: ASCII letters, digits and . _ @ + - in "/"-separated segments. No trimming. */
const SAFE_PATH = /^[A-Za-z0-9._@+-]+(?:\/[A-Za-z0-9._@+-]+)*$/;

/** Checks one proposed path exactly as sent. Anything odd (spaces, %, unicode, absolute, ".", "..") is refused. */
export function checkPath(path: string): PathCheck {
  if (typeof path !== "string" || path === "" || path.length > 200) return { path: String(path), ok: false, reason: "The path is empty or too long." };
  if (!SAFE_PATH.test(path) || path.split("/").some((seg) => seg === "." || seg === "..")) {
    return { path, ok: false, reason: "The path isn't a plain repo path." };
  }
  const lower = path.toLowerCase();
  const denied = DENY.find((d) => d.test(lower));
  if (denied) return { path, ok: false, reason: `Blocked: ${denied.why}.` };
  if (!ALLOW_ROOTS.some((r) => path.startsWith(r))) {
    return { path, ok: false, reason: `Blocked: agents may only propose changes under ${ALLOW_ROOTS.join(", ")}.` };
  }
  return { path, ok: true, reason: "Allowed." };
}
