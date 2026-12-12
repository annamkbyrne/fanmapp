import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { lintFeature, parse } from "./validate-features.mts";

const dir = new URL("./features/", import.meta.url);

test("both example features parse and pass every lint rule", () => {
  const files = readdirSync(dir).filter((f) => f.endsWith(".feature"));
  assert.equal(files.length, 2);
  for (const f of files) assert.deepEqual(lintFeature(f, readFileSync(new URL(f, dir), "utf8")), [], f);
});

test("scenario outline expands to one pickle-able scenario per Examples row", () => {
  const doc = parse(readFileSync(new URL("funding-assistant-quota.feature", dir), "utf8"));
  const rule = doc.feature!.children.find((c) => c.rule?.name.startsWith("Answers never"))!.rule!;
  const outline = rule.children[0].scenario!;
  assert.equal(outline.examples[0].tableBody.length, 2);
});

test("lint catches DB-peeking Thens, interaction in Givens, missing PRD refs and syntax errors", () => {
  const bad = `Feature: Bad
  No reference here.
  Scenario: Peeks
    Given Ana taps Save
    When she waits
    Then a row exists in the shortlist table
`;
  const rules = lintFeature("bad.feature", bad).map((p) => p.rule).sort();
  assert.deepEqual(rules, ["given-no-interaction", "observable-then", "prd-ref"]);
  assert.equal(lintFeature("broken.feature", "Feature: x\n  Scenario Outline: y\n    Given <a>\n    Examples:\n      | a |\n      | 1 | 2 |\n") /* inconsistent cell count */[0].rule, "syntax");
});
