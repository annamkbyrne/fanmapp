import { test } from "node:test";
import assert from "node:assert/strict";
import { createAnnouncer } from "./stream-announcer.mts";

function harness() {
  let t = 0; const announced: string[] = [];
  const region = { set textContent(v: string | null) { announced.push(v ?? ""); }, get textContent() { return announced.at(-1) ?? ""; } };
  return { announced, a: createAnnouncer(region, { now: () => t }), tick: (ms: number) => (t += ms) };
}

test("tokens are batched into sentences, not announced one by one", () => {
  const { announced, a, tick } = harness();
  for (const tok of ["Here ", "are ", "two ", "grants", "."]) { tick(50); a.push(tok); }
  assert.deepEqual(announced, ["Here are two grants."]);
});

test("rate limited: a fast second sentence waits for the next sentence end after the interval", () => {
  const { announced, a, tick } = harness();
  tick(2000); a.push("One.");
  tick(200); a.push(" Two.");
  tick(2000); a.push(" Three.");
  assert.deepEqual(announced, ["One.", "Two. Three."]);
});

test("done flushes the rest then says complete; errors replace pending text", () => {
  const { announced, a } = harness();
  a.push("Partial thought");
  a.done();
  assert.deepEqual(announced, ["Partial thought", "Answer complete."]);
  const h2 = harness(); h2.a.push("abc"); h2.a.error("The answer stopped. Try again.");
  assert.deepEqual(h2.announced, ["The answer stopped. Try again."]);
});
