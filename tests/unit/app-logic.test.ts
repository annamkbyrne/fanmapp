import { describe, expect, it } from "vitest";
import { match } from "../../src/shared/matcher.ts";
import type { Listing, MatchResult, ShortlistItem } from "../../src/shared/types.ts";
import { NO_FILTERS, activeFilterCount, availableKinds, deadlineBadgeCount, deadlineInfo, filterMatches, formatDate, isClosingSoon, sortByDeadline, sortForHome, weekTask } from "../../src/app/logic.ts";

const TODAY = "2026-12-13";
const sl = (...stages: ShortlistItem["stage"][]): ShortlistItem[] => stages.map((stage, i) => ({ listingId: `l${i}`, stage, updatedAt: "x" }));

function listing(over: Partial<Listing> & { id: string }): Listing {
  return {
    name: `Listing ${over.id}`, provider: "P", kind: "grant", summary: "A summary long enough.", amount: { text: "t" },
    counties: ["broward"], stages: ["started"], forProfitOnly: false, deadline: "rolling", applicationFee: 0,
    sourceUrl: "https://example.org", lastCheckedAt: TODAY, verified: false, needs: ["money"], ...over,
  };
}
const profile = { county: "broward", stage: "started", forProfit: true, needs: ["money"] } as const;
const run = (ls: Listing[]): MatchResult[] => match({ ...profile, needs: ["money"] }, ls, TODAY);

describe("do this this week rule", () => {
  it("empty shortlist: save one", () => expect(weekTask([])).toBe("save"));
  it("saved items and none applying: start", () => {
    expect(weekTask(sl("saved"))).toBe("start");
    expect(weekTask(sl("saved", "submitted"))).toBe("start");
  });
  it("any applying item: finish", () => {
    expect(weekTask(sl("applying"))).toBe("finish");
    expect(weekTask(sl("saved", "applying"))).toBe("finish");
  });
  it("only submitted, funded or declined: wait", () => {
    expect(weekTask(sl("submitted", "funded", "declined"))).toBe("wait");
  });
});

describe("deadlines", () => {
  it("describes rolling, dated and broken deadlines", () => {
    expect(deadlineInfo("rolling", TODAY)).toEqual({ kind: "rolling" });
    expect(deadlineInfo("2026-12-20", TODAY)).toEqual({ kind: "dated", iso: "2026-12-20", days: 7 });
    expect(deadlineInfo("nonsense", TODAY)).toEqual({ kind: "unknown" });
  });
  it("closing soon means today through 7 days, never rolling or past", () => {
    expect(isClosingSoon("2026-12-13", TODAY)).toBe(true);
    expect(isClosingSoon("2026-12-20", TODAY)).toBe(true);
    expect(isClosingSoon("2026-12-21", TODAY)).toBe(false);
    expect(isClosingSoon("2026-12-12", TODAY)).toBe(false);
    expect(isClosingSoon("rolling", TODAY)).toBe(false);
  });
  it("formats dates in UTC, adding the year only when it differs", () => {
    expect(formatDate("2026-01-15", TODAY)).toBe("Jan 15");
    expect(formatDate("2027-01-15", TODAY)).toBe("Jan 15, 2027");
  });
});

describe("sorting and filters", () => {
  const ls = [listing({ id: "roll" }), listing({ id: "late", deadline: "2026-12-30" }), listing({ id: "soon", deadline: "2026-12-15" }), listing({ id: "district", counties: ["miami-dade"], districts: [3] })];
  const miami = match({ county: "miami-dade", stage: "started", forProfit: true, needs: ["money"] }, ls, TODAY);
  it("funding sorts by closest deadline with no-deadline last", () => {
    expect(sortByDeadline(run(ls), TODAY).map((m) => m.listing.id)).toEqual(["soon", "late", "roll"]);
  });
  it("home puts a fit first, then the soonest deadline", () => {
    const all = match({ county: "miami-dade", stage: "started", forProfit: true, needs: ["money"] }, [...ls.slice(0, 3).map((l) => ({ ...l, counties: ["miami-dade" as const] })), ls[3]!], TODAY);
    const sorted = sortForHome(all, TODAY);
    expect(sorted[0]!.fit).toBe("eligible");
    expect(sorted.at(-1)!.listing.id).toBe("district"); // "check" (district unknown) goes after fits
  });
  it("filters by fit, kind and closing soon", () => {
    expect(filterMatches(miami, { ...NO_FILTERS, fit: "check" }, TODAY).map((m) => m.listing.id)).toEqual(["district"]);
    const run2 = run([listing({ id: "a", kind: "loan" }), listing({ id: "b", kind: "grant", deadline: "2026-12-15" })]);
    expect(filterMatches(run2, { ...NO_FILTERS, kinds: ["loan"] }, TODAY).map((m) => m.listing.id)).toEqual(["a"]);
    expect(filterMatches(run2, { ...NO_FILTERS, closing: true }, TODAY).map((m) => m.listing.id)).toEqual(["b"]);
    expect(availableKinds(run2)).toEqual(["grant", "loan"]);
  });
  it("counts active filters", () => {
    expect(activeFilterCount(NO_FILTERS)).toBe(0);
    expect(activeFilterCount({ fit: "eligible", kinds: ["loan", "grant"], closing: true })).toBe(3);
  });
});

describe("Me tab badge", () => {
  const ls = [listing({ id: "l0", deadline: "2026-12-15" }), listing({ id: "l1", deadline: "2026-12-14" }), listing({ id: "l2", deadline: "2027-03-01" }), listing({ id: "l3", deadline: "2026-12-10" })];
  it("counts saved or applying items closing within 7 days, not past", () => {
    const list: ShortlistItem[] = [
      { listingId: "l0", stage: "saved", updatedAt: "x" },
      { listingId: "l1", stage: "applying", updatedAt: "x" },
      { listingId: "l2", stage: "saved", updatedAt: "x" },
      { listingId: "l3", stage: "saved", updatedAt: "x" },
      { listingId: "gone", stage: "saved", updatedAt: "x" },
    ];
    expect(deadlineBadgeCount(list, ls, TODAY)).toBe(2);
  });
  it("ignores submitted, funded and declined items", () => {
    expect(deadlineBadgeCount([{ listingId: "l0", stage: "submitted", updatedAt: "x" }], ls, TODAY)).toBe(0);
  });
});
