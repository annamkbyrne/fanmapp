import { test } from "node:test";
import assert from "node:assert/strict";
import { lint, missingSampleLabel } from "./policy-lint.mts";

const rules = (t: string) => lint(t).map((f) => f.rule);

test("flags promises and guarantees", () => {
  assert.deepEqual(rules("We guarantee you'll get a grant."), ["no-guarantee"]);
  assert.deepEqual(rules("You're approved! You will receive $5,000."), ["no-promised-funding", "no-promised-funding"]); // one per sentence
});

test("allows the conditional 90-day guarantee when the condition is in the sentence", () => {
  assert.deepEqual(rules("Funding-ready in 90 days, guaranteed if you finish your checklist steps."), []);
});

test("flags first/only claims, fees, donations and SBA startup grants", () => {
  assert.deepEqual(rules("The only app for founders like you."), ["no-superlative-claim"]);
  assert.deepEqual(rules("A $35 application fee applies."), ["never-pay-to-apply"]);
  assert.deepEqual(rules("Your Fanm Fund seat is a tax-deductible donation."), ["not-tax-deductible"]);
  assert.deepEqual(rules("Get an SBA grant to start your business today."), ["sba-startup-grant"]);
});

test("flags race-based eligibility for money, allows mission language", () => {
  assert.deepEqual(rules("Applicants must be Black women to be eligible for the micro-grant."), ["race-not-criteria"]);
  assert.deepEqual(rules("FANM is built for Black women founders in South Florida."), []);
});

test("clean, honest copy passes", () => {
  const ok = "This grant is open to for-profit businesses in District 5 with one year of operation. Awards are up to $1,500. Applying is free. We can't promise an award.";
  assert.deepEqual(lint(ok), []);
});

test("sample persona must be labeled", () => {
  assert.deepEqual(missingSampleLabel("Nadi saved 3 grants this week."), ["Nadi"]);
  assert.deepEqual(missingSampleLabel("Sample story: Nadi saved 3 grants this week."), []);
});
