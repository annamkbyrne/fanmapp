import { describe, expect, it } from "vitest";
import { createStore, parseProfile, parseShortlist } from "../../src/app/store.ts";
import type { KV } from "../../src/app/store.ts";

function fakeStorage(initial: Record<string, string> = {}): KV & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}
const UUID = "123e4567-e89b-42d3-a456-426614174000";
const profile = { county: "broward", stage: "started", forProfit: true, needs: ["money"] } as const;

describe("store", () => {
  it("round-trips a profile through storage", () => {
    const s = fakeStorage();
    const store = createStore(s, () => UUID);
    expect(store.readProfile()).toBeNull();
    expect(store.writeProfile({ ...profile, needs: ["money"] })).toBe(true);
    expect(s.data.has("fanm.profile.v1")).toBe(true);
    expect(store.readProfile()).toEqual(profile);
  });
  it("falls back safely on corrupt JSON", () => {
    const s = fakeStorage({ "fanm.profile.v1": "{not json", "fanm.shortlist.v1": "[1,2" });
    const store = createStore(s, () => UUID);
    expect(store.readProfile()).toBeNull();
    expect(store.readShortlist()).toEqual([]);
  });
  it("rejects a profile with a wrong shape and strips unknown fields", () => {
    expect(parseProfile({ county: "orange", stage: "idea" })).toBeNull();
    expect(parseProfile(null)).toBeNull();
    const p = parseProfile({ county: "broward", stage: "idea", forProfit: false, needs: ["money", "bogus"], district: 4, race: "x", name: "y" });
    expect(p).toEqual({ county: "broward", stage: "idea", forProfit: false, needs: ["money"] }); // district only for miami-dade
    expect(Object.keys(p!)).not.toContain("race");
  });
  it("keeps a Miami-Dade district only when it is 1 to 13", () => {
    expect(parseProfile({ county: "miami-dade", stage: "idea", forProfit: true, needs: [], district: 13 })?.district).toBe(13);
    expect(parseProfile({ county: "miami-dade", stage: "idea", forProfit: true, needs: [], district: 14 })?.district).toBeUndefined();
  });
  it("cleans a stored shortlist (bad items, bad stages, duplicates)", () => {
    const items = parseShortlist([
      { listingId: "a", stage: "saved", updatedAt: "2026-01-01T00:00:00.000Z" },
      { listingId: "a", stage: "applying", updatedAt: "x" },
      { listingId: "b", stage: "weird", updatedAt: "x" },
      { stage: "saved" },
      "nope",
      { listingId: "c", stage: "funded", updatedAt: "2026-02-01T00:00:00.000Z" },
    ]);
    expect(items.map((i) => i.listingId)).toEqual(["a", "c"]);
    expect(parseShortlist({ not: "an array" })).toEqual([]);
  });
  it("creates the device id once, as a uuid, and reuses it", () => {
    const s = fakeStorage();
    let calls = 0;
    const store = createStore(s, () => (calls++, UUID));
    expect(store.getDeviceId()).toBe(UUID);
    expect(store.getDeviceId()).toBe(UUID);
    expect(calls).toBe(1);
    expect(s.data.get("fanm.deviceId.v1")).toBe(JSON.stringify(UUID));
  });
  it("replaces a stored device id that is not a uuid", () => {
    const s = fakeStorage({ "fanm.deviceId.v1": JSON.stringify("hello") });
    expect(createStore(s, () => UUID).getDeviceId()).toBe(UUID);
  });
  it("delete my data removes profile, shortlist and install reminder but KEEPS the device id", () => {
    const s = fakeStorage();
    const store = createStore(s, () => UUID);
    store.writeProfile({ ...profile, needs: ["money"] });
    store.writeShortlist([{ listingId: "a", stage: "saved", updatedAt: "2026-01-01T00:00:00.000Z" }]);
    s.setItem("fanm.installDismissedAt.v1", "2026-01-01");
    store.getDeviceId();
    expect(store.hasAnyData()).toBe(true);
    store.clearMyData();
    expect([...s.data.keys()]).toEqual(["fanm.deviceId.v1"]);
    expect(store.hasAnyData()).toBe(false);
    expect(store.getDeviceId()).toBe(UUID);
  });
  it("keeps data in memory when storage throws, and still works", () => {
    const broken: KV = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("full"); }, removeItem: () => { throw new Error("blocked"); } };
    const store = createStore(broken, () => UUID);
    expect(store.writeProfile({ ...profile, needs: ["money"] })).toBe(false); // she is told it wasn't saved
    expect(store.readProfile()).toEqual(profile); // but matches work this session
    expect(store.getDeviceId()).toBe(UUID);
    store.clearMyData();
    expect(store.readProfile()).toBeNull();
  });
  it("works with no storage at all", () => {
    const store = createStore(null, () => UUID);
    expect(store.readProfile()).toBeNull();
    expect(store.writeProfile({ ...profile, needs: [] })).toBe(false);
    expect(store.readProfile()?.county).toBe("broward");
  });
  it("tells listeners when data changes", () => {
    const store = createStore(fakeStorage(), () => UUID);
    let n = 0;
    const off = store.onChange(() => n++);
    store.writeShortlist([]);
    off();
    store.writeShortlist([]);
    expect(n).toBe(1);
  });
});
