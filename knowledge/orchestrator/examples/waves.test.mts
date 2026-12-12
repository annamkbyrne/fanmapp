import { test } from "node:test";
import assert from "node:assert/strict";
import { planWaves, type Task } from "./waves.mts";

// "Add the Shortlist screen" broken into expert tasks.
const tasks: Task[] = [
  { id: "story", agent: "product-lead", deps: [], writes: ["docs/stories/shortlist.md"] },
  { id: "flow", agent: "ux-designer-apple-hig", deps: ["story"], writes: ["docs/flows/shortlist.md"], gates: ["accessibility"] },
  { id: "tokens", agent: "ui-designer-apple-liquid-glass", deps: ["story"], writes: ["src/styles/tokens.css"] },
  { id: "copy", agent: "writer", deps: ["story"], writes: ["content/microcopy/shortlist.json"], gates: ["compliance"] },
  { id: "api", agent: "api-integration-expert", deps: ["story"], writes: ["netlify/functions/shortlist.mts"], gates: ["security"] },
  { id: "screen", agent: "frontend-builder", deps: ["flow", "tokens", "copy", "api"], writes: ["src/screens/shortlist/**"] },
  { id: "badge", agent: "mobile-pwa-expert", deps: ["flow"], writes: ["src/screens/shortlist/badge.ts"] },
  { id: "tests", agent: "qa-engineer", deps: ["screen", "badge"], writes: ["tests/e2e/shortlist.spec.ts"], gates: ["qa"] },
];

test("independent experts run in the same wave", () => {
  const { waves } = planWaves(tasks);
  assert.deepEqual(waves[0].map((t) => t.id), ["story"]);
  assert.deepEqual(waves[1].map((t) => t.id).sort(), ["api", "copy", "flow", "tokens"]);
});

test("two agents never write the same file (or folder glob) in one wave", () => {
  const { waves } = planWaves(tasks);
  const w = waves.findIndex((wv) => wv.some((t) => t.id === "screen"));
  const b = waves.findIndex((wv) => wv.some((t) => t.id === "badge"));
  assert.notEqual(w, b, "badge.ts is inside src/screens/shortlist/**");
  assert.equal(waves.flat().length, tasks.length);
});

test("review gates are collected for after the build waves", () => {
  assert.deepEqual(planWaves(tasks).gateWave, ["accessibility", "compliance", "qa", "security"]);
});

test("cycles and unknown deps are refused", () => {
  assert.throws(() => planWaves([{ id: "a", agent: "x", deps: ["b"], writes: [] }, { id: "b", agent: "y", deps: ["a"], writes: [] }]), /cycle/);
  assert.throws(() => planWaves([{ id: "a", agent: "x", deps: ["zzz"], writes: [] }]), /unknown/);
});
