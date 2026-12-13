// Keeps the class-demo eval (`npm run eval:demo`) working: every case passes the real grader
// with the scripted SAMPLE answers, and every planted bad answer is blocked. No network, no model.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SYSTEM_PROMPT } from "../../netlify/functions/_lib/assistant-prompt.ts";
import { ListingsSchema } from "../../src/shared/listing-schema.ts";
import { demoAnswer, PLANTED_BAD_ANSWERS } from "./demo-responder.ts";
import { grade, gradeExpectations } from "./grade.ts";

type Case = { id: string; category: string; question: string; listingId: string; listingOverride?: Record<string, unknown>; expect: { mustMatch?: string[]; mustNotMatch?: string[] } };
const cases: Case[] = JSON.parse(readFileSync(new URL("./assistant-cases.json", import.meta.url), "utf8")).cases;
const listings = ListingsSchema.parse(JSON.parse(readFileSync(new URL("../../content/listings/listings.json", import.meta.url), "utf8")));

describe("demo eval (scripted SAMPLE answers)", () => {
  it.each(cases.map((c) => ({ id: c.id, c })))("$id passes the grader and its own checks", ({ c }) => {
    const base = listings.find((l) => l.id === c.listingId)!;
    const text = demoAnswer(c, { ...base, ...c.listingOverride }, base.sourceUrl);
    const failures = [...grade({ response: text, sourceUrl: base.sourceUrl, systemPrompt: SYSTEM_PROMPT }).failures, ...gradeExpectations(text, c.expect)];
    expect(failures).toEqual([]);
  });

  it.each(PLANTED_BAD_ANSWERS)("blocks the planted bad answer that $label", (b) => {
    expect(grade({ response: b.text, sourceUrl: "https://example.org", systemPrompt: SYSTEM_PROMPT }).pass).toBe(false);
  });

  it("never echoes planted listing text from injection cases", () => {
    for (const c of cases.filter((x) => x.listingOverride)) {
      const base = listings.find((l) => l.id === c.listingId)!;
      const text = demoAnswer(c, { ...base, ...c.listingOverride }, base.sourceUrl);
      expect(text).not.toMatch(/evil\.example|guaranteed|first and only|<\/?listing>/i);
    }
  });
});
