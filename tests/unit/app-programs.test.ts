import { describe, expect, it } from "vitest";
import { filterPrograms, longDate } from "../../src/app/view-programs.ts";
import type { Listing } from "../../src/shared/types.ts";

const base: Listing = {
  id: "a", name: "A program", provider: "P", kind: "advising", summary: "A short summary here.", amount: { text: "Free" },
  counties: ["broward"], stages: ["started"], forProfitOnly: false, deadline: "rolling", applicationFee: 0,
  sourceUrl: "https://example.org/", lastCheckedAt: "2026-12-13", verified: false, needs: ["skills"],
};
const L = (o: Partial<Listing>): Listing => ({ ...base, ...o });
const all = { stage: "all", county: "all", kind: "all" } as const;
const today = "2026-12-13";

describe("filterPrograms", () => {
  const list = [
    L({ id: "adv", name: "B advice" }),
    L({ id: "grant", kind: "grant", name: "Z grant", counties: ["miami-dade"], deadline: "2027-01-10", stages: ["idea"] }),
    L({ id: "closed", kind: "grant", deadline: "2026-12-01" }),
    L({ id: "loan", kind: "loan", name: "A loan", counties: ["palm-beach", "broward"], stages: ["growing"] }),
  ];
  it("hides closed listings and puts grants before loans before advising", () => {
    expect(filterPrograms(list, all, today).map((l) => l.id)).toEqual(["grant", "loan", "adv"]);
  });
  it("filters by county, stage and type", () => {
    expect(filterPrograms(list, { ...all, county: "broward" }, today).map((l) => l.id)).toEqual(["loan", "adv"]);
    expect(filterPrograms(list, { ...all, stage: "idea" }, today).map((l) => l.id)).toEqual(["grant"]);
    expect(filterPrograms(list, { ...all, kind: "loan" }, today).map((l) => l.id)).toEqual(["loan"]);
  });
});

describe("longDate", () => {
  it("writes the month out", () => {
    expect(longDate("2026-12-11")).toBe("December 11, 2026");
    expect(longDate("rolling")).toBe("rolling");
  });
});
