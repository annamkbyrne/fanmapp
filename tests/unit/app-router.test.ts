import { describe, expect, it } from "vitest";
import { backLabelKey, nextNav, parseHash, previousRoute, resolveRoute, routeHash, tabFor } from "../../src/app/router.ts";

describe("parseHash", () => {
  it("parses the tab routes", () => {
    for (const name of ["home", "funding", "learn", "me", "onboarding", "welcome", "plan"] as const) expect(parseHash(`#/${name}`)).toEqual({ name });
  });
  it("treats an empty hash as home", () => {
    expect(parseHash("")).toEqual({ name: "home" });
    expect(parseHash("#")).toEqual({ name: "home" });
    expect(parseHash("#/")).toEqual({ name: "home" });
  });
  it("parses listings and guides, decoding the id", () => {
    expect(parseHash("#/listing/florida-sbdc")).toEqual({ name: "listing", id: "florida-sbdc" });
    expect(parseHash("#/learn/spot-funding-scams")).toEqual({ name: "guide", slug: "spot-funding-scams" });
    expect(parseHash("#/listing/a%20b")).toEqual({ name: "listing", id: "a b" });
  });
  it("sends junk to unknown", () => {
    expect(parseHash("#/nope")).toEqual({ name: "unknown" });
    expect(parseHash("#/listing")).toEqual({ name: "unknown" });
    expect(parseHash("#/home/extra")).toEqual({ name: "unknown" });
    expect(parseHash("#/listing/%E0%A4%A")).toEqual({ name: "unknown" });
    expect(parseHash("#/listing/a/b")).toEqual({ name: "unknown" });
  });
  it("ignores a query string", () => {
    expect(parseHash("#/funding?x=1")).toEqual({ name: "funding" });
    expect(parseHash("#/funding/all")).toEqual({ name: "programs" });
    expect(parseHash("#/village")).toEqual({ name: "village" });
    expect(parseHash("#/village/mentors")).toEqual({ name: "mentors" });
    expect(parseHash("#/village/pods")).toEqual({ name: "pods" });
    expect(parseHash("#/village/x")).toEqual({ name: "unknown" });
    expect(parseHash("#/mentor/tasha-m")).toEqual({ name: "mentor", id: "tasha-m" });
    expect(parseHash("#/pod/legal-basics-miami")).toEqual({ name: "pod", id: "legal-basics-miami" });
    for (const hh of ["#/village", "#/village/mentors", "#/village/pods", "#/mentor/tasha-m", "#/pod/x"]) expect(routeHash(parseHash(hh))).toBe(hh);
    expect(tabFor({ name: "village" }, null)).toBeNull();
    expect(backLabelKey({ name: "mentors" }, "nav.back.village")).toBe("nav.back.mentors");
    expect(parseHash("#/funding/other")).toEqual({ name: "unknown" });
    // Pricing and FAQ live in the app (Menu), open to everyone, and have no tab.
    expect(parseHash("#/pricing")).toEqual({ name: "pricing" });
    expect(parseHash("#/faq")).toEqual({ name: "faq" });
    expect(parseHash("#/faq/x")).toEqual({ name: "unknown" });
    for (const hh of ["#/pricing", "#/faq"]) expect(routeHash(parseHash(hh))).toBe(hh);
    expect(resolveRoute({ name: "pricing" }, false)).toEqual({ name: "pricing" });
    expect(resolveRoute({ name: "faq" }, false)).toEqual({ name: "faq" });
    // Google sign-in required (ADR 0003): signed out, every screen is the welcome screen, with or without a profile.
    for (const name of ["home", "me", "pricing", "faq", "onboarding", "plan", "welcome"] as const) {
      expect(resolveRoute({ name } as Parameters<typeof resolveRoute>[0], true, true)).toEqual({ name: "welcome" });
      expect(resolveRoute({ name } as Parameters<typeof resolveRoute>[0], false, true)).toEqual({ name: "welcome" });
    }
    expect(tabFor({ name: "pricing" }, null)).toBe("plans");
    expect(tabFor({ name: "faq" }, null)).toBe("plans");
    expect(tabFor({ name: "funding" }, null)).toBeNull();
    expect(backLabelKey({ name: "faq" }, "nav.back.home")).toBe("nav.back.faq");
    expect(backLabelKey({ name: "pricing" }, "nav.back.home")).toBe("nav.back.pricing");
    expect(routeHash({ name: "programs" })).toBe("#/funding/all");
    expect(resolveRoute({ name: "programs" }, false)).toEqual({ name: "programs" });
    expect(tabFor({ name: "programs" }, null)).toBeNull();
    expect(backLabelKey({ name: "programs" }, "nav.back.funding")).toBe("nav.back.programs");
  });
  it("round-trips through routeHash", () => {
    for (const h of ["#/home", "#/funding", "#/learn", "#/me", "#/onboarding", "#/listing/abc", "#/learn/some-guide"]) expect(routeHash(parseHash(h))).toBe(h);
  });
});

describe("redirects", () => {
  it("sends home, funding and the plan screen to the welcome screen without a profile", () => {
    expect(resolveRoute({ name: "home" }, false)).toEqual({ name: "welcome" });
    expect(resolveRoute({ name: "funding" }, false)).toEqual({ name: "welcome" });
    expect(resolveRoute({ name: "plan" }, false)).toEqual({ name: "welcome" });
    expect(resolveRoute({ name: "unknown" }, false)).toEqual({ name: "welcome" });
  });
  it("lets onboarding start from the welcome screen without a profile", () => {
    expect(resolveRoute({ name: "onboarding" }, false)).toEqual({ name: "onboarding" });
    expect(resolveRoute({ name: "welcome" }, false)).toEqual({ name: "welcome" });
  });
  it("lets learn, guides, me and listings work without a profile", () => {
    for (const r of [{ name: "learn" }, { name: "me" }, { name: "guide", slug: "x" }, { name: "listing", id: "x" }] as const) expect(resolveRoute(r, false)).toEqual(r);
  });
  it("never re-asks onboarding once there is a profile", () => {
    expect(resolveRoute({ name: "onboarding" }, true)).toEqual({ name: "home" });
    expect(resolveRoute({ name: "welcome" }, true)).toEqual({ name: "home" });
    expect(resolveRoute({ name: "plan" }, true)).toEqual({ name: "plan" });
    expect(resolveRoute({ name: "unknown" }, true)).toEqual({ name: "home" });
  });
});

describe("nav history", () => {
  it("detects push, back, forward and same", () => {
    let nav = { stack: ["#/home"], pos: 0 };
    let r = nextNav(nav, "#/funding");
    expect(r.dir).toBe("push");
    nav = r.nav;
    r = nextNav(nav, "#/listing/a");
    expect(r.dir).toBe("push");
    nav = r.nav;
    expect(previousRoute(nav)).toEqual({ name: "funding" });
    r = nextNav(nav, "#/funding");
    expect(r.dir).toBe("back");
    nav = r.nav;
    expect(nextNav(nav, "#/funding").dir).toBe("same");
    r = nextNav(nav, "#/listing/a");
    expect(r.dir).toBe("forward");
  });
  it("drops forward history on a new push", () => {
    const back = nextNav({ stack: ["#/home", "#/funding"], pos: 1 }, "#/home").nav;
    const r = nextNav(back, "#/me");
    expect(r.dir).toBe("push");
    expect(r.nav.stack).toEqual(["#/home", "#/me"]);
  });
  it("picks the Back label from where she came from", () => {
    expect(backLabelKey({ name: "home" }, "nav.back.funding")).toBe("nav.back.home");
    expect(backLabelKey({ name: "me" }, "nav.back.funding")).toBe("nav.back.me");
    expect(backLabelKey(null, "nav.back.funding")).toBe("nav.back.funding");
  });
  it("marks the right tab", () => {
    expect(tabFor({ name: "guide", slug: "x" }, null)).toBe("learn");
    expect(tabFor({ name: "listing", id: "x" }, { name: "home" })).toBe("home");
    expect(tabFor({ name: "listing", id: "x" }, null)).toBeNull();
    expect(tabFor({ name: "onboarding" }, null)).toBeNull();
  });
});

describe("scorecard route", () => {
  it("parses, round-trips and belongs to Home unless opened from Me", async () => {
    const { parseHash, routeHash, tabFor } = await import("../../src/app/router.ts");
    expect(parseHash("#/scorecard")).toEqual({ name: "scorecard" });
    expect(parseHash("#/scorecard/x")).toEqual({ name: "unknown" });
    expect(routeHash({ name: "scorecard" })).toBe("#/scorecard");
    expect(tabFor({ name: "scorecard" }, { name: "home" })).toBe("home");
    expect(tabFor({ name: "scorecard" }, { name: "me" })).toBe("me");
  });
});
