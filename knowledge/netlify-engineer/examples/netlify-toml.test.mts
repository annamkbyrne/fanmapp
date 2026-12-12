import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "smol-toml";

const raw = readFileSync(new URL("./netlify.toml", import.meta.url), "utf8");
const cfg = parse(raw) as any;
const headersFor = (p: string) => cfg.headers.find((h: any) => h.for === p)?.values ?? {};

test("build publishes the static site and functions live in netlify/functions", () => {
  assert.equal(cfg.build.publish, "public");
  assert.equal(cfg.functions.directory, "netlify/functions");
  assert.ok(cfg.functions.included_files.includes(".claude/agents/*.md"));
});

test("no secrets or [build.environment] in netlify.toml (functions can't read them anyway)", () => {
  assert.equal(cfg.build.environment, undefined);
  assert.doesNotMatch(raw, /(sk-ant-|ghp_|github_pat_|sk_live_|BEGIN [A-Z ]*PRIVATE KEY)/);
  assert.doesNotMatch(raw, /^\s*(ANTHROPIC_API_KEY|GITHUB_TOKEN|CONSOLE_[A-Z_]+)\s*=/m);
});

test("CSP keeps the browser talking only to our own origin", () => {
  const csp: string = headersFor("/*")["Content-Security-Policy"];
  assert.match(csp, /connect-src 'self'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|\*/);
});

test("service worker is revalidated and console pages are never cached or indexed", () => {
  assert.equal(headersFor("/sw.js")["Cache-Control"], "no-cache");
  assert.equal(headersFor("/console/*")["Cache-Control"], "no-store");
  assert.match(headersFor("/console/*")["X-Robots-Tag"], /noindex/);
});
