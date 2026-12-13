import { describe, expect, it } from "vitest";
import { daysUntil, isoDateLocal, match } from "../../src/shared/matcher.ts";
import type { Listing, MatchResult, Profile } from "../../src/shared/types.ts";
import {
  DEVICE_ID_KEY,
  INSTALL_DISMISSED_AT_KEY,
  PROFILE_KEY,
  SHORTLIST_KEY,
  STORAGE_KEYS,
} from "../../src/shared/types.ts";
import { ListingsSchema } from "../../src/shared/listing-schema.ts";
import listingsJson from "../../content/listings/listings.json" with { type: "json" };

// SAMPLE test listings only. Not real opportunities.
function listing(over: Partial<Listing> = {}): Listing {
  return {
    id: "sample-grant",
    name: "Sample Grant",
    provider: "Sample Provider",
    kind: "grant",
    summary: "A sample listing used only in tests.",
    amount: { text: "Sample amount" },
    counties: ["miami-dade", "broward", "palm-beach"],
    stages: ["idea", "started", "growing"],
    forProfitOnly: false,
    deadline: "rolling",
    applicationFee: 0,
    sourceUrl: "https://example.org/sample",
    lastCheckedAt: "2026-12-01",
    verified: false,
    needs: ["money"],
    ...over,
  };
}

function profile(over: Partial<Profile> = {}): Profile {
  return { county: "broward", stage: "started", forProfit: true, needs: ["money"], ...over };
}

const TODAY = "2026-12-13";
const ids = (r: MatchResult[]) => r.map((m) => m.listing.id);

describe("storage keys", () => {
  it("match the v1 contract", () => {
    expect(PROFILE_KEY).toBe("fanm.profile.v1");
    expect(SHORTLIST_KEY).toBe("fanm.shortlist.v1");
    expect(DEVICE_ID_KEY).toBe("fanm.deviceId.v1");
    expect(INSTALL_DISMISSED_AT_KEY).toBe("fanm.installDismissedAt.v1");
    expect(Object.values(STORAGE_KEYS).sort()).toEqual(
      ["fanm.deviceId.v1", "fanm.installDismissedAt.v1", "fanm.profile.v1", "fanm.scorecard.v1", "fanm.shortlist.v1", "fanm.village.v1"],
    );
  });
});

describe("daysUntil", () => {
  it("returns null for rolling", () => {
    expect(daysUntil("rolling", TODAY)).toBeNull();
  });
  it("is 0 on the deadline day, negative after", () => {
    expect(daysUntil(TODAY, TODAY)).toBe(0);
    expect(daysUntil("2026-12-12", TODAY)).toBe(-1);
    expect(daysUntil("2027-01-12", TODAY)).toBe(30);
  });
  it("handles leap days", () => {
    expect(daysUntil("2028-03-01", "2028-02-28")).toBe(2);
    expect(daysUntil("2028-02-29", "2028-02-29")).toBe(0);
    expect(daysUntil("2027-03-01", "2027-02-28")).toBe(1);
  });
  it("throws on dates that aren't real", () => {
    expect(() => daysUntil("2027-02-29", TODAY)).toThrow(RangeError);
    expect(() => daysUntil("2026-12-13T00:00:00Z", TODAY)).toThrow(RangeError);
    expect(() => daysUntil("2026-12-31", "soon")).toThrow(RangeError);
  });
});

describe("isoDateLocal", () => {
  it("formats the local calendar date", () => {
    expect(isoDateLocal(new Date(2028, 1, 29, 23, 30))).toBe("2028-02-29");
    expect(isoDateLocal(new Date(2027, 0, 5, 0, 1))).toBe("2027-01-05");
  });
});

describe("match: exclusions", () => {
  it("returns [] for an empty listing array", () => {
    expect(match(profile(), [], TODAY)).toEqual([]);
  });

  it("throws on an invalid today", () => {
    expect(() => match(profile(), [listing()], "2026-13-01")).toThrow(RangeError);
  });

  it("excludes a passed deadline but keeps a deadline of today", () => {
    const r = match(
      profile(),
      [listing({ id: "past", deadline: "2026-12-12" }), listing({ id: "today", deadline: TODAY })],
      TODAY,
    );
    expect(ids(r)).toEqual(["today"]);
    expect(r[0].reasons).toContain("Deadline is today");
  });

  it("keeps a leap-day deadline on the leap day and drops it the day after", () => {
    const l = [listing({ id: "leap", deadline: "2028-02-29" })];
    expect(ids(match(profile(), l, "2028-02-29"))).toEqual(["leap"]);
    expect(ids(match(profile(), l, "2028-03-01"))).toEqual([]);
    expect(match(profile(), l, "2028-02-28")[0].reasons).toContain("Deadline is tomorrow");
  });

  it("never expires a rolling listing", () => {
    const r = match(profile(), [listing({ deadline: "rolling" })], "2099-12-31");
    expect(r).toHaveLength(1);
    expect(r[0].fit).toBe("eligible");
    expect(r[0].reasons).toContain("No deadline listed. Check the official page");
  });

  it("excludes a listing with an invalid deadline", () => {
    expect(match(profile(), [listing({ deadline: "someday" })], TODAY)).toEqual([]);
  });

  it("excludes any application fee", () => {
    // The schema types the fee as 0; the matcher still defends against bad data.
    const fee = (n: number) => listing({ applicationFee: n as unknown as Listing["applicationFee"] });
    expect(match(profile(), [fee(25)], TODAY)).toEqual([]);
    expect(match(profile(), [fee(0.01)], TODAY)).toEqual([]);
    expect(match(profile(), [fee(Number.NaN)], TODAY)).toEqual([]);
    expect(match(profile(), [fee(0)], TODAY)[0].reasons).toContain("No application fee listed");
  });

  it("excludes a county mismatch", () => {
    const l = [listing({ id: "pb", counties: ["palm-beach"] }), listing({ id: "bw", counties: ["broward"] })];
    const r = match(profile({ county: "broward" }), l, TODAY);
    expect(ids(r)).toEqual(["bw"]);
    expect(r[0].reasons).toContain("Open to Broward businesses");
  });

  it("excludes forProfitOnly listings for a nonprofit, keeps them for a for-profit", () => {
    const l = [listing({ id: "fp", forProfitOnly: true }), listing({ id: "any", forProfitOnly: false })];
    expect(ids(match(profile({ forProfit: false }), l, TODAY))).toEqual(["any"]);
    const r = match(profile({ forProfit: true }), l, TODAY);
    expect(ids(r).sort()).toEqual(["any", "fp"]);
    expect(r.find((m) => m.listing.id === "fp")!.reasons).toContain("For for-profit businesses, like yours");
  });

  it("excludes a stage mismatch", () => {
    const l = [listing({ id: "grow", stages: ["growing"] }), listing({ id: "idea", stages: ["idea"] })];
    const r = match(profile({ stage: "idea" }), l, TODAY);
    expect(ids(r)).toEqual(["idea"]);
    expect(r[0].reasons).toContain("Open to businesses at the idea stage");
  });

  it("excludes when years in business is known and below the minimum", () => {
    const l = [listing({ minYearsInBusiness: 2 })];
    expect(match(profile({ yearsInBusiness: 1 }), l, TODAY)).toEqual([]);
    const r = match(profile({ yearsInBusiness: 2 }), l, TODAY);
    expect(r[0].fit).toBe("eligible");
    expect(r[0].reasons).toContain("You have the 2+ years in business it asks for");
  });

  it("excludes when employees is known and above the maximum", () => {
    const l = [listing({ maxEmployees: 10 })];
    expect(match(profile({ employees: 11 }), l, TODAY)).toEqual([]);
    const r = match(profile({ employees: 10 }), l, TODAY);
    expect(r[0].fit).toBe("eligible");
    expect(r[0].reasons).toContain("Fits the limit of 10 employees or fewer");
    expect(match(profile({ employees: 0 }), [listing({ maxEmployees: 1 })], TODAY)[0].reasons).toContain(
      "Fits the limit of 1 employee or fewer",
    );
  });
});

describe("match: districts", () => {
  const md = (over: Partial<Listing> = {}) => listing({ counties: ["miami-dade"], districts: [3, 1, 2], ...over });

  it("is eligible when her district is in the list", () => {
    const r = match(profile({ county: "miami-dade", district: 2 }), [md()], TODAY);
    expect(r[0].fit).toBe("eligible");
    expect(r[0].reasons).toContain("Open to your Miami-Dade district (District 2)");
  });

  it("excludes when her district is given and not in the list", () => {
    expect(match(profile({ county: "miami-dade", district: 9 }), [md()], TODAY)).toEqual([]);
  });

  it("gives check, not exclusion, when she hasn't given a district", () => {
    const r = match(profile({ county: "miami-dade" }), [md()], TODAY);
    expect(r).toHaveLength(1);
    expect(r[0].fit).toBe("check");
    expect(r[0].reasons[0]).toBe("Check: only for Miami-Dade Districts 1, 2 and 3");
    const one = match(profile({ county: "miami-dade" }), [md({ districts: [5] })], TODAY);
    expect(one[0].reasons[0]).toBe("Check: only for Miami-Dade District 5");
  });

  it("ignores her district for listings without districts", () => {
    const r = match(profile({ county: "miami-dade", district: 9 }), [listing()], TODAY);
    expect(r[0].fit).toBe("eligible");
  });

  it("non-Miami-Dade profile: Miami-Dade-only listings are excluded, a stray district is ignored", () => {
    const l = [md({ id: "md" }), listing({ id: "all" }), listing({ id: "pb", counties: ["palm-beach"] })];
    const r = match(profile({ county: "palm-beach" }), l, TODAY);
    expect(ids(r).sort()).toEqual(["all", "pb"]);
    const stray = match(profile({ county: "palm-beach", district: 4 }), l, TODAY);
    expect(stray).toEqual(r);
    expect(stray.every((m) => m.fit === "eligible")).toBe(true);
    expect(r[0].reasons).toContain("Open to Palm Beach businesses");
  });
});

describe("match: unanswered criteria give check", () => {
  it("minYearsInBusiness with no years given", () => {
    const r = match(profile(), [listing({ minYearsInBusiness: 2 })], TODAY);
    expect(r[0].fit).toBe("check");
    expect(r[0].reasons[0]).toBe("Check: needs 2+ years in business");
    expect(match(profile(), [listing({ minYearsInBusiness: 1 })], TODAY)[0].reasons[0]).toBe(
      "Check: needs 1+ year in business",
    );
  });

  it("minYearsInBusiness of 0 is no limit", () => {
    expect(match(profile(), [listing({ minYearsInBusiness: 0 })], TODAY)[0].fit).toBe("eligible");
  });

  it("maxEmployees with no employees given", () => {
    const r = match(profile(), [listing({ maxEmployees: 50 })], TODAY);
    expect(r[0].fit).toBe("check");
    expect(r[0].reasons[0]).toBe("Check: for businesses with 50 employees or fewer");
  });

  it("treats a non-finite or negative answer as unanswered", () => {
    const l = [listing({ minYearsInBusiness: 2, maxEmployees: 5 })];
    for (const bad of [Number.NaN, -1, Number.POSITIVE_INFINITY]) {
      const r = match(profile({ yearsInBusiness: bad, employees: bad }), l, TODAY);
      expect(r[0].fit).toBe("check");
      expect(r[0].reasons.filter((s) => s.startsWith("Check:"))).toHaveLength(2);
    }
  });

  it("lists every Check reason before other reasons", () => {
    const r = match(
      profile({ county: "miami-dade" }),
      [listing({ counties: ["miami-dade"], districts: [1], minYearsInBusiness: 3, maxEmployees: 20 })],
      TODAY,
    );
    const firstNonCheck = r[0].reasons.findIndex((s) => !s.startsWith("Check:"));
    expect(firstNonCheck).toBe(3);
  });
});

describe("match: reasons are plain and make no promises", () => {
  it("never promises money or uses banned claims", () => {
    const l = [
      listing({ id: "a", minYearsInBusiness: 2, maxEmployees: 9, deadline: "2027-01-01", needs: ["money", "skills"] }),
      listing({ id: "b", counties: ["miami-dade"], districts: [4, 7] }),
      listing({ id: "c", forProfitOnly: true, deadline: TODAY }),
    ];
    const profiles: Profile[] = [
      profile({ county: "miami-dade", needs: ["money", "skills"] }),
      profile({ county: "miami-dade", district: 4, yearsInBusiness: 5, employees: 2 }),
    ];
    for (const p of profiles) {
      for (const m of match(p, l, TODAY)) {
        expect(m.reasons.length).toBeGreaterThan(0);
        for (const reason of m.reasons) {
          expect(reason.length).toBeLessThanOrEqual(60);
          expect(reason).not.toMatch(/guarantee|you will (get|win|receive)|you qualify|first|only one|approved|race|black|women/i);
        }
      }
    }
  });

  it("mentions shared needs", () => {
    const r = match(profile({ needs: ["skills", "money"] }), [listing({ needs: ["money", "people", "skills"] })], TODAY);
    expect(r[0].reasons).toContain("Can help with what you need: money and skills");
  });
});

describe("match: sort order", () => {
  it("eligible before check, then needs overlap, then soonest deadline, then name", () => {
    const l = [
      listing({ id: "check-overlap", name: "A Check", maxEmployees: 5, needs: ["money"] }),
      listing({ id: "elig-nooverlap-soon", name: "B", needs: ["people"], deadline: "2026-12-14" }),
      listing({ id: "elig-overlap-rolling", name: "C", needs: ["money"] }),
      listing({ id: "elig-overlap-later", name: "D", needs: ["money"], deadline: "2027-03-01" }),
      listing({ id: "elig-overlap-soon-z", name: "Zeta", needs: ["money"], deadline: "2027-01-01" }),
      listing({ id: "elig-overlap-soon-a", name: "alpha", needs: ["money"], deadline: "2027-01-01" }),
      listing({ id: "check-nooverlap", name: "0 Check", maxEmployees: 5, needs: ["skills"] }),
    ];
    expect(ids(match(profile({ needs: ["money"] }), l, TODAY))).toEqual([
      "elig-overlap-soon-a",
      "elig-overlap-soon-z",
      "elig-overlap-later",
      "elig-overlap-rolling",
      "elig-nooverlap-soon",
      "check-overlap",
      "check-nooverlap",
    ]);
  });

  it("is stable: input order never changes the output, and inputs aren't mutated", () => {
    const l = [
      listing({ id: "x1", name: "Same" }),
      listing({ id: "x2", name: "Same" }),
      listing({ id: "x3", name: "same" }),
      listing({ id: "y", name: "Other", deadline: "2027-02-01" }),
      listing({ id: "z", name: "Check me", minYearsInBusiness: 1 }),
    ];
    const p = profile();
    const snapshot = JSON.stringify({ l, p });
    const expected = ids(match(p, l, TODAY));
    expect(expected).toEqual(["y", "x1", "x2", "x3", "z"]);
    let seed = 7;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let i = 0; i < 50; i++) {
      const shuffled = [...l].sort(() => rand() - 0.5);
      expect(ids(match(p, shuffled, TODAY))).toEqual(expected);
    }
    expect(JSON.stringify({ l, p })).toBe(snapshot);
  });
});

describe("match: business criteria only (no identity fields)", () => {
  it("Profile type rejects identity fields", () => {
    // @ts-expect-error Profile has no identity or demographic fields.
    const p: Profile = { county: "broward", stage: "idea", forProfit: true, needs: [], race: "any" };
    expect(p.county).toBe("broward");
  });

  it("property: extra identity fields never change the result", () => {
    let seed = 42;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];
    const counties = ["miami-dade", "broward", "palm-beach"] as const;
    const stages = ["idea", "started", "growing"] as const;
    const needs = ["money", "people", "skills"] as const;
    const maybe = <T>(v: T): T | undefined => (rand() < 0.5 ? v : undefined);

    const listings: Listing[] = Array.from({ length: 30 }, (_, i) => {
      const mdOnly = rand() < 0.3;
      return listing({
        id: `sample-${i}`,
        name: `Sample ${String.fromCharCode(65 + (i % 26))}${i}`,
        counties: mdOnly ? ["miami-dade"] : [pick(counties), pick(counties)],
        districts: mdOnly && rand() < 0.6 ? [1 + Math.floor(rand() * 13)] : undefined,
        stages: [pick(stages)],
        forProfitOnly: rand() < 0.3,
        minYearsInBusiness: maybe(Math.floor(rand() * 4)),
        maxEmployees: maybe(Math.floor(rand() * 30)),
        deadline: rand() < 0.4 ? "rolling" : `2027-0${1 + Math.floor(rand() * 9)}-1${Math.floor(rand() * 9)}`,
        needs: [pick(needs)],
      });
    });

    const identity = [
      { race: "black" },
      { race: "white", ethnicity: "x", gender: "woman", age: 40 },
      { gender: "man", nationality: "y", name: "Sample Name", email: "sample@example.org" },
    ];

    for (let i = 0; i < 300; i++) {
      const county = pick(counties);
      const base: Profile = {
        county,
        district: county === "miami-dade" ? maybe(1 + Math.floor(rand() * 13)) : undefined,
        stage: pick(stages),
        forProfit: rand() < 0.7,
        needs: needs.filter(() => rand() < 0.5),
        yearsInBusiness: maybe(Math.floor(rand() * 6)),
        employees: maybe(Math.floor(rand() * 40)),
      };
      const expected = match(base, listings, TODAY);
      for (const extra of identity) {
        const withExtra = { ...base, ...extra } as unknown as Profile;
        expect(match(withExtra, listings, TODAY)).toEqual(expected);
      }
    }
  });
});

describe("match: real listings file", () => {
  it("runs over content/listings/listings.json without errors", () => {
    const listings = ListingsSchema.parse(listingsJson);
    for (const county of ["miami-dade", "broward", "palm-beach"] as const) {
      const r = match(profile({ county }), listings, TODAY);
      for (const m of r) {
        expect(m.listing.counties).toContain(county);
        expect(m.listing.applicationFee).toBe(0);
        expect(["eligible", "check"]).toContain(m.fit);
      }
    }
  });
});
