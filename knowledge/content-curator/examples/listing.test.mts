import { test } from "node:test";
import assert from "node:assert/strict";
import { Listing, scamScreen, expiresOn, isLive } from "./listing.mts";

const momPop = {
  id: "mdc-d5-2026", title: "Mom & Pop Small Business Grant (District 5)", kind: "grant", funder: "Miami-Dade County, District 5",
  sourceUrl: "https://www.miamidade.gov/mom-pop-grants/", counties: ["miami-dade"], district: 5, forProfitOnly: true,
  amountMax: 1500, deadline: "2027-01-31", eligibilityText: "For-profit businesses in District 5 operating at least 1 year. Free to apply.",
  lastVerified: "2026-12-12", verifiedBy: "staff_ana", verified: true,
};

test("a real, verified Mom & Pop listing parses and publishes", () => {
  const l = Listing.parse(momPop);
  assert.equal(l.applicationFee, 0);
  assert.deepEqual(scamScreen(l), { action: "publish", reasons: [] });
});

test("schema rejects: http source, district outside Miami-Dade, verified without a human", () => {
  assert.equal(Listing.safeParse({ ...momPop, sourceUrl: "http://example.com" }).success, false);
  assert.equal(Listing.safeParse({ ...momPop, counties: ["broward"] }).success, false);
  assert.equal(Listing.safeParse({ ...momPop, verifiedBy: undefined }).success, false);
});

test("scam screen excludes fees, guarantees and bank-detail requests", () => {
  const fee = Listing.parse({ ...momPop, verified: false, applicationFee: 49 });
  assert.equal(scamScreen(fee).action, "exclude");
  const g = Listing.parse({ ...momPop, verified: false, eligibilityText: "Guaranteed approval! Send your bank account to receive funds." });
  assert.deepEqual(scamScreen(g), { action: "exclude", reasons: ["guarantees funding", "asks for bank or SSN details"] });
});

test("scam screen sends SBA startup 'grants' from a non-.gov site to review", () => {
  const s = Listing.parse({ ...momPop, district: undefined, counties: ["broward"], verified: false, sourceUrl: "https://free-sba-money.example.com",
    title: "SBA Startup Grant", eligibilityText: "Get an SBA grant to start your business." });
  const r = scamScreen(s);
  assert.equal(r.action, "review");
  assert.ok(r.reasons.includes("SBA doesn't give startup grants"));
  assert.ok(r.reasons.includes("government-sounding but not a .gov source"));
});

test("expiry is the earlier of the deadline and 30 days after verification", () => {
  const l = Listing.parse(momPop);
  assert.equal(expiresOn(l), "2027-01-11"); // verified 2026-12-12 + 30 days, before the Jan 31 deadline
  assert.equal(isLive(l, "2027-01-11"), true);
  assert.equal(isLive(l, "2027-01-12"), false);
  assert.equal(isLive(Listing.parse({ ...momPop, verified: false, verifiedBy: undefined, lastVerified: undefined, deadline: undefined }), "2026-12-12"), false);
});
