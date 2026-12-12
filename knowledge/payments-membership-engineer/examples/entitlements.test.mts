import { test } from "node:test";
import assert from "node:assert/strict";
import { can, claimFoundingSeat, effectiveTier, FOUNDING_CAP, type Member } from "./entitlements.mts";

const base: Member = { tier: "free", status: "none", readinessScore: 0, assistantUsedThisMonth: 0 };

test("Free gets exactly 3 assistant questions a month", () => {
  assert.equal(can({ ...base, assistantUsedThisMonth: 2 }, "assistant.ask").allow, true);
  const d = can({ ...base, assistantUsedThisMonth: 3 }, "assistant.ask");
  assert.deepEqual(d.allow ? null : d.reason, "quota");
});

test("Member is unlimited while active", () => {
  assert.equal(can({ ...base, tier: "member", status: "active", assistantUsedThisMonth: 500 }, "assistant.ask").allow, true);
});

test("past_due keeps access for the grace period, then falls back to free", () => {
  const now = new Date("2026-12-12T00:00:00Z");
  const m: Member = { ...base, tier: "member", status: "past_due", assistantUsedThisMonth: 10, pastDueSince: new Date("2026-12-10T00:00:00Z") };
  assert.equal(effectiveTier(m, now), "member");
  const later = new Date("2026-12-20T00:00:00Z");
  assert.equal(effectiveTier(m, later), "free");
  const d = can(m, "assistant.ask", later);
  assert.equal(!d.allow && d.reason, "payment");
});

test("grant writing gate is readiness >= 50, for every tier", () => {
  for (const tier of ["free", "member", "founding"] as const) {
    assert.equal(can({ ...base, tier, status: "active", readinessScore: 49 }, "grantWriting.buy").allow, false);
    assert.equal(can({ ...base, tier, status: "active", readinessScore: 50 }, "grantWriting.buy").allow, true);
  }
});

test("Founding seats never exceed 100, even with concurrent claims", async () => {
  let taken = 0;
  // In-memory stand-in for an atomic UPDATE … WHERE taken < cap. JS is single-threaded, so this is atomic here.
  const store = { async incrementIfBelow(cap: number) { await Promise.resolve(); if (taken >= cap) return null; return ++taken; } };
  const results = await Promise.all(Array.from({ length: 130 }, () => claimFoundingSeat(store)));
  assert.equal(results.filter((r) => r.ok).length, FOUNDING_CAP);
  assert.equal(taken, 100);
  assert.ok(results.filter((r) => !r.ok).every((r) => !r.ok && r.offer === "member"));
});
