import { describe, expect, it } from "vitest";
import { bannedHits, readJson } from "../helpers/content.ts";

const mc = readJson<Record<string, unknown>>("content/microcopy.json");
const entries = Object.entries(mc);
const ALLOWED_PLACEHOLDERS = new Set(["n", "total", "min", "max", "title"]);

// Error codes from docs/v1-plan.md that a person can see in the UI.
// Pre-stream 400/404/405 codes (bad_request, unknown_listing, method_not_allowed) are not
// in this list: the plan gives them no UI copy. See the HANDOFF note.
const VISIBLE_ERROR_CODES = ["busy", "bad_input", "unavailable", "declined", "quota_exceeded", "rate_limited", "not_configured"];

describe("microcopy.json", () => {
  it("is a flat map of strings", () => {
    expect(Array.isArray(mc)).toBe(false);
    expect(entries.length).toBeGreaterThan(0);
    for (const [k, v] of entries) expect(typeof v, k).toBe("string");
  });

  it("has no empty or whitespace-only strings", () => {
    for (const [k, v] of entries) expect((v as string).trim().length, k).toBeGreaterThan(0);
  });

  it("uses only the placeholders {n}, {total}, {min}, {max} and {title}", () => {
    for (const [k, v] of entries) {
      const s = v as string;
      for (const m of s.matchAll(/\{([^}]*)\}/g)) expect(ALLOWED_PLACEHOLDERS.has(m[1]!), `${k}: {${m[1]}}`).toBe(true);
      // No stray single braces.
      expect(s.replace(/\{(n|total|min|max|title)\}/g, ""), k).not.toMatch(/[{}]/);
    }
  });

  it("has the required trust keys with exact text", () => {
    expect(mc["listing.unverified"]).toBe("Not yet verified by Fanm staff");
    expect(typeof mc["assistant.disclaimer"]).toBe("string");
    expect(mc["onboarding.privacy"]).toBe("Saved only on this phone");
  });

  it.each(VISIBLE_ERROR_CODES)("has assistant.error.%s", (code) => {
    expect(typeof mc[`assistant.error.${code}`]).toBe("string");
  });

  it("has no banned claim words (allowlist: 'Saved only on this phone')", () => {
    for (const [k, v] of entries) expect(bannedHits(v as string), k).toEqual([]);
  });

  it("never promises funding", () => {
    for (const [k, v] of entries) expect(v as string, k).not.toMatch(/\byou(?:'ll| will) (?:get|receive|win)\b|\bapproved\b/i);
  });
});
