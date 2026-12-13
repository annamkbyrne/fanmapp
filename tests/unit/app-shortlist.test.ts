import { describe, expect, it } from "vitest";
import { addItem, insertAt, moveItem, removeItem, setStage } from "../../src/app/shortlist.ts";
import type { ShortlistItem } from "../../src/shared/types.ts";

const T0 = "2026-01-01T00:00:00.000Z";
const T1 = "2026-02-01T00:00:00.000Z";
const mk = (...ids: string[]): ShortlistItem[] => ids.map((listingId) => ({ listingId, stage: "saved", updatedAt: T0 }));
const ids = (l: ShortlistItem[]) => l.map((i) => i.listingId);

describe("shortlist", () => {
  it("adds to the end as saved and ignores duplicates", () => {
    const a = addItem(mk("a", "b"), "c", T1);
    expect(ids(a)).toEqual(["a", "b", "c"]);
    expect(a[2]).toEqual({ listingId: "c", stage: "saved", updatedAt: T1 });
    expect(ids(addItem(a, "a", T1))).toEqual(["a", "b", "c"]);
  });
  it("moves up and down by swapping neighbours without mutating the input", () => {
    const list = mk("a", "b", "c");
    const up = moveItem(list, "c", -1)!;
    expect(ids(up.list)).toEqual(["a", "c", "b"]);
    expect([up.from, up.to]).toEqual([2, 1]);
    expect(ids(moveItem(list, "a", 1)!.list)).toEqual(["b", "a", "c"]);
    expect(ids(list)).toEqual(["a", "b", "c"]);
  });
  it("does nothing at either end or for an unknown id", () => {
    const list = mk("a", "b");
    expect(moveItem(list, "a", -1)).toBeNull();
    expect(moveItem(list, "b", 1)).toBeNull();
    expect(moveItem(list, "zzz", 1)).toBeNull();
  });
  it("changes stage and updatedAt only for that item, and only when it changes", () => {
    const list = mk("a", "b");
    const next = setStage(list, "b", "applying", T1);
    expect(next[1]).toEqual({ listingId: "b", stage: "applying", updatedAt: T1 });
    expect(next[0]).toBe(list[0]);
    expect(setStage(next, "b", "applying", "2027-01-01T00:00:00.000Z")[1]!.updatedAt).toBe(T1);
  });
  it("removes and restores at the old position (Undo)", () => {
    const list = mk("a", "b", "c");
    const r = removeItem(list, "b")!;
    expect(ids(r.list)).toEqual(["a", "c"]);
    expect(r.index).toBe(1);
    expect(ids(insertAt(r.list, r.item, r.index))).toEqual(["a", "b", "c"]);
    expect(ids(insertAt(r.list, r.item, 99))).toEqual(["a", "c", "b"]);
    expect(removeItem(list, "zzz")).toBeNull();
  });
  it("does not duplicate on a double Undo", () => {
    const list = mk("a", "b");
    const r = removeItem(list, "a")!;
    const back = insertAt(r.list, r.item, r.index);
    expect(ids(insertAt(back, r.item, r.index))).toEqual(["a", "b"]);
  });
});
