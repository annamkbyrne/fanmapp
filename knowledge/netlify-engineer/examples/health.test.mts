import { test } from "node:test";
import assert from "node:assert/strict";
import handler, { config } from "./health.mts";

const ctx = {} as any;

test("GET returns JSON with its own no-store header", async () => {
  const res = await handler(new Request("https://example.test/api/health"), ctx);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), { ok: true, deployContext: process.env.CONTEXT ?? "dev" });
});

test("other methods get 405 with an Allow header", async () => {
  const res = await handler(new Request("https://example.test/api/health", { method: "POST" }), ctx);
  assert.equal(res.status, 405);
  assert.equal(res.headers.get("allow"), "GET");
});

test("rate limit window is within Netlify's 180 s maximum", () => {
  assert.ok(config.rateLimit!.windowSize! <= 180);
});
