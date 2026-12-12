import { test } from "node:test";
import assert from "node:assert/strict";
import { createJob, acquireLease, memoryStore } from "./blobs-lease.mts";

test("onlyIfNew makes enqueue idempotent", async () => {
  const s = memoryStore();
  assert.equal(await createJob(s, "j1"), true);
  assert.equal(await createJob(s, "j1"), false);
});

test("exactly one of ten racing workers gets the lease", async () => {
  const s = memoryStore(); await createJob(s, "j1");
  const wins = await Promise.all(Array.from({ length: 10 }, (_, i) => acquireLease(s, "j1", `w${i}`, 1000)));
  assert.equal(wins.filter(Boolean).length, 1);
});

test("an expired lease can be taken over; a live one can't", async () => {
  const s = memoryStore(); await createJob(s, "j1");
  assert.equal(await acquireLease(s, "j1", "w1", 0, 60_000), true);
  assert.equal(await acquireLease(s, "j1", "w2", 30_000), false);
  assert.equal(await acquireLease(s, "j1", "w2", 61_000), true);
});
