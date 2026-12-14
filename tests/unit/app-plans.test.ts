import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COMPARE_IDS, recommendPlan, RESERVE_URL } from "../../src/app/plans.ts";
import { isFlowRoute } from "../../src/app/router.ts";

const copy = JSON.parse(readFileSync(join(__dirname, "../../content/microcopy.json"), "utf8")) as Record<string, string>;

describe("recommendPlan", () => {
  it("uses the stage answer: idea -> Free, started -> Member, growing -> Founding", () => {
    expect(recommendPlan({ stage: "idea" })).toBe("free");
    expect(recommendPlan({ stage: "started" })).toBe("member");
    expect(recommendPlan({ stage: "growing" })).toBe("founding");
    expect(recommendPlan(null)).toBe("free");
  });
  it("prefers the Scorecard stage when there is one", () => {
    expect(recommendPlan({ stage: "growing" }, { stage: "idea" })).toBe("free");
    expect(recommendPlan({ stage: "idea" }, { stage: "launch" })).toBe("member");
    expect(recommendPlan({ stage: "started" }, { stage: "loanReady" })).toBe("founding");
  });
});

describe("plan copy", () => {
  it("has a name, price, line and 3 benefits for every plan", () => {
    for (const id of COMPARE_IDS) for (const k of ["name", "price", "sub", "b1", "b2", "b3"]) expect(copy[`plan.${id}.${k}`], `plan.${id}.${k}`).toBeTruthy();
  });
  it("prices match the PRD", () => {
    expect(copy["plan.free.price"]).toBe("$0");
    expect(copy["plan.member.price"]).toContain("$29");
    expect(copy["plan.member.sub"]).toContain("$249");
    expect(copy["plan.founding.price"]).toContain("$149 a year");
    expect(copy["plan.levelup.price"]).toContain("$129 a month");
    expect(copy["plan.levelup.sub"]).toContain("$1,290 a year");
  });
  it("keeps the Founding condition and the no-promise line, and says no payment today", () => {
    expect(copy["plan.founding.condition"]).toMatch(/as long as you've done your checklist steps/);
    expect(copy["plan.honest"]).toMatch(/No plan can promise funding/);
    expect(copy["plan.note.paid"]).toMatch(/No payment today/);
    expect(copy["welcome.note"]).toMatch(/Free to start/);
  });
  it("reserves on the website's no-payment form", () => {
    expect(RESERVE_URL).toBe("https://fanmco.netlify.app/#join");
  });
});

describe("first-run flow", () => {
  it("welcome, onboarding and plan are flow screens; tabs are not", () => {
    expect(isFlowRoute({ name: "welcome" })).toBe(true);
    expect(isFlowRoute({ name: "onboarding" })).toBe(true);
    expect(isFlowRoute({ name: "plan" })).toBe(true);
    expect(isFlowRoute({ name: "home" })).toBe(false);
  });
});
