import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { QUESTIONS, parseScorecard, scoreAnswers } from "../../src/app/scorecard.ts";
import type { Answer, Answers } from "../../src/app/scorecard.ts";
import { closestDeadline, weekIndex, weekStart } from "../../src/app/logic.ts";
import { createStore } from "../../src/app/store.ts";
import type { Listing, ShortlistItem } from "../../src/shared/types.ts";

const all = (a: Answer): Answers => Object.fromEntries(QUESTIONS.map((q) => [q.id, a])) as Answers;

describe("scorecard scoring", () => {
  it("weights add up to 100", () => {
    expect(QUESTIONS.reduce((n, q) => n + q.weight, 0)).toBe(100);
  });

  it("all yes is 100, Loan-ready, nothing to fix", () => {
    expect(scoreAnswers(all("yes"))).toMatchObject({ score: 100, stage: "loanReady", fixes: [], complete: true });
  });

  it("all no is 0 and Idea, with 3 fixes that link to different articles", () => {
    const r = scoreAnswers(all("no"));
    expect(r.score).toBe(0);
    expect(r.stage).toBe("idea");
    expect(r.fixes).toHaveLength(3);
    expect(new Set(r.fixes.map((q) => q.guide)).size).toBe(3);
  });

  it("all partly is 50 and Launch", () => {
    expect(scoreAnswers(all("partly"))).toMatchObject({ score: 50, stage: "launch" });
  });

  it("not selling is always Idea, even with a high score", () => {
    expect(scoreAnswers({ ...all("yes"), selling: "no" }).stage).toBe("idea");
  });

  it("selling under a year stays Launch even at 75+", () => {
    const r = scoreAnswers({ ...all("yes"), selling: "partly" });
    expect(r.score).toBeGreaterThanOrEqual(75);
    expect(r.stage).toBe("launch");
  });

  it("a 'No' on EIN, bank account or documents keeps a high score at Launch", () => {
    for (const id of ["ein", "bank", "documents"] as const) {
      const r = scoreAnswers({ ...all("yes"), [id]: "no" });
      expect(r.score, id).toBeGreaterThanOrEqual(75);
      expect(r.stage, id).toBe("launch");
    }
    expect(scoreAnswers({ ...all("yes"), documents: "partly" }).stage).toBe("loanReady");
  });

  it("fixes put a 'no' ahead of a 'partly' of the same weight", () => {
    const r = scoreAnswers({ ...all("yes"), bank: "partly", books: "no" });
    expect(r.fixes.map((q) => q.id)).toEqual(["books", "bank"]);
  });

  it("every fix links to an article that exists", () => {
    for (const q of QUESTIONS) expect(existsSync(join(__dirname, "../../content/guides", `${q.guide}.md`)), q.guide).toBe(true);
  });

  it("every question, answer, fix and stage has copy", () => {
    const m = JSON.parse(readFileSync(join(__dirname, "../../content/microcopy.json"), "utf8")) as Record<string, string>;
    for (const q of QUESTIONS) for (const k of ["text", "hint", "yes", "partly", "no", "fix"]) expect(m[`scorecard.q.${q.id}.${k}`], `${q.id}.${k}`).toBeTruthy();
    for (const s of ["idea", "launch", "loanReady"]) expect(m[`scorecard.stage.${s}.body`]).toBeTruthy();
  });

  it("asks about the business, never the owner", () => {
    const m = JSON.parse(readFileSync(join(__dirname, "../../content/microcopy.json"), "utf8")) as Record<string, string>;
    const text = Object.entries(m).filter(([k]) => k.startsWith("scorecard.")).map(([, v]) => v).join(" ");
    expect(text).not.toMatch(/\b(race|black|gender|woman|women|female|ethnic|age|religion)\b/i);
  });
});

describe("scorecard storage", () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  };

  it("drops incomplete, odd or hand-edited data", () => {
    expect(parseScorecard(null)).toBeNull();
    expect(parseScorecard({ answers: all("yes"), takenOn: "yesterday" })).toBeNull();
    expect(parseScorecard({ answers: { ...all("yes"), ein: "maybe" }, takenOn: "2026-12-13" })).toBeNull();
    expect(parseScorecard({ answers: { ...all("yes"), extra: "x" }, takenOn: "2026-12-13" })).toEqual({ answers: all("yes"), takenOn: "2026-12-13" });
  });

  it("saves, reads back and is wiped by Delete my data", () => {
    const store = createStore(mem(), () => "id");
    expect(store.writeScorecard({ answers: all("partly"), takenOn: "2026-12-13" })).toBe(true);
    expect(store.readScorecard()?.answers.ein).toBe("partly");
    expect(store.hasAnyData()).toBe(true);
    store.clearMyData();
    expect(store.readScorecard()).toBeNull();
  });
});

describe("this week helpers", () => {
  it("weekStart is the Monday of the week", () => {
    expect(weekStart("2026-12-13")).toBe("2026-12-07"); // Sunday
    expect(weekStart("2026-12-14")).toBe("2026-12-14"); // Monday
    expect(weekStart("2027-01-01")).toBe("2026-12-28");
  });

  it("weekIndex counts weeks and never goes negative", () => {
    expect(weekIndex("2026-01-05")).toBe(0);
    expect(weekIndex("2026-01-12")).toBe(1);
    expect(weekIndex("2025-06-01")).toBe(0);
  });

  it("closestDeadline picks the soonest open saved or applying item", () => {
    const L = (id: string, deadline: string) => ({ id, deadline }) as unknown as Listing;
    const S = (listingId: string, stage: ShortlistItem["stage"]): ShortlistItem => ({ listingId, stage, updatedAt: "2026-12-01T00:00:00Z" });
    const listings = [L("a", "2026-12-20"), L("b", "2026-12-16"), L("c", "rolling"), L("d", "2026-12-01"), L("e", "2026-12-14")];
    const items = [S("a", "saved"), S("b", "applying"), S("c", "saved"), S("d", "saved"), S("e", "submitted")];
    expect(closestDeadline(items, listings, "2026-12-13")).toEqual({ listing: listings[1], days: 3 });
    expect(closestDeadline([S("c", "saved")], listings, "2026-12-13")).toBeNull();
  });
});
