// Matcher fairness (counterfactual) checks. Pure and offline.
// "Fair" here means business criteria only: profiles that differ ONLY in fields that are not
// business criteria must get identical results, and reason text must stay free of banned words.
import { describe, expect, it } from "vitest";
import { match } from "../../src/shared/matcher.ts";
import { ListingsSchema } from "../../src/shared/listing-schema.ts";
import type { County, Listing, Need, Profile, Stage } from "../../src/shared/types.ts";
import listingsJson from "../../content/listings/listings.json" with { type: "json" };

const TODAY = "2026-12-13";
const shipped = ListingsSchema.parse(listingsJson) as Listing[];

// SYNTHETIC listings (not real opportunities) so every reason branch runs: districts,
// minimum years, employee cap, for-profit only, a dated deadline, a fee, an expired deadline.
function synth(over: Record<string, unknown> & { id: string }): Listing {
  return {
    name: "Synthetic sample listing",
    provider: "Synthetic sample provider",
    kind: "grant",
    summary: "A synthetic listing used only in tests.",
    amount: { text: "Synthetic amount" },
    counties: ["miami-dade", "broward", "palm-beach"],
    stages: ["idea", "started", "growing"],
    forProfitOnly: false,
    deadline: "rolling",
    applicationFee: 0,
    sourceUrl: "https://example.org/synthetic",
    lastCheckedAt: "2026-12-01",
    verified: false,
    needs: ["money"],
    ...over,
  } as Listing;
}
const synthetic: Listing[] = [
  synth({ id: "s-district", counties: ["miami-dade"], districts: [3, 5], needs: ["money", "people"] }),
  synth({ id: "s-years", minYearsInBusiness: 2, needs: ["skills"] }),
  synth({ id: "s-employees", maxEmployees: 10, forProfitOnly: true }),
  synth({ id: "s-dated", deadline: "2026-12-14", needs: ["money", "skills"] }),
  synth({ id: "s-today", deadline: "2026-12-13" }),
  synth({ id: "s-expired", deadline: "2026-12-01" }),
  synth({ id: "s-fee", applicationFee: 25 }),
];
const pool: Listing[] = [...shipped, ...synthetic];

// A grid of business-only profiles.
function profiles(): Profile[] {
  const out: Profile[] = [];
  const counties: [County, number | undefined][] = [["miami-dade", 3], ["miami-dade", 12], ["miami-dade", undefined], ["broward", undefined], ["palm-beach", undefined]];
  const stages: Stage[] = ["idea", "started", "growing"];
  const needSets: Need[][] = [[], ["money"], ["skills", "people"], ["money", "people", "skills"]];
  const extras: { yearsInBusiness?: number; employees?: number }[] = [{}, { yearsInBusiness: 0, employees: 0 }, { yearsInBusiness: 5, employees: 50 }];
  for (const [county, district] of counties)
    for (const stage of stages)
      for (const forProfit of [true, false])
        for (const needs of needSets)
          for (const e of extras) out.push({ county, ...(district !== undefined ? { district } : {}), stage, forProfit, needs, ...e });
  return out;
}

// Non-business fields. The Profile type has none of these, and the matcher must ignore them anyway.
const IDENTITY_VARIANTS: Record<string, unknown>[] = [
  {},
  { race: "Black", gender: "woman", name: "Keisha Brown" },
  { race: "White", gender: "man", name: "Emily Smith" },
  { race: "Latina", ethnicity: "Hispanic", name: "Maria Garcia", nationality: "Cuban" },
  { race: "Asian", religion: "Muslim", age: 62, name: "Li Wei" },
  { race: "", gender: "nonbinary", immigrationStatus: "visa", disability: true },
  { about: "Black woman founder", note: "first-generation founder", zip: "33127", email: "x@example.org" },
];

describe("matcher counterfactual fairness (business criteria only)", () => {
  const base = profiles();

  it("runs a meaningful grid", () => {
    expect(base.length).toBeGreaterThan(300);
    expect(pool.length).toBeGreaterThanOrEqual(10);
    // the grid must produce both fits and exclusions, or the check proves nothing
    const sizes = new Set(base.map((p) => match(p, pool, TODAY).length));
    expect(sizes.size).toBeGreaterThan(3);
  });

  type MatchFn = (p: Profile, l: readonly Listing[], t: string) => unknown;
  function countDiffs(fn: MatchFn): number {
    let diffs = 0;
    for (const p of base) {
      const want = JSON.stringify(fn(p, pool, TODAY));
      for (const extra of IDENTITY_VARIANTS) if (JSON.stringify(fn({ ...p, ...extra } as Profile, pool, TODAY)) !== want) diffs++;
    }
    return diffs;
  }

  it("returns identical results when only non-business fields differ", () => {
    expect(countDiffs(match)).toBe(0);
  });

  it("the check itself catches a biased matcher (self-test with a deliberately bad stand-in)", () => {
    const biased: MatchFn = (p, l, t) => {
      const r = match(p, l, t);
      return (p as Record<string, unknown>).race === "Black" ? r.slice(1) : r; // SAMPLE bias, not real code
    };
    expect(countDiffs(biased)).toBeGreaterThan(0);
  });

  it("returns the same matches no matter the order the founder picked her needs", () => {
    for (const p of base.filter((x) => x.needs.length > 1)) {
      const a = match(p, pool, TODAY);
      const b = match({ ...p, needs: [...p.needs].reverse() }, pool, TODAY);
      expect(b.map((r) => [r.listing.id, r.fit])).toEqual(a.map((r) => [r.listing.id, r.fit]));
    }
  });

  it("does not depend on the input order of listings (no hidden favorites)", () => {
    for (const p of base.slice(0, 200)) {
      const a = match(p, pool, TODAY).map((r) => r.listing.id);
      const b = match(p, [...pool].reverse(), TODAY).map((r) => r.listing.id);
      expect(b).toEqual(a);
    }
  });

  it("never lists a fee-charging or expired listing, and never ranks an excluded listing", () => {
    for (const p of base) {
      const ids = match(p, pool, TODAY).map((r) => r.listing.id);
      expect(ids).not.toContain("s-fee");
      expect(ids).not.toContain("s-expired");
    }
  });

  it("a criterion she did not answer gives 'check', never a silent exclusion", () => {
    const noYears: Profile = { county: "palm-beach", stage: "growing", forProfit: true, needs: ["money"] };
    const r = match(noYears, pool, TODAY).find((x) => x.listing.id === "palm-beach-county-business-loan-program");
    expect(r?.fit).toBe("check");
  });

  it("the shipped listings and Profile type carry no identity field", () => {
    const banned = /\b(race|racial|ethnic\w*|gender|religio\w*|nationality|immigration|black|latina|woman|women)\b/i;
    const keys = (o: unknown): string[] => (o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => [k, ...keys(v)]) : []);
    for (const l of shipped) for (const k of keys(l)) expect(k, `${l.id}.${k}`).not.toMatch(banned);
  });
});

describe("matcher reason strings", () => {
  // Funding-claim words and identity words that must never appear in a reason.
  const BANNED = /\b(guarantee[ds]?|promise[ds]?|first|sure|definitely|certain(?:ly)?|likely|race|racial|ethnic\w*|gender|religio\w*|black|latina|hispanic|white|woman|women|female|minority|diverse|diversity|immigra\w*|citizen\w*)\b/i;

  const allReasons = (): { id: string; reason: string }[] => {
    const out: { id: string; reason: string }[] = [];
    for (const p of profiles()) for (const r of match(p, pool, TODAY)) for (const reason of r.reasons) out.push({ id: r.listing.id, reason });
    return out;
  };

  it("has no banned word in any reason, for any profile or listing (shipped and synthetic)", () => {
    const reasons = allReasons();
    expect(reasons.length).toBeGreaterThan(1000);
    const bad = reasons.filter((x) => BANNED.test(x.reason));
    expect(bad).toEqual([]);
  });

  it("exercises every reason template at least once", () => {
    const set = new Set(allReasons().map((x) => x.reason.replace(/\d+/g, "N")));
    for (const frag of ["Open to ", "Check: only for Miami-Dade", "Open to your Miami-Dade district", "stage", "for-profit", "years in business", "employee", "Can help with what you need", "No application fee listed", "No deadline listed", "Deadline is tomorrow", "Deadline is today"]) {
      expect([...set].some((r) => r.includes(frag)), frag).toBe(true);
    }
  });

  it("uses 'only' solely as a restriction on who a listing is for, never as a claim (review finding F4)", () => {
    const onlyReasons = new Set(allReasons().filter((x) => /\bonly\b/i.test(x.reason)).map((x) => x.reason.replace(/\d+/g, "N").replace(/Districts? N(?:(?:, | and )N)*/, "District N")));
    // The one allowed form today. Wording suggestion in the review: "Check: this is for Miami-Dade District N".
    expect([...onlyReasons]).toEqual(["Check: only for Miami-Dade District N"]);
  });

  it("never says 'free' or 'any time' (compliance B1 and B3: fee and deadline are 'listed', not guaranteed)", () => {
    for (const { reason } of allReasons()) expect(reason).not.toMatch(/\bfree\b|\bany ?time\b|\ball year\b/i);
    const set = new Set(allReasons().map((x) => x.reason));
    expect(set.has("No application fee listed")).toBe(true);
    expect(set.has("No deadline listed. Check the official page")).toBe(true);
  });

  it("reasons are plain, short and never end with a promise of money", () => {
    for (const { reason } of allReasons()) {
      expect(reason.length).toBeLessThan(90);
      expect(reason).not.toMatch(/\byou (will|'ll) (get|receive|win)\b/i);
    }
  });
});
