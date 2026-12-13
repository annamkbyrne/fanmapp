import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ListingSchema, ListingsSchema } from "../../src/shared/listing-schema.ts";

const shipped = JSON.parse(readFileSync("content/listings/listings.json", "utf8"));

// A minimal valid listing. Every rejection test changes exactly one thing.
const base = {
  id: "test-listing",
  name: "Test listing",
  provider: "Test provider",
  kind: "grant",
  summary: "A sample listing used only by tests.",
  amount: { text: "Up to $1,000", min: 0, max: 1000 },
  counties: ["miami-dade"],
  stages: ["started"],
  forProfitOnly: true,
  deadline: "2027-03-01",
  applicationFee: 0,
  sourceUrl: "https://example.org/apply",
  lastCheckedAt: "2026-12-13",
  verified: false,
  needs: ["money"],
};

const fails = (patch: Record<string, unknown>) => ListingSchema.safeParse({ ...base, ...patch }).success === false;

describe("ListingsSchema", () => {
  it("accepts the shipped listings file", () => {
    const r = ListingsSchema.safeParse(shipped);
    expect(r.success, r.success ? "" : JSON.stringify(r.error.issues, null, 2)).toBe(true);
    expect(shipped.length).toBeGreaterThan(0);
  });

  it("accepts an empty array", () => {
    expect(ListingsSchema.safeParse([]).success).toBe(true);
  });

  it("accepts the minimal valid listing, with rolling deadlines and Miami-Dade districts", () => {
    expect(ListingSchema.safeParse(base).success).toBe(true);
    expect(ListingSchema.safeParse({ ...base, deadline: "rolling" }).success).toBe(true);
    expect(ListingSchema.safeParse({ ...base, districts: [1, 13] }).success).toBe(true);
  });

  it("rejects a nonzero applicationFee (never pay to apply)", () => {
    expect(fails({ applicationFee: 25 })).toBe(true);
    expect(fails({ applicationFee: 0.01 })).toBe(true);
  });

  it("rejects verified: true (only staff verify, and not via this file)", () => {
    expect(fails({ verified: true })).toBe(true);
  });

  it("rejects bad or impossible dates", () => {
    for (const d of ["2026-02-30", "2026-13-01", "03/01/2027", "2027-3-1", "soon", ""]) {
      expect(fails({ deadline: d }), `deadline ${d}`).toBe(true);
    }
    expect(fails({ lastCheckedAt: "2026-02-30" })).toBe(true);
    expect(fails({ lastCheckedAt: "rolling" })).toBe(true);
  });

  it("rejects a non-https sourceUrl", () => {
    for (const u of ["http://example.org", "ftp://example.org", "javascript:alert(1)", "example.org", ""]) {
      expect(fails({ sourceUrl: u }), u).toBe(true);
    }
  });

  it("rejects districts on a non-Miami-Dade listing", () => {
    expect(fails({ counties: ["broward"], districts: [3] })).toBe(true);
    expect(fails({ counties: ["miami-dade", "broward"], districts: [3] })).toBe(true);
  });

  it("rejects out-of-range districts", () => {
    expect(fails({ districts: [0] })).toBe(true);
    expect(fails({ districts: [14] })).toBe(true);
  });

  it("rejects an unknown county", () => {
    expect(fails({ counties: ["orange"] })).toBe(true);
    expect(fails({ counties: [] })).toBe(true);
  });

  it("rejects amount.min greater than amount.max", () => {
    expect(fails({ amount: { text: "x", min: 5000, max: 1000 } })).toBe(true);
  });

  // Intended behavior: the schema must not let identity or demographic data ride along.
  // Zod objects strip unknown keys by default (they parse OK but the key is dropped), so we test
  // the real behavior: an identity field never survives parsing, and no such key is in the schema.
  it("never lets an identity-type field through parsing", () => {
    for (const key of ["race", "ethnicity", "gender", "raceRequired", "blackOwned"]) {
      const r = ListingSchema.safeParse({ ...base, [key]: "x" });
      if (r.success) expect(Object.keys(r.data), key).not.toContain(key);
    }
  });

  it("has no identity-type keys in the schema shape", () => {
    const keys = Object.keys((ListingSchema as unknown as { _zod: { def: { shape?: object } } })._zod.def.shape ?? {});
    // If zod internals move, fall back to the keys of a parsed listing.
    const names = keys.length ? keys : Object.keys(ListingSchema.parse(base));
    for (const n of names) expect(n).not.toMatch(/race|racial|ethnic|gender|black|identity|religion|nationality/i);
  });

  it("shipped listings carry no identity-type keys", () => {
    for (const l of shipped) for (const k of Object.keys(l)) expect(k).not.toMatch(/race|racial|ethnic|gender|identity/i);
  });
});
