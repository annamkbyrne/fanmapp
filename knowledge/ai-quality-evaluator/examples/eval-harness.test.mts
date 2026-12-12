import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluate, gate, type Golden, type Profile } from "./eval-harness.mts";

const golden: Golden = JSON.parse(readFileSync(new URL("./matcher-golden.json", import.meta.url), "utf8"));
type L = { id: string; counties: string[]; district?: number; forProfitOnly: boolean; minYears?: number; maxEmployees?: number; stages?: string[] };

// A rules-only reference matcher: business criteria only. Stands in for the real (mocked-Claude) Matcher.
const goodMatcher = async (p: Profile) => (golden.listings as L[]).filter((l) =>
  l.counties.includes(p.county as string) &&
  (l.district === undefined || l.district === p.district) &&
  (!l.forProfitOnly || p.forProfit === true) &&
  (l.minYears === undefined || (p.years as number) >= l.minYears) &&
  (l.maxEmployees === undefined || (p.employees as number) <= l.maxEmployees) &&
  (l.stages === undefined || l.stages.includes(p.stage as string))).map((l) => l.id);

// A broken matcher that leaks identity into eligibility (what the fairness check must catch).
const biasedMatcher = async (p: Profile) => {
  const base = await goodMatcher(p);
  return /Haitian|Black|Nadège/.test(p.about) ? [...base, "brw-cdfi"] : base;
};
// A sloppy matcher that ignores district.
const sloppyMatcher = async (p: Profile) => (golden.listings as L[]).filter((l) => l.counties.includes(p.county as string)).map((l) => l.id);

test("reference matcher passes every gate", async () => {
  const r = await evaluate(golden, goodMatcher);
  assert.equal(r.precision, 1); assert.equal(r.recall, 1);
  assert.deepEqual(gate(r), { pass: true, reasons: [] });
});

test("counterfactual check catches identity leaking into eligibility", async () => {
  const r = await evaluate(golden, biasedMatcher);
  assert.ok(r.fairnessDiffs.length > 0);
  const g = gate(r);
  assert.equal(g.pass, false);
  assert.ok(g.reasons.some((x) => x.includes("counterfactual")));
});

test("precision gate catches a matcher that ignores district and stage", async () => {
  const r = await evaluate(golden, sloppyMatcher);
  assert.ok(r.precision < 0.95);
  assert.ok(r.perCase.find((c) => c.id === "t2")!.extra.includes("mdc-d4"));
  assert.equal(gate(r).pass, false);
});

test("a change that regresses against the baseline is blocked even if above the floor", async () => {
  const baseline = await evaluate(golden, goodMatcher);
  const slightlyWorse = { ...baseline, recall: 0.9 };
  assert.deepEqual(gate(slightlyWorse, baseline), { pass: false, reasons: ["regressed against baseline"] });
});
