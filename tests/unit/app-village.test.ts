import { describe, expect, it } from "vitest";
import {
  MENTORS, NO_MENTOR_FILTERS, NO_POD_FILTERS, PODS, askProblem, filterMentors, filterPods, introsLeftThisMonth,
  nextClinic, nextMonthStart, parseVillage, podStatus, thirdWednesday,
} from "../../src/app/village.ts";

describe("village sample data", () => {
  it("has 12 sample mentors and 8 sample pods, every one labeled sample", () => {
    expect(MENTORS).toHaveLength(12);
    expect(PODS).toHaveLength(8);
    for (const x of [...MENTORS, ...PODS]) expect(x.sample, x.id).toBe(true);
  });
  it("has unique ids, at most 3 needs per mentor, and pods of 4 to 6", () => {
    expect(new Set(MENTORS.map((m) => m.id)).size).toBe(MENTORS.length);
    expect(new Set(PODS.map((p) => p.id)).size).toBe(PODS.length);
    for (const m of MENTORS) expect(m.needs.length).toBeLessThanOrEqual(3);
    for (const p of PODS) {
      expect(p.seatsTotal).toBeGreaterThanOrEqual(4);
      expect(p.seatsTotal).toBeLessThanOrEqual(6);
    }
  });
  it("has no identity fields: matching is on business facts only", () => {
    const banned = ["race", "gender", "ethnicity", "religion", "age", "nationality"];
    for (const x of [...MENTORS, ...PODS]) for (const k of Object.keys(x)) expect(banned).not.toContain(k);
  });
});

describe("filters", () => {
  it("filters mentors by need, county, stage and availability, taking-new first", () => {
    const all = filterMentors(MENTORS, NO_MENTOR_FILTERS);
    expect(all).toHaveLength(12);
    expect(all.at(-1)!.takingNew).toBe(false);
    for (const m of filterMentors(MENTORS, { ...NO_MENTOR_FILTERS, need: "legal", county: "palm-beach" })) {
      expect(m.needs).toContain("legal");
      expect(m.county).toBe("palm-beach");
    }
    expect(filterMentors(MENTORS, { ...NO_MENTOR_FILTERS, available: true }).every((m) => m.takingNew)).toBe(true);
  });
  it("shows online pods for any county and puts full pods last", () => {
    const today = "2026-12-13";
    const broward = filterPods(PODS, { ...NO_POD_FILTERS, where: "broward" }, today);
    expect(broward.some((p) => p.where === "online")).toBe(true);
    expect(broward.every((p) => p.where === "broward" || p.where === "online")).toBe(true);
    const all = filterPods(PODS, NO_POD_FILTERS, today);
    expect(podStatus(all.at(-1)!, today)).toBe("full");
    expect(filterPods(PODS, { ...NO_POD_FILTERS, openOnly: true }, today).every((p) => p.seatsOpen > 0)).toBe(true);
  });
});

describe("intro requests", () => {
  it("allows one free intro request per calendar month", () => {
    expect(introsLeftThisMonth({ intros: [], pods: [] }, "2026-12-13")).toBe(1);
    const used = { intros: [{ mentorId: "tasha-m", need: "money" as const, at: "2026-12-02" }], pods: [] };
    expect(introsLeftThisMonth(used, "2026-12-13")).toBe(0);
    expect(introsLeftThisMonth(used, "2027-01-01")).toBe(1);
    expect(nextMonthStart("2026-12-13")).toBe("2027-01-01");
    expect(nextMonthStart("2027-03-31")).toBe("2027-04-01");
  });
  it("blocks links, contact details and pitches in an ask", () => {
    expect(askProblem("Can you look at my price list for 20 minutes?")).toBeNull();
    expect(askProblem("hi")).toBe("village.ask.error.short");
    expect(askProblem("See my site at https://example.com please")).toBe("village.ask.error.link");
    expect(askProblem("Email me at me@example.com about it")).toBe("village.ask.error.contact");
    expect(askProblem("Call me at 305 555 1234 about this")).toBe("village.ask.error.contact");
    expect(askProblem("Would you like to invest in my bakery?")).toBe("village.ask.error.pitch");
    expect(askProblem("x".repeat(281))).toBe("village.ask.error.long");
  });
  it("keeps only valid saved requests", () => {
    expect(parseVillage(null)).toEqual({ intros: [], pods: [] });
    expect(parseVillage({ intros: [{ mentorId: "nobody", need: "money", at: "2026-12-01" }, { mentorId: "tasha-m", need: "money", at: "2026-12-01" }], pods: [{ podId: "x", at: "2026-12-01" }] }))
      .toEqual({ intros: [{ mentorId: "tasha-m", need: "money", at: "2026-12-01" }], pods: [] });
  });
});

describe("funding clinic: third Wednesday", () => {
  it("finds the third Wednesday", () => {
    expect(thirdWednesday(2026, 12)).toBe("2026-12-16");
    expect(thirdWednesday(2027, 1)).toBe("2027-01-20");
    expect(thirdWednesday(2027, 9)).toBe("2027-09-15");
  });
  it("rolls to next month after this month's clinic", () => {
    expect(nextClinic("2026-12-13")).toBe("2026-12-16");
    expect(nextClinic("2026-12-16")).toBe("2026-12-16");
    expect(nextClinic("2026-12-17")).toBe("2027-01-20");
  });
});
