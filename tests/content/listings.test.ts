import { describe, expect, it } from "vitest";
import { bannedHits, FIXED_TODAY, readJson } from "../helpers/content.ts";

type L = {
  id: string; name: string; summary: string; amount: { text: string };
  verified: boolean; lastCheckedAt: string; sourceUrl: string; applicationFee: number;
};
const listings = readJson<L[]>("content/listings/listings.json");

const MAX_AGE_DAYS = 120;
/** Whole days between two YYYY-MM-DD dates, computed in UTC. `today` is always passed in. */
function ageInDays(checked: string, today: string): number {
  return Math.round((Date.parse(today + "T00:00:00Z") - Date.parse(checked + "T00:00:00Z")) / 86_400_000);
}

describe("shipped listings", () => {
  it("has listings", () => {
    expect(listings.length).toBeGreaterThan(0);
  });

  it("has verified: false on every listing", () => {
    for (const l of listings) expect(l.verified, l.id).toBe(false);
  });

  it(`was checked within ${MAX_AGE_DAYS} days of ${FIXED_TODAY}`, () => {
    for (const l of listings) {
      const age = ageInDays(l.lastCheckedAt, FIXED_TODAY);
      expect(age, `${l.id} lastCheckedAt ${l.lastCheckedAt}`).toBeGreaterThanOrEqual(0);
      expect(age, `${l.id} lastCheckedAt ${l.lastCheckedAt}`).toBeLessThanOrEqual(MAX_AGE_DAYS);
    }
  });

  it("uses https sourceUrl", () => {
    for (const l of listings) expect(l.sourceUrl, l.id).toMatch(/^https:\/\//);
  });

  it("has no duplicate ids", () => {
    const ids = listings.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has a zero application fee on every listing", () => {
    for (const l of listings) expect(l.applicationFee, l.id).toBe(0);
  });

  // Scope: name, summary and amount text are shown to members. `notes` is staff-facing research
  // text that quotes sources ("only", "first") and is not shown as copy, so it is not linted.
  it("has no banned claim words in names, summaries or amount text", () => {
    for (const l of listings) expect(bannedHits(`${l.name}\n${l.summary}\n${l.amount.text}`), l.id).toEqual([]);
  });
});
