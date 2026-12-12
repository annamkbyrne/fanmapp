import { test } from "node:test";
import assert from "node:assert/strict";
import { strategyFor } from "./sw-strategy.mjs";

const O = "https://fanm.example";
const s = (path: string, method = "GET", origin = O) => strategyFor(origin + path, method, O);

test("console, auth, payments and all mutations are never cached", () => {
  for (const p of ["/console", "/console/agents", "/api/console/chat", "/api/auth/callback", "/api/stripe/webhook"]) assert.equal(s(p), "network-only", p);
  assert.equal(s("/api/shortlist", "POST"), "network-only");
  assert.equal(s("/anything", "GET", "https://cdn.other.example"), "network-only");
});

test("member data is network-first, guides are stale-while-revalidate, shell is cache-first", () => {
  assert.equal(s("/api/feed?county=broward"), "network-first");
  assert.equal(s("/api/matches"), "network-first");
  assert.equal(s("/guides/loan-ready"), "stale-while-revalidate");
  assert.equal(s("/assets/app.3f9c.js"), "cache-first");
  assert.equal(s("/api/unknown"), "network-only");
});
