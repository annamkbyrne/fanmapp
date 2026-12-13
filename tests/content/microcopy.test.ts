import { describe, expect, it } from "vitest";
import { bannedHits, readJson } from "../helpers/content.ts";

// Key names follow docs/v1-flows.md section 14 (the authority).
const mc = readJson<Record<string, unknown>>("content/microcopy.json");
const entries = Object.entries(mc);

const ALLOWED_PLACEHOLDERS = new Set(["count", "days", "current", "total", "n", "name", "title", "amount", "date", "stage", "position"]);
const PLURAL_CATEGORIES = new Set(["zero", "one", "two", "few", "many", "other"]);

/** Index of the "}" that closes the "{" at `open`, or -1. */
function closeOf(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === "{") depth++;
    else if (s[i] === "}" && --depth === 0) return i;
  }
  return -1;
}

/**
 * Parses a message and returns a list of problems (empty when valid).
 * Supports {name} and ICU {count, plural, one {...} other {...}} with "#" inside branches.
 */
export function checkMessage(s: string, inPlural = false): string[] {
  const problems: string[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i]!;
    if (ch === "}") { problems.push(`stray "}" at ${i}`); i++; continue; }
    if (ch === "#" && !inPlural) { problems.push(`"#" outside a plural branch`); i++; continue; }
    if (ch !== "{") { i++; continue; }
    const end = closeOf(s, i);
    if (end < 0) { problems.push(`unclosed "{" at ${i}`); break; }
    const body = s.slice(i + 1, end).trim();
    const plural = /^(\w+)\s*,\s*plural\s*,([\s\S]*)$/.exec(body);
    if (plural) {
      if (!ALLOWED_PLACEHOLDERS.has(plural[1]!)) problems.push(`plural on unknown placeholder {${plural[1]}}`);
      let rest = plural[2]!.trim();
      const cats: string[] = [];
      while (rest.length) {
        const m = /^(=\d+|\w+)\s*\{/.exec(rest);
        if (!m) { problems.push(`bad plural branch near "${rest.slice(0, 20)}"`); break; }
        const open = m[0].length - 1;
        const close = closeOf(rest, open);
        if (close < 0) { problems.push("unclosed plural branch"); break; }
        const cat = m[1]!;
        if (!cat.startsWith("=") && !PLURAL_CATEGORIES.has(cat)) problems.push(`unknown plural category ${cat}`);
        cats.push(cat);
        problems.push(...checkMessage(rest.slice(open + 1, close), true));
        rest = rest.slice(close + 1).trim();
      }
      if (!cats.includes("other")) problems.push(`plural is missing the required "other" branch`);
    } else if (!/^\w+$/.test(body) || !ALLOWED_PLACEHOLDERS.has(body)) {
      problems.push(`unknown placeholder {${body}}`);
    }
    i = end + 1;
  }
  return problems;
}

describe("message parser (self-check)", () => {
  it("accepts plain, simple and plural messages", () => {
    expect(checkMessage("Hello")).toEqual([]);
    expect(checkMessage("Step {current} of {total}")).toEqual([]);
    expect(checkMessage("{count, plural, one {# listing} other {# listings}}")).toEqual([]);
  });
  it("rejects unknown names, a missing other branch, stray braces and a loose #", () => {
    expect(checkMessage("Hi {user}")).not.toEqual([]);
    expect(checkMessage("{count, plural, one {# x}}")).not.toEqual([]);
    expect(checkMessage("{count, plural, one {{bad} x} other {# y}}")).not.toEqual([]);
    expect(checkMessage("oops }")).not.toEqual([]);
    expect(checkMessage("oops {n")).not.toEqual([]);
    expect(checkMessage("Item # 3")).not.toEqual([]);
  });
});

describe("microcopy.json", () => {
  it("is a flat map of strings", () => {
    expect(Array.isArray(mc)).toBe(false);
    expect(entries.length).toBeGreaterThan(0);
    for (const [k, v] of entries) expect(typeof v, k).toBe("string");
  });

  it("has no empty or whitespace-only strings", () => {
    for (const [k, v] of entries) expect((v as string).trim().length, k).toBeGreaterThan(0);
  });

  it("uses only allowed placeholders, with valid ICU plurals", () => {
    for (const [k, v] of entries) expect(checkMessage(v as string), k).toEqual([]);
  });

  it("has the trust keys with exact text", () => {
    expect(mc["listing.unverified"]).toBe("Not yet verified by Fanm staff.");
    expect(mc["privacy.savedOnPhone"]).toBe("Saved on this phone, not on our servers");
    expect(mc["listing.fee.none"]).toBe("None listed. Ask the program.");
    expect(mc["listing.deadline.rolling"]).toBe("No deadline listed");
    expect(mc["assistant.title"]).toMatch(/\bAI\b/);
    expect(mc["fit.eligible"]).toBe("Looks like a fit");
    expect(mc["fit.check"]).toBe("Check the details");
    expect(mc["me.data.delete"]).toBe("Delete my data on this phone");
  });

  it.each([
    "assistant.disclaimer",
    "assistant.staticNote",
    "learn.guide.disclaimer",
    "assistant.error.busy",
    "assistant.error.unavailable",
    "assistant.error.declined",
    "assistant.error.rateLimited",
    "assistant.error.notConfigured",
    "assistant.error.badRequest",
    "assistant.error.unknownListing",
    "assistant.limit.title",
    "assistant.limit.body",
  ])("has a non-empty string for %s", (key) => {
    expect(typeof mc[key], key).toBe("string");
    expect((mc[key] as string).trim().length, key).toBeGreaterThan(0);
  });

  it("limit copy never mentions pay, payment, upgrade or price", () => {
    const limit = entries.filter(([k]) => k.startsWith("assistant.limit."));
    expect(limit.length).toBeGreaterThanOrEqual(2);
    for (const [k, v] of limit) expect(v as string, k).not.toMatch(/\bpa(?:y|ys|ying|id|yment|yments)\b|\bupgrad\w*|\bpric\w*/i);
  });

  it("has no banned claim words ", () => {
    for (const [k, v] of entries) expect(bannedHits(v as string), k).toEqual([]);
  });

  it("never promises funding", () => {
    for (const [k, v] of entries) expect(v as string, k).not.toMatch(/\byou(?:'ll| will) (?:get|receive|win)\b|\bapproved\b/i);
  });
});
