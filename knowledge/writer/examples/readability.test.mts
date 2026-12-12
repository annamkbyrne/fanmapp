import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fkGrade, syllables } from "./readability.mts";

test("syllable heuristic on common words", () => {
  for (const [w, n] of [["grant", 1], ["money", 2], ["business", 3], ["apply", 2], ["application", 4]] as const) {
    assert.equal(syllables(w), n, w);
  }
});

test("plain copy lands at grade 6-8 or below; bureaucratic copy is far above", () => {
  const plain = "Save grants here. We will remind you before each deadline. Applying is free. Never pay to apply.";
  const dense = "Applicants who were federal employees at the time that the injury was sustained should have filed a compensation request at that time. Failure to do so could have an effect on the degree to which the applicant can be covered under this part.";
  assert.ok(fkGrade(plain) <= 8, `plain = ${fkGrade(plain)}`);
  assert.ok(fkGrade(dense) >= 10, `dense = ${fkGrade(dense)}`);
});

test("limit of the formula: FK can't see passive voice (digital.gov example)", () => {
  const active = "You must include the following information in your application.";
  const passive = "The following information must be included in the application for it to be considered complete.";
  // Both score 11.5: the grade formula measures length, not voice. The active version is 40% shorter,
  // which is the real win, so fix voice by reading, not by score.
  assert.equal(fkGrade(active), fkGrade(passive));
  assert.ok(active.split(" ").length < passive.split(" ").length * 0.65);
});

test("our microcopy examples stay at grade 8 or below", () => {
  const md = readFileSync(new URL("./microcopy.md", import.meta.url), "utf8");
  const quoted = [...md.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]).filter((s) => s.split(" ").length > 3);
  for (const line of quoted) assert.ok(fkGrade(line.endsWith(".") ? line : line + ".") <= 8, `${line}: ${fkGrade(line)}`);
});
